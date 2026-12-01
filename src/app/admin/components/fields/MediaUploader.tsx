"use client";

import Image from "next/image";
import { Loader2, Trash2 } from "lucide-react";
import { Upload, X, Eye } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { isVideoUrl } from "@/lib/media";
import { SAFE_MEDIA_ACCEPT } from "@/lib/security";
import { cn } from "@/lib/utils";
import { validateMediaFile } from "@/lib/admin/fieldRules";
import { ConfirmModal } from "@/app/admin/components/ConfirmModal";

type MediaUploaderProps = {
  currentUrl: string;
  onSelectFile: (file: File, previewUrl: string) => void;
  onClear?: () => void;
  onDeleteStoredImage?: () => Promise<void>;
  buttonLabel?: string;
  selectedFileName?: string;
  canDeleteStoredImage?: boolean;
  deleteSuccessMessage?: string;
  notify?: (type: "success" | "error", message: string) => void;
};

export function MediaUploader({
  currentUrl,
  onSelectFile,
  onClear,
  onDeleteStoredImage,
  buttonLabel,
  selectedFileName,
  canDeleteStoredImage,
  deleteSuccessMessage,
  notify,
}: MediaUploaderProps) {
  const hasPendingFile = Boolean(selectedFileName?.trim());
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Determine if current URL or pending file is a video
  const isVideo = hasPendingFile
    ? selectedFileName ? /\.(mp4|webm|mov|ogg|m4v)$/i.test(selectedFileName) : false
    : isVideoUrl(currentUrl);

  const handleSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const problem = validateMediaFile(file, "media");
    if (problem) {
      notify?.("error", problem);
      event.target.value = "";
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    onSelectFile(file, previewUrl);
    event.target.value = "";
  };

  const handleDeleteStored = () => {
    if (!onDeleteStoredImage || !canDeleteStoredImage || isDeleting) return;
    setShowConfirm(true);
  };

  const handleConfirmDelete = async () => {
    setShowConfirm(false);
    if (!onDeleteStoredImage || !canDeleteStoredImage || isDeleting) return;

    setIsDeleting(true);
    try {
      await onDeleteStoredImage();
      notify?.("success", deleteSuccessMessage ?? "Media deleted from storage");
    } catch (error) {
      notify?.("error", error instanceof Error ? error.message : "Media delete failed");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-3">
      {currentUrl && (
        <div className="relative group overflow-hidden rounded-lg border border-zinc-300 bg-zinc-100 h-44 sm:h-52 w-full">
          {isVideo ? (
            <video
              src={currentUrl}
              controls
              muted
              className="h-full w-full object-contain bg-black"
            />
          ) : (
            <>
              <Image
                src={currentUrl}
                alt="Preview"
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 640px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-zinc-900/45 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center">
                <Eye size={20} className="text-white" />
              </div>
            </>
          )}
        </div>
      )}
      <label
        className={cn(
          "flex items-center justify-center gap-2 rounded-lg border border-dashed px-4 min-h-10 py-2 text-xs font-semibold cursor-pointer transition-all border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50"
        )}
      >
        <Upload size={14} />
        {hasPendingFile ? "Change Selected File" : buttonLabel ?? "Upload Media"}
        <input type="file" accept={SAFE_MEDIA_ACCEPT} onChange={handleSelect} className="hidden" />
      </label>
      {canDeleteStoredImage ? (
        <button
          type="button"
          onClick={handleDeleteStored}
          disabled={isDeleting}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 min-h-10 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
          {isDeleting ? "Deleting..." : "Delete From Bucket"}
        </button>
      ) : null}
      {hasPendingFile ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <span className="truncate">Selected: {selectedFileName}</span>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
          >
            <X size={12} />
            Clear
          </button>
        </div>
      ) : null}
      {hasPendingFile ? (
        <p className="text-xs text-amber-700">File will upload when you click Save.</p>
      ) : (
        <p className="text-xs text-zinc-500">Upload an image or video file, or paste an external URL above.</p>
      )}

      <ConfirmModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Media"
        message="Are you sure you want to delete this file from the storage bucket? This action cannot be undone."
        confirmText="Delete"
        imagesToPurge={currentUrl ? [currentUrl] : []}
      />
    </div>
  );
}
