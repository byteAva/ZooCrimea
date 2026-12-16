"use client";

import { useState } from "react";
import { Archive, Download, Loader2, Check, ShieldAlert } from "lucide-react";
import type { ArchiveExport } from "@/db/schema";
import { formatDateTime } from "@/lib/format";

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 КБ";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2).replace(".", ",")} МБ`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
}

export function ArchiveDownloadCard({
  initialNextVersion,
  initialHistory,
}: {
  initialNextVersion: number;
  initialHistory: ArchiveExport[];
}) {
  const [nextVersion, setNextVersion] = useState(initialNextVersion);
  const [history, setHistory] = useState<ArchiveExport[]>(initialHistory);
  const [downloading, setDownloading] = useState(false);
  const [lastDownloaded, setLastDownloaded] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const nextFilename = `zoocrim_v_${nextVersion}.zip`;

  const refreshInfo = async () => {
    const res = await fetch("/api/admin/archive", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setNextVersion(data.nextVersion);
      setHistory(data.history ?? []);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    setError(null);
    setLastDownloaded(null);
    try {
      const res = await fetch("/api/admin/archive", {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Не удалось скачать архив");
      }

      const headerFilename = res.headers.get("X-Archive-Filename");
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      const filename = headerFilename || match?.[1] || nextFilename;

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      setLastDownloaded(filename);
      await refreshInfo();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка скачивания");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D6C2A1]/40 bg-white p-6 lg:col-span-2">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#B86B43]/12 text-[#B86B43]">
            <Archive className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F2E26]">
              Архив проекта для скачивания
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#5A655E]">
              Формирует ZIP-архив с автоматическим инкрементом номера версии:{" "}
              <code className="rounded bg-[#F2EDE4] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#1F2E26]">
                {nextFilename}
              </code>
              . Файлы <code className="font-mono text-xs">.env</code>,{" "}
              <code className="font-mono text-xs">.env.*</code>,{" "}
              <code className="font-mono text-xs">node_modules</code> и{" "}
              <code className="font-mono text-xs">.next</code> автоматически исключаются.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={downloading}
          onClick={handleDownload}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#1F2E26] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#4A6B53] disabled:opacity-50"
        >
          {downloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {downloading ? "Сборка архива..." : `Скачать ${nextFilename}`}
        </button>
      </div>

      {error && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2 text-xs text-red-700">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      {lastDownloaded && (
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#4A6B53]/10 px-3.5 py-2 text-xs font-semibold text-[#2E4A36]">
          <Check className="h-3.5 w-3.5" />
          Архив {lastDownloaded} готов и отправлен на скачивание. Следующий:{" "}
          {nextFilename}
        </p>
      )}

      {history.length > 0 && (
        <div className="mt-6 border-t border-[#D6C2A1]/30 pt-4">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
            Последние выгрузки
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="text-[#5A655E]">
                <tr>
                  <th className="pb-2 pr-4 font-medium">Файл</th>
                  <th className="pb-2 pr-4 font-medium">Размер</th>
                  <th className="pb-2 pr-4 font-medium">Файлов</th>
                  <th className="pb-2 pr-4 font-medium">Кто</th>
                  <th className="pb-2 font-medium">Когда</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6C2A1]/25">
                {history.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 pr-4 font-mono font-semibold text-[#1F2E26]">
                      {row.filename}
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-[#5A655E]">
                      {formatFileSize(row.sizeBytes)}
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-[#5A655E]">
                      {row.fileCount}
                    </td>
                    <td className="py-2 pr-4 text-[#5A655E]">
                      @{row.createdBy}
                    </td>
                    <td className="py-2 whitespace-nowrap text-[#5A655E]">
                      {formatDateTime(row.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
