import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/app/(auth)/auth';
import { db } from '@/lib/db';
import { user } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

/**
 * GET /api/user/wallpaper
 * 获取当前用户的壁纸设置
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [userData] = await db
      .select({
        wallpaper: user.wallpaper,
        wallpaperOverlayOpacity: user.wallpaperOverlayOpacity,
      })
      .from(user)
      .where(eq(user.id, session.user.id));

    return NextResponse.json({
      wallpaper: userData?.wallpaper || null,
      overlayOpacity: userData?.wallpaperOverlayOpacity || '5',
    });
  } catch (error) {
    console.error('[User Wallpaper API] GET Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch wallpaper' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/user/wallpaper
 * 更新当前用户的壁纸设置
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { wallpaper, overlayOpacity } = body;

    const updateData: any = {};
    if (wallpaper !== undefined) {
      updateData.wallpaper = wallpaper || null;
    }
    if (overlayOpacity !== undefined) {
      updateData.wallpaperOverlayOpacity = overlayOpacity;
    }

    // 更新用户壁纸
    await db
      .update(user)
      .set(updateData)
      .where(eq(user.id, session.user.id));

    return NextResponse.json({ success: true, ...updateData });
  } catch (error) {
    console.error('[User Wallpaper API] PATCH Error:', error);
    return NextResponse.json(
      { error: 'Failed to update wallpaper' },
      { status: 500 }
    );
  }
}
