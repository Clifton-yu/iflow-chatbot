"use client";

import { useState, useEffect } from "react";

/**
 * Hook to manage user's wallpaper preference
 */
export function useWallpaper() {
  const [wallpaper, setWallpaper] = useState<string | null>(null);
  const [overlayOpacity, setOverlayOpacity] = useState<number>(5);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 加载壁纸设置
    const loadWallpaper = async () => {
      try {
        const response = await fetch('/api/user/wallpaper');
        if (response.ok) {
          const data = await response.json();
          setWallpaper(data.wallpaper);
          setOverlayOpacity(parseInt(data.overlayOpacity) || 5);
        }
      } catch (error) {
        console.error('Failed to load wallpaper:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadWallpaper();

    // 监听壁纸更新事件
    const handleWallpaperUpdate = (event: CustomEvent) => {
      if (event.detail.wallpaper !== undefined) {
        setWallpaper(event.detail.wallpaper);
      }
      if (event.detail.overlayOpacity !== undefined) {
        setOverlayOpacity(event.detail.overlayOpacity);
      }
    };

    window.addEventListener('wallpaper-updated', handleWallpaperUpdate as EventListener);

    return () => {
      window.removeEventListener('wallpaper-updated', handleWallpaperUpdate as EventListener);
    };
  }, []);

  return { wallpaper, overlayOpacity, isLoading };
}
