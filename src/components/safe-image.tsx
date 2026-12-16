"use client";

/**
 * HANDOFF: устойчивая картинка. Цепочка: исходный URL → локальный fallback →
 * встроенный SVG-плейсхолдер. Атрибут data-edit-media нужен inline-редактору.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeImageUrl } from "@/lib/format";

interface SafeImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackSrc?: string;
  loading?: "eager" | "lazy";
  dataEditMedia?: string;
}

const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="#ede9dd"/><circle cx="320" cy="200" r="65" fill="#dbe5da"/><path d="M292 222c12-32 29-51 62-66-5 31-22 57-51 59m-14 17c14-25 29-41 49-54" fill="none" stroke="#668473" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><text x="320" y="310" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" fill="#6e8173">Фото временно недоступно</text></svg>`;
const INLINE_PLACEHOLDER = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PLACEHOLDER_SVG)}`;

export function SafeImage({
  src,
  alt,
  className = "",
  fallbackSrc = "/images/foraging-box.jpg",
  loading = "lazy",
  dataEditMedia,
}: SafeImageProps) {
  const initial = normalizeImageUrl(src);
  const fallback = normalizeImageUrl(fallbackSrc);
  const [failure, setFailure] = useState<{ source: string; stage: 1 | 2 } | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const stage = failure?.source === initial ? failure.stage : 0;
  const effectiveSrc = stage === 0 ? initial : stage === 1 ? fallback : INLINE_PLACEHOLDER;

  const advanceFailure = useCallback((failedSrc: string) => {
    setFailure((previous) => {
      const currentStage = previous?.source === initial ? previous.stage : 0;
      const currentSrc = currentStage === 0 ? initial : currentStage === 1 ? fallback : INLINE_PLACEHOLDER;
      if (currentStage === 2 || currentSrc !== failedSrc) return previous;
      return { source: initial, stage: currentSrc === fallback ? 2 : 1 };
    });
  }, [initial, fallback]);

  useEffect(() => {
    // An eager image can fail before React attaches its onError handler.
    const timer = window.setTimeout(() => {
      const image = imageRef.current;
      if (image && image.getAttribute("src") === effectiveSrc && image.complete && image.naturalWidth === 0) {
        advanceFailure(effectiveSrc);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [effectiveSrc, advanceFailure]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imageRef}
      src={effectiveSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      data-edit-media={dataEditMedia}
      onError={() => advanceFailure(effectiveSrc)}
      className={className}
    />
  );
}
