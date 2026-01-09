"use client";

import { useRef, useState } from "react";
import { PaperclipIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FileUploadButtonProps {
  workspaceId: string;
  onFileUploaded: (file: {
    name: string;
    path: string;
    contentType: string;
    size: number;
  }) => void;
  onUploadStart?: () => void;
  onUploadError?: (error: string) => void;
  disabled?: boolean;
  className?: string;
}

export function FileUploadButton({
  workspaceId,
  onFileUploaded,
  onUploadStart,
  onUploadError,
  disabled = false,
  className,
}: FileUploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    onUploadStart?.();

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `/api/iflow/workspaces/${workspaceId}/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Upload failed");
      }

      const data = await response.json();
      onFileUploaded(data.file);
    } catch (error) {
      console.error("File upload error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to upload file";
      onUploadError?.(errorMessage);
    } finally {
      setIsUploading(false);
      // 重置 input，允许上传同一个文件
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,text/html,text/plain,.html,.htm,.txt"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={handleButtonClick}
        disabled={disabled || isUploading}
        className={cn(
          "shrink-0 text-muted-foreground hover:text-foreground",
          isUploading && "opacity-50 cursor-not-allowed",
          className
        )}
        title="上传文件 (图片、HTML、TXT)"
      >
        <PaperclipIcon className={cn("h-5 w-5", isUploading && "animate-pulse")} />
      </Button>
    </>
  );
}
