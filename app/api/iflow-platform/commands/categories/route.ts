import { NextResponse } from 'next/server';
import { auth } from '@/app/(auth)/auth';

const IFLOW_API_BASE = 'https://iflow.cn/api/platform';

/**
 * GET /api/iflow-platform/commands/categories
 * 获取指令分类列表
 */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const response = await fetch(`${IFLOW_API_BASE}/commands/list/categories`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      next: { revalidate: 3600 }, // 缓存1小时
    });

    if (!response.ok) {
      throw new Error(`iFlow API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('[iFlow Platform Commands Categories API] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch command categories' },
      { status: 500 }
    );
  }
}
