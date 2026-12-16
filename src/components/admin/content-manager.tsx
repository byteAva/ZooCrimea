"use client";

import { useState } from "react";
import { Check, Loader2, Save } from "lucide-react";
import type { SiteContentEntry } from "@/db/schema";
import { SingleImagePicker } from "./image-uploader";

const CONTENT_GROUP_LABELS: Record<string, string> = {
  home: "Главная страница",
  about: "О мастерской",
  contacts: "Контакты",
  footer: "Подвал сайта",
  privacy: "Политика ПДн",
  general: "Прочее",
};

const GROUP_ORDER = ["contacts", "home", "about", "footer", "privacy", "general"];

export function ContentManager({
  initialEntries,
}: {
  initialEntries: SiteContentEntry[];
}) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const e of initialEntries) map[e.key] = e.value;
    return map;
  });
  const [activeGroup, setActiveGroup] = useState<string>("contacts");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const groups = GROUP_ORDER.filter((g) =>
    initialEntries.some((e) => e.group === g)
  );
  const currentEntries = initialEntries.filter((e) => e.group === activeGroup);

  const handleSaveGroup = async () => {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const entries = currentEntries.map((e) => ({
        key: e.key,
        value: values[e.key] ?? "",
      }));
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка сохранения");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setActiveGroup(g)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeGroup === g
                  ? "bg-[#1F2E26] text-white"
                  : "border border-[#D6C2A1]/60 bg-white text-[#1F2E26] hover:bg-[#F2EDE4]"
              }`}
            >
              {CONTENT_GROUP_LABELS[g] ?? g}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSaveGroup}
          className="inline-flex items-center gap-2 rounded-full bg-[#1F2E26] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4A6B53] disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : saved ? (
            <Check className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saved ? "Сохранено" : "Сохранить раздел"}
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </p>
      )}

      <div className="space-y-4 rounded-2xl border border-[#D6C2A1]/40 bg-white p-6">
        {currentEntries.map((entry) => (
          <div key={entry.key}>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <label className="text-xs font-semibold text-[#1F2E26]">
                {entry.label}
              </label>
              <span className="font-mono text-[10px] text-[#5A655E]/70">
                {entry.key}
              </span>
            </div>
            {entry.fieldType === "image" ? (
              <SingleImagePicker
                value={values[entry.key] ?? ""}
                onChange={(url) =>
                  setValues((prev) => ({ ...prev, [entry.key]: url }))
                }
              />
            ) : entry.fieldType === "textarea" ? (
              <textarea
                rows={entry.key === "privacy_body" ? 12 : 4}
                value={values[entry.key] ?? ""}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [entry.key]: e.target.value }))
                }
                className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F2E26] focus:border-[#4A6B53] focus:outline-none"
              />
            ) : (
              <input
                type="text"
                value={values[entry.key] ?? ""}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [entry.key]: e.target.value }))
                }
                className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1F2E26] focus:border-[#4A6B53] focus:outline-none"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
