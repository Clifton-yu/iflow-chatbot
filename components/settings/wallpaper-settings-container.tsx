"use client";

import { useState, useEffect } from "react";
import { WallpaperSelector } from "./wallpaper-settings";

export function WallpaperSettingsContainer() {
  const [selectedWallpaper, setSelectedWallpaper] = useState<string | null>(null);
  const [overlayOpacity, setOverlayOpacity] = useState<number>(5);
  const [isLoading, setIsLoading] = useState(true);

  // 加载用户的壁纸设置
  useEffect(() => {
    const loadWallpaper = async () => {
      try {
        const response = await fetch('/api/user/wallpaper');
        if (response.ok) {
          const data = await response.json();
          setSelectedWallpaper(data.wallpaper);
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
        setSelectedWallpaper(event.detail.wallpaper);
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

  // 保存壁纸设置
  const handleSelectWallpaper = async (url: string | null) => {
    setSelectedWallpaper(url);

    try {
      const response = await fetch('/api/user/wallpaper', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ wallpaper: url }),
      });

      if (!response.ok) {
        throw new Error('Failed to save wallpaper');
      }

      // 触发全局事件，通知其他组件壁纸已更新
      window.dispatchEvent(new CustomEvent('wallpaper-updated', { detail: { wallpaper: url } }));
    } catch (error) {
      console.error('Failed to save wallpaper:', error);
      alert('Failed to save wallpaper. Please try again.');
    }
  };

  // 保存透明度设置
  const handleOpacityChange = async (opacity: number) => {
    setOverlayOpacity(opacity);

    try {
      const response = await fetch('/api/user/wallpaper', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ overlayOpacity: opacity.toString() }),
      });

      if (!response.ok) {
        throw new Error('Failed to save overlay opacity');
      }

      // 触发全局事件
      window.dispatchEvent(new CustomEvent('wallpaper-updated', { detail: { overlayOpacity: opacity } }));
    } catch (error) {
      console.error('Failed to save overlay opacity:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-zinc-200 dark:border-zinc-700 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <WallpaperSelector
      selectedWallpaper={selectedWallpaper}
      overlayOpacity={overlayOpacity}
      onSelect={handleSelectWallpaper}
      onOpacityChange={handleOpacityChange}
    />
  );
}
