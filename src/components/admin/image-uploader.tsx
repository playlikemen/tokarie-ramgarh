"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface UploadedImageItem {
  url: string;
  alt: string;
  isPlaceholder?: boolean;
}

interface ImageUploaderProps {
  value: UploadedImageItem[];
  onChange: (next: UploadedImageItem[]) => void;
  folder?: string;
  multiple?: boolean;
  label?: string;
}

export function ImageUploader({
  value,
  onChange,
  folder = "catalog",
  multiple = true,
  label = "Product Images",
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [manualUrl, setManualUrl] = useState("");

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);

    const added: UploadedImageItem[] = [];
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.append("file", file);
      form.append("folder", folder);

      try {
        const res = await fetch("/api/uploads", {
          method: "POST",
          body: form,
        });
        const json = (await res.json()) as {
          ok: boolean;
          data?: { url: string };
          error?: { message: string };
        };
        if (!res.ok || !json.ok || !json.data) {
          toast.error(json.error?.message ?? `Failed to upload ${file.name}`);
          continue;
        }
        added.push({
          url: json.data.url,
          alt: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "),
          isPlaceholder: false,
        });
      } catch {
        toast.error(`Network error uploading ${file.name}`);
      }
    }

    setUploading(false);
    if (added.length > 0) {
      onChange(multiple ? [...value, ...added] : [added[0]!]);
      toast.success(`Uploaded ${added.length} image(s)`);
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleAddUrl() {
    const clean = manualUrl.trim();
    if (!clean) return;
    if (!clean.startsWith("/") && !clean.startsWith("https://") && !clean.startsWith("http://")) {
      toast.error("Enter a valid image path or URL.");
      return;
    }
    const nextItem: UploadedImageItem = {
      url: clean,
      alt: "Uploaded product image",
      isPlaceholder: clean.includes("/placeholders/"),
    };
    onChange(multiple ? [...value, nextItem] : [nextItem]);
    setManualUrl("");
  }

  function move(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= value.length) return;
    const copy = [...value];
    const tmp = copy[idx]!;
    copy[idx] = copy[target]!;
    copy[target] = tmp;
    onChange(copy);
  }

  function updateAlt(idx: number, alt: string) {
    const copy = [...value];
    copy[idx] = { ...copy[idx]!, alt };
    onChange(copy);
  }

  function remove(idx: number) {
    onChange(value.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-ink-900">{label}</span>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple={multiple}
            onChange={(e) => void handleFiles(e.target.files)}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="size-4" aria-hidden="true" />
            <span>Upload PNG/JPG/WEBP</span>
          </Button>
        </div>
      </div>

      <div className="flex gap-2">
        <Input
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
          placeholder="Or paste placeholder/image URL (e.g. /images/placeholders/basket-weave.svg)"
        />
        <Button type="button" variant="outline" onClick={handleAddUrl}>
          <Plus className="size-4" aria-hidden="true" />
          <span>Add</span>
        </Button>
      </div>

      {value.length === 0 ? (
        <p className="rounded-[var(--radius-sm)] border border-dashed border-beige-300 bg-beige-200/30 px-4 py-4 text-xs text-ink-500">
          No images added yet. Alt text is required on every image.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {value.map((item, idx) => (
            <li
              key={`${item.url}-${idx}`}
              className="flex flex-col gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100/70 p-3 sm:flex-row sm:items-center"
            >
              <div className="relative size-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200">
                <Image
                  src={item.url}
                  alt={item.alt || "Uploaded image"}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  {idx === 0 ? (
                    <Badge variant="verified">Primary</Badge>
                  ) : (
                    <Badge variant="outline">#{idx + 1}</Badge>
                  )}
                  <span className="truncate text-xs text-ink-500">
                    {item.url}
                  </span>
                </div>
                <Input
                  value={item.alt}
                  onChange={(e) => updateAlt(idx, e.target.value)}
                  placeholder="Required descriptive alt text"
                  required
                  aria-label={`Alt text for image ${idx + 1}`}
                />
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {multiple && value.length > 1 ? (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      aria-label="Move image up"
                    >
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === value.length - 1}
                      onClick={() => move(idx, 1)}
                      aria-label="Move image down"
                    >
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </Button>
                  </>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(idx)}
                  aria-label="Remove image"
                >
                  <Trash2 className="size-4 text-danger-600" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
