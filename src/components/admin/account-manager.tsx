"use client";

import { useState } from "react";
import { Loader2, LogOut, ShieldCheck, Check } from "lucide-react";
import type { ArchiveExport } from "@/db/schema";
import { listPermissions, ROLE_LABELS, type StaffRole } from "@/lib/permissions";
import { ArchiveDownloadCard } from "./archive-download-card";

export function AccountManager({
  user,
  archiveInfo,
}: {
  user: {
    username: string;
    displayName: string;
    role: StaffRole;
    isEnvOwner: boolean;
  };
  archiveInfo?: {
    nextVersion: number;
    history: ArchiveExport[];
  } | null;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const permissions = listPermissions(user.role);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/admin/account/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка смены пароля");
      setCurrentPassword("");
      setNewPassword("");
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-[#D6C2A1]/40 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#4A6B53]/15 text-[#4A6B53]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F2E26]">
              {user.displayName}
            </h2>
            <p className="text-xs text-[#5A655E]">
              @{user.username} · {ROLE_LABELS[user.role]}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
            Доступные права
          </p>
          <div className="flex flex-wrap gap-1.5">
            {permissions.map((p) => (
              <span
                key={p}
                className="rounded-full bg-[#F2EDE4] px-2.5 py-1 font-mono text-[11px] text-[#1F2E26]"
              >
                {p}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#B86B43]/40 px-5 py-2.5 text-sm font-semibold text-[#B86B43] hover:bg-[#B86B43]/10"
        >
          <LogOut className="h-4 w-4" />
          Выйти из аккаунта
        </button>
      </div>

      <div className="rounded-2xl border border-[#D6C2A1]/40 bg-white p-6">
        <h2 className="font-display text-2xl font-semibold text-[#1F2E26]">
          Смена пароля
        </h2>
        {user.isEnvOwner ? (
          <p className="mt-3 rounded-xl bg-[#FAF8F5] p-4 text-sm leading-relaxed text-[#5A655E]">
            Вы вошли под учётной записью владельца из файла окружения. Чтобы сменить пароль, обновите переменную{" "}
            <code className="font-semibold text-[#1F2E26]">ADMIN_PASSWORD</code> в{" "}
            <code className="font-semibold text-[#1F2E26]">.env</code> и перезапустите сервер.
          </p>
        ) : (
          <form onSubmit={handlePasswordChange} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs text-[#5A655E]">
                Текущий пароль
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#5A655E]">
                Новый пароль (от 8 символов)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            {success && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E4A36]">
                <Check className="h-3.5 w-3.5" />
                Пароль обновлён
              </p>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#1F2E26] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4A6B53] disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Обновить пароль
            </button>
          </form>
        )}
      </div>

      {archiveInfo && (
        <ArchiveDownloadCard
          initialNextVersion={archiveInfo.nextVersion}
          initialHistory={archiveInfo.history}
        />
      )}
    </div>
  );
}
