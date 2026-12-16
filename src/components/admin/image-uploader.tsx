"use client";

import { useRef, useState } from "react";
import { Upload, Loader2, X } from "lucide-react";
import { GALLERY_PRESET_IMAGES } from "@/lib/format";
import { SafeImage } from "@/components/safe-image";

export function SingleImagePicker({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/product-images", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка загрузки");
      onChange(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs font-medium text-[#5A655E]">{label}</label>
      )}
      <div className="flex items-start gap-3">
        <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#D6C2A1]/50 bg-[#F2EDE4]">
          <SafeImage
            src={value}
            alt="Превью"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2E26] px-3.5 py-1.5 text-xs font-semibold text-[#1F2E26] hover:bg-[#F2EDE4] disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Загрузить файл
            </button>
          </div>
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-xl border border-[#D6C2A1]/70 bg-[#FAF8F5] px-3 py-1.5 text-xs text-[#1F2E26]"
          >
            {!GALLERY_PRESET_IMAGES.some((p) => p.url === value) && value && (
              <option value={value}>Загружено: {value}</option>
            )}
            {GALLERY_PRESET_IMAGES.map((p) => (
              <option key={p.url} value={p.url}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function MultiImagePicker({
  values,
  onChange,
}: {
  values: string[];
  onChange: (urls: string[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [preset, setPreset] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList) => {
    setUploading(true);
    setError(null);
    const added: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/product-images", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Ошибка загрузки");
        added.push(data.url);
      }
      onChange([...values, ...added]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2.5">
        {values.map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            className="group relative h-20 w-24 overflow-hidden rounded-xl border border-[#D6C2A1]/50 bg-[#F2EDE4]"
          >
            <SafeImage
              src={url}
              alt={`Фото ${idx + 1}`}
              className="h-full w-full object-cover"
            />
            {idx === 0 && (
              <span className="absolute bottom-1 left-1 rounded bg-[#1F2E26]/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                Главное
              </span>
            )}
            <button
              type="button"
              onClick={() => onChange(values.filter((_, i) => i !== idx))}
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-600"
              aria-label="Удалить фото"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) void handleFiles(e.target.files);
          }}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2E26] px-3.5 py-1.5 text-xs font-semibold text-[#1F2E26] hover:bg-[#F2EDE4] disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          Загрузить фото
        </button>

        <select
          value={preset}
          onChange={(e) => {
            const url = e.target.value;
            if (url) {
              onChange([...values, url]);
              setPreset("");
            }
          }}
          className="rounded-full border border-[#D6C2A1]/70 bg-[#FAF8F5] px-3 py-1.5 text-xs text-[#1F2E26]"
        >
          <option value="">+ Добавить из галереи</option>
          {GALLERY_PRESET_IMAGES.map((p) => (
            <option key={p.url} value={p.url}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
