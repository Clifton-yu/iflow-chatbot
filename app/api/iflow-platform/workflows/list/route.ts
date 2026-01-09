import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/app/(auth)/auth';

const IFLOW_API_BASE = 'https://iflow.cn/api/platform';

/**
 * POST /api/iflow-platform/workflows/list
 * 获取工作流列表（分页、搜索、过滤）
 *
 * Request Body:
 * {
 *   "page": 1,
 *   "size": 12,
 *   "language": "zh",
 *   "name": ""  // 搜索关键词
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // 设置默认值
    const payload: any = {
      page: body.page || 1,
      size: body.size || 12,
      language: body.language || 'zh',
      name: body.name || '',
    };

    // 如果有 category 参数，添加到 payload
    if (body.category && body.category !== 'all') {
      payload.category = body.category;
    }

    const response = await fetch(`${IFLOW_API_BASE}/workflows/list`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      next: { revalidate: 300 }, // 缓存5分钟
    });

    if (!response.ok) {
      throw new Error(`iFlow API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('[iFlow Platform Workflows List API] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch workflows list' },
      { status: 500 }
    );
  }
}
