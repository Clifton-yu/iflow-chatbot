import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { auth } from "@/app/(auth)/auth";
import { getWorkspaceById } from "@/lib/db/queries";
import { getWorkspaceDir, validateWorkspacePath } from "@/lib/iflow/workspace";

/**
 * 支持的文件类型配置
 */
const ALLOWED_FILE_TYPES = {
  // 图片
  "image/jpeg": { ext: [".jpg", ".jpeg"], maxSize: 5 * 1024 * 1024 },
  "image/png": { ext: [".png"], maxSize: 5 * 1024 * 1024 },
  "image/gif": { ext: [".gif"], maxSize: 5 * 1024 * 1024 },
  "image/webp": { ext: [".webp"], maxSize: 5 * 1024 * 1024 },
  // HTML 文档
  "text/html": { ext: [".html", ".htm"], maxSize: 2 * 1024 * 1024 },
  // 文本文件
  "text/plain": { ext: [".txt"], maxSize: 2 * 1024 * 1024 },
};

/**
 * 验证文件类型和大小
 */
function validateFile(file: File): { valid: boolean; error?: string } {
  const fileType = file.type;
  const fileName = file.name.toLowerCase();
  const fileSize = file.size;

  // 检查 MIME 类型
  const typeConfig = ALLOWED_FILE_TYPES[fileType as keyof typeof ALLOWED_FILE_TYPES];
  if (!typeConfig) {
    return {
      valid: false,
      error: `不支持的文件类型: ${fileType}。支持的类型: 图片(JPEG/PNG/GIF/WebP)、HTML、TXT`,
    };
  }

  // 检查文件扩展名
  const fileExt = path.extname(fileName);
  if (!typeConfig.ext.includes(fileExt)) {
    return {
      valid: false,
      error: `文件扩展名不匹配: ${fileExt}`,
    };
  }

  // 检查文件大小
  if (fileSize > typeConfig.maxSize) {
    const maxSizeMB = (typeConfig.maxSize / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `文件过大: ${(fileSize / (1024 * 1024)).toFixed(2)}MB，最大允许 ${maxSizeMB}MB`,
    };
  }

  return { valid: true };
}

/**
 * 生成安全的文件名
 */
function generateSafeFilename(originalName: string): string {
  // 移除路径遍历字符
  const safeName = originalName.replace(/[\/\\\.\.]/g, "_");

  // 生成时间戳和随机字符串
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);

  // 提取文件扩展名
  const ext = path.extname(safeName);
  const nameWithoutExt = path.basename(safeName, ext);

  // 限制文件名长度
  const truncatedName = nameWithoutExt.substring(0, 50);

  return `${timestamp}_${random}_${truncatedName}${ext}`;
}

/**
 * POST /api/iflow/workspaces/[id]/upload
 * 上传文件到工作区
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: workspaceId } = await params;
    const userId = session.user.id;

    // 验证工作区所有权
    // 注意：新对话时 workspace 可能还未在数据库中创建，所以允许上传
    const workspace = await getWorkspaceById(workspaceId);
    if (workspace && workspace.userId !== userId) {
      // 如果 workspace 存在但不属于当前用户，拒绝访问
      return NextResponse.json(
        { error: "Forbidden: Not your workspace" },
        { status: 403 }
      );
    }

    // 验证工作区路径安全性
    validateWorkspacePath(workspaceId);

    // 解析 FormData
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "No file uploaded" },
        { status: 400 }
      );
    }

    // 验证文件
    const validation = validateFile(file);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // 获取工作区目录
    const workspaceDir = getWorkspaceDir(workspaceId);
    const uploadsDir = path.join(workspaceDir, "uploads");

    // 确保工作区目录和 uploads 目录都存在
    if (!existsSync(workspaceDir)) {
      await mkdir(workspaceDir, { recursive: true, mode: 0o755 });

      // 创建 .workspace-info 文件记录所有者
      const workspaceInfo = {
        workspaceId,
        userId,
        createdAt: new Date().toISOString(),
      };
      await writeFile(
        path.join(workspaceDir, ".workspace-info"),
        JSON.stringify(workspaceInfo, null, 2),
        { mode: 0o600 }
      );
    }

    // 确保 uploads 目录存在
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true, mode: 0o755 });
    }

    // 生成安全的文件名
    const safeFilename = generateSafeFilename(file.name);
    const filePath = path.join(uploadsDir, safeFilename);

    // 保存文件
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer, { mode: 0o644 });

    // 返回文件信息
    const relativePath = `/uploads/${safeFilename}`;

    console.log(`[Upload API] File uploaded: ${relativePath} (${file.size} bytes)`);

    return NextResponse.json({
      success: true,
      file: {
        name: file.name,
        path: relativePath,
        contentType: file.type,
        size: file.size,
      },
    });
  } catch (error) {
    console.error("[Upload API] Error:", error);
    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 }
    );
  }
}
