"use client";

/**
 * HANDOFF: inline-редактор монтируется только для прав content.write.
 * Контракт разметки: data-edit-field=<key> для текста и
 * data-edit-media=<key> для изображений. Сохранение — PATCH /api/admin/content.
 */
import { useEffect, useState, useCallback, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Pencil, Check, X, Upload, Image as ImageIcon, Loader2 } from "lucide-react";
import { GALLERY_PRESET_IMAGES } from "@/lib/format";

interface ActiveTarget {
  kind: "text" | "media";
  key: string;
  initialValue: string;
  isLong: boolean;
}

export function InlineEditor({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [editMode, setEditMode] = useState(false);
  const [target, setTarget] = useState<ActiveTarget | null>(null);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{
    key: string;
    kind: "text" | "media";
    rect: DOMRect;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const targetElRef = useRef<HTMLElement | null>(null);
  const hoveredElRef = useRef<HTMLElement | null>(null);

  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (!enabled || isAdminRoute || !editMode) {
      document.body.removeAttribute("data-inline-edit");
      return;
    }
    document.body.setAttribute("data-inline-edit", "on");
    return () => {
      document.body.removeAttribute("data-inline-edit");
    };
  }, [enabled, isAdminRoute, editMode]);

  const openEditor = useCallback((el: HTMLElement) => {
    const mediaKey = el.getAttribute("data-edit-media");
    const fieldKey = el.getAttribute("data-edit-field");
    setError(null);
    targetElRef.current = el;

    if (mediaKey) {
      const src =
        el instanceof HTMLImageElement
          ? el.getAttribute("src") || ""
          : el.querySelector("img")?.getAttribute("src") || "";
      setTarget({
        kind: "media",
        key: mediaKey,
        initialValue: src,
        isLong: false,
      });
      setValue(src);
      return;
    }

    if (fieldKey) {
      const text = (el.textContent || "").trim();
      setTarget({
        kind: "text",
        key: fieldKey,
        initialValue: text,
        isLong: text.length > 80 || el.tagName === "P",
      });
      setValue(text);
    }
  }, []);

  useEffect(() => {
    if (!enabled || isAdminRoute || !editMode) return;

    const handleMouseMove = (e: MouseEvent) => {
      const node = e.target as HTMLElement | null;
      if (!node) return;
      if (node.closest("[data-inline-editor-ui]")) return;

      const found = node.closest<HTMLElement>(
        "[data-edit-field], [data-edit-media]"
      );
      if (!found) {
        setHovered(null);
        return;
      }
      const mediaKey = found.getAttribute("data-edit-media");
      const fieldKey = found.getAttribute("data-edit-field");
      const key = mediaKey || fieldKey;
      if (!key) return;
      hoveredElRef.current = found;
      setHovered({
        key,
        kind: mediaKey ? "media" : "text",
        rect: found.getBoundingClientRect(),
      });
    };

    const handleClick = (e: MouseEvent) => {
      const node = e.target as HTMLElement | null;
      if (!node || node.closest("[data-inline-editor-ui]")) return;
      const found = node.closest<HTMLElement>(
        "[data-edit-field], [data-edit-media]"
      );
      if (found) {
        e.preventDefault();
        e.stopPropagation();
        openEditor(found);
      }
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("click", handleClick, true);
    };
  }, [enabled, isAdminRoute, editMode, openEditor]);

  if (!enabled || isAdminRoute) return null;

  const handleSave = async () => {
    if (!target) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: target.key, value }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Не удалось сохранить");
      }

      const el = targetElRef.current;
      if (el) {
        if (target.kind === "text") {
          el.textContent = value;
        } else if (el instanceof HTMLImageElement) {
          el.src = value;
        } else {
          const img = el.querySelector("img");
          if (img) img.src = value;
        }
      }

      setTarget(null);
      setToast("Сохранено");
      setTimeout(() => setToast(null), 2000);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (file: File) => {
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
      setValue(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки файла");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div data-inline-editor-ui="true">
      {/* Floating edit-mode toggle */}
      <button
        type="button"
        onClick={() => {
          setEditMode((v) => !v);
          setHovered(null);
        }}
        className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold shadow-lg transition ${
          editMode
            ? "bg-[#B86B43] text-white hover:bg-[#9A5532]"
            : "bg-[#1F2E26] text-[#FAF8F5] hover:bg-[#4A6B53]"
        }`}
      >
        <Pencil className="h-3.5 w-3.5" />
        {editMode ? "Завершить правку" : "Редактировать сайт"}
      </button>

      {/* Hover "Изменить" pill */}
      {editMode && hovered && !target && (
        <button
          type="button"
          onClick={() => {
            if (hoveredElRef.current) openEditor(hoveredElRef.current);
          }}
          style={{
            top: Math.max(8, hovered.rect.top - 12),
            left: Math.min(window.innerWidth - 120, Math.max(8, hovered.rect.right - 96)),
          }}
          className="fixed z-40 inline-flex items-center gap-1 rounded-full bg-[#B86B43] px-3 py-1 text-[11px] font-semibold text-white shadow-md transition hover:bg-[#9A5532]"
        >
          {hovered.kind === "media" ? (
            <ImageIcon className="h-3 w-3" />
          ) : (
            <Pencil className="h-3 w-3" />
          )}
          Изменить
        </button>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-18 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#4A6B53] px-4 py-2 text-xs font-semibold text-white shadow-lg">
          <Check className="h-3.5 w-3.5" />
          {toast}
        </div>
      )}

      {/* Edit Modal */}
      {target && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2E26]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#D6C2A1]/50 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#1F2E26]">
                  {target.kind === "media" ? "Изменить изображение" : "Изменить текст"}
                </h3>
                <p className="text-xs text-[#5A655E]">Ключ: {target.key}</p>
              </div>
              <button
                type="button"
                onClick={() => setTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F2EDE4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {target.kind === "text" ? (
              target.isLong ? (
                <textarea
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  rows={5}
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F2E26] focus:border-[#4A6B53] focus:outline-none"
                />
              ) : (
                <input
                  type="text"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F2E26] focus:border-[#4A6B53] focus:outline-none"
                />
              )
            ) : (
              <div className="space-y-4">
                {value && (
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#F2EDE4]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={value}
                      alt="Предпросмотр"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUpload(f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full border border-[#1F2E26] px-4 py-2 text-xs font-semibold text-[#1F2E26] transition hover:bg-[#F2EDE4] disabled:opacity-50"
                  >
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Загрузить фото (до 5 МБ)
                  </button>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5A655E]">
                    Или выберите из галереи мастерской
                  </label>
                  <select
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1F2E26]"
                  >
                    {!GALLERY_PRESET_IMAGES.some((p) => p.url === value) && (
                      <option value={value}>{value}</option>
                    )}
                    {GALLERY_PRESET_IMAGES.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {error && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTarget(null)}
                className="rounded-full border border-[#D6C2A1] px-4 py-2 text-xs font-semibold text-[#1F2E26] hover:bg-[#F2EDE4]"
              >
                Отмена
              </button>
              <button
                type="button"
                disabled={saving || uploading}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1F2E26] px-5 py-2 text-xs font-semibold text-white hover:bg-[#4A6B53] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
