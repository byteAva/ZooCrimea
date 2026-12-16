"use client";

import { useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { BrandMark } from "@/components/brand-logo";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка входа");
      // Full navigation ensures header admin menu and inline editor mount cleanly
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/admin/products");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка входа");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-[2rem] border border-[#D6C2A1]/50 bg-white p-8 shadow-[0_20px_50px_rgba(31,46,38,0.08)]">
        <div className="flex flex-col items-center text-center">
          <BrandMark className="h-12 w-12" />
          <h1 className="font-display mt-4 text-3xl font-semibold text-[#1F2E26]">
            Панель управления
          </h1>
          <p className="mt-1 text-xs text-[#5A655E]">
            Вход для владельца и сотрудников мастерской ЗооКрым
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
              Логин
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin или логин сотрудника"
              className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-4 py-3 text-sm focus:border-[#4A6B53] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A655E]">
              Пароль
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Введите пароль"
              className="w-full rounded-xl border border-[#D6C2A1]/80 bg-[#FAF8F5] px-4 py-3 text-sm focus:border-[#4A6B53] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1F2E26] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#4A6B53] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            Войти
          </button>
        </form>

        <p className="mt-6 rounded-xl bg-[#FAF8F5] p-3 text-center text-[11px] leading-relaxed text-[#5A655E]">
          Владелец: логин <code className="font-semibold">admin</code> и пароль из{" "}
          <code className="font-semibold">ADMIN_PASSWORD</code> в <code className="font-semibold">.env</code>.
          Сотрудники используют учётные записи из раздела «Сотрудники».
        </p>
      </div>
    </div>
  );
}
