"use client";

import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FileTagProps {
  fileName: string;
  onRemove?: () => void;
}

export function FileTag({ fileName, onRemove }: FileTagProps) {
  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-md text-sm text-blue-700 dark:text-blue-300">
      <span className="truncate max-w-[200px]">{fileName}</span>
      {onRemove && (
        <button
          onClick={onRemove}
          className="flex-shrink-0 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-sm p-0.5 transition-colors"
          aria-label="Remove file"
        >
          <XIcon className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
