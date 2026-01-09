-- Add wallpaper overlay opacity column to User table
ALTER TABLE "User" ADD COLUMN "wallpaperOverlayOpacity" text DEFAULT '20';
