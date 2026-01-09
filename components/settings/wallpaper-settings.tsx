"use client";

import { useState } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRESET_WALLPAPERS } from "@/lib/wallpapers";
import { Slider } from "@/components/ui/slider";

interface WallpaperSelectorProps {
  selectedWallpaper: string | null;
  overlayOpacity: number;
  onSelect: (url: string | null) => void;
  onOpacityChange: (opacity: number) => void;
}

export function WallpaperSelector({
  selectedWallpaper,
  overlayOpacity,
  onSelect,
  onOpacityChange,
}: WallpaperSelectorProps) {
  return (
    <div>
      <div className="mb-3">
        <h3 className="text-sm font-semibold mb-1">Background Wallpaper</h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          Choose a background wallpaper for your chat interface
        </p>
      </div>

      {/* 透明度控制 */}
      {selectedWallpaper && (
        <div className="mb-4 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium">Overlay Opacity</label>
            <span className="text-sm text-zinc-600 dark:text-zinc-400">{overlayOpacity}%</span>
          </div>
          <Slider
            value={[overlayOpacity]}
            onValueChange={(values) => onOpacityChange(values[0])}
            min={0}
            max={100}
            step={5}
            className="w-full"
          />
          <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-2">
            Adjust the overlay darkness for better text readability. 0% = no overlay (clearest wallpaper), 100% = fully dark.
          </p>
        </div>
      )}

      <div className="grid grid-cols-4 gap-3 max-h-[400px] overflow-y-auto pr-2">
        {/* 无壁纸选项 */}
        <button
          onClick={() => onSelect(null)}
          className={cn(
            "relative aspect-video rounded-lg border-2 transition-all overflow-hidden group",
            selectedWallpaper === null
              ? "border-blue-500 ring-2 ring-blue-200 dark:ring-blue-800"
              : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
          )}
        >
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-800 dark:to-zinc-900">
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              None
            </span>
          </div>
          {selectedWallpaper === null && (
            <div className="absolute top-1 right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
              <Check className="w-3 h-3 text-white" />
            </div>
          )}
        </button>

        {/* 预设壁纸 */}
        {PRESET_WALLPAPERS.map((wallpaper) => (
          <button
            key={wallpaper.id}
            onClick={() => onSelect(wallpaper.url)}
            className={cn(
              "relative aspect-video rounded-lg border-2 transition-all overflow-hidden group",
              selectedWallpaper === wallpaper.url
                ? "border-blue-500 ring-2 ring-blue-200 dark:ring-blue-800"
                : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
            )}
          >
            <Image
              src={wallpaper.thumbnail}
              alt={wallpaper.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100px, 150px"
            />
            {selectedWallpaper === wallpaper.url && (
              <div className="absolute top-1 right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                <Check className="w-3 h-3 text-white" />
              </div>
            )}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
          </button>
        ))}
      </div>
    </div>
  );
}
