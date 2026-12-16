import type { Metadata } from "next";
import { ensureSeeded } from "@/db/seed";
import { getSiteContentMap } from "@/lib/content";

export const metadata: Metadata = {
  title: "Политика обработки персональных данных",
};

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  await ensureSeeded();
  const content = await getSiteContentMap();
  const paragraphs = (content.privacy_body || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B86B43]">
        Правовая информация
      </p>
      <h1
        data-edit-field="privacy_title"
        className="font-display mt-2 text-4xl font-semibold text-[#1F2E26] sm:text-5xl"
      >
        {content.privacy_title}
      </h1>

      <div className="mt-8 space-y-5 rounded-3xl border border-[#D6C2A1]/40 bg-white p-7 text-sm leading-relaxed text-[#1F2E26]/85 sm:p-10 sm:text-base">
        {paragraphs.map((block, idx) => (
          <p key={idx} className="whitespace-pre-line">
            {block}
          </p>
        ))}
        <div className="border-t border-[#D6C2A1]/40 pt-5 text-xs text-[#5A655E]">
          Контакты для обращений: {content.contact_email} · {content.contact_phone} ·{" "}
          {content.contact_city}
        </div>
      </div>
    </div>
  );
}
