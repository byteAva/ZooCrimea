"use client";

import { useState } from "react";
import { Plus, KeyRound, X, Loader2 } from "lucide-react";
import type { StaffAuditEntry } from "@/db/schema";
import { ROLE_LABELS, type StaffRole } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";

export interface StaffRow {
  id: number;
  username: string;
  displayName: string;
  role: string;
  isActive: boolean;
  lastLoginAt: Date | string | null;
  createdAt: Date | string;
}

export function StaffManager({
  initialUsers,
  initialAudit,
  currentRole,
}: {
  initialUsers: StaffRow[];
  initialAudit: StaffAuditEntry[];
  currentRole: StaffRole;
}) {
  const [users, setUsers] = useState<StaffRow[]>(initialUsers);
  const [audit, setAudit] = useState<StaffAuditEntry[]>(initialAudit);
  const [tab, setTab] = useState<"users" | "audit">("users");
  const [showCreate, setShowCreate] = useState(false);
  const [resetTarget, setResetTarget] = useState<StaffRow | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("moderator");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    const res = await fetch("/api/admin/staff", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
      setAudit(data.audit);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, displayName, password, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка создания");
      setUsername("");
      setDisplayName("");
      setPassword("");
      setRole("moderator");
      setShowCreate(false);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setSaving(false);
    }
  };

  const patchUser = async (id: number, body: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/staff/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      window.alert(data.error || "Ошибка обновления");
      return;
    }
    await reload();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/staff/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка смены пароля");
      setResetTarget(null);
      setNewPassword("");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[#D6C2A1]/60 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab("users")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              tab === "users" ? "bg-[#1F2E26] text-white" : "text-[#1F2E26]"
            }`}
          >
            Учётные записи ({users.length + 1})
          </button>
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              tab === "audit" ? "bg-[#1F2E26] text-white" : "text-[#1F2E26]"
            }`}
          >
            Журнал действий ({audit.length})
          </button>
        </div>

        {tab === "users" && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F2E26] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4A6B53]"
          >
            <Plus className="h-4 w-4" />
            Добавить сотрудника
          </button>
        )}
      </div>

      {tab === "users" ? (
        <div className="overflow-x-auto rounded-2xl border border-[#D6C2A1]/40 bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[#D6C2A1]/40 bg-[#FAF8F5] text-xs uppercase tracking-wider text-[#5A655E]">
              <tr>
                <th className="px-4 py-3">Сотрудник</th>
                <th className="px-4 py-3">Роль</th>
                <th className="px-4 py-3">Последний вход</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6C2A1]/30">
              <tr className="bg-[#FAF8F5]/50">
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#1F2E26]">Владелец мастерской</p>
                  <p className="text-xs text-[#5A655E]">@admin (из .env)</p>
                </td>
                <td className="px-4 py-3 text-xs font-semibold text-[#4A6B53]">
                  Владелец
                </td>
                <td className="px-4 py-3 text-xs text-[#5A655E]">—</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-[#4A6B53]/12 px-2.5 py-0.5 text-xs font-medium text-[#2E4A36]">
                    Активен
                  </span>
                </td>
                <td className="px-4 py-3 text-right text-xs text-[#5A655E]">
                  Управляется через .env
                </td>
              </tr>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#1F2E26]">{u.displayName}</p>
                    <p className="text-xs text-[#5A655E]">@{u.username}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      disabled={u.role === "owner" && currentRole !== "owner"}
                      onChange={(e) => patchUser(u.id, { role: e.target.value })}
                      className="rounded-lg border border-[#D6C2A1]/70 bg-[#FAF8F5] px-2.5 py-1 text-xs"
                    >
                      <option value="moderator">{ROLE_LABELS.moderator}</option>
                      <option value="admin">{ROLE_LABELS.admin}</option>
                      {currentRole === "owner" && (
                        <option value="owner">{ROLE_LABELS.owner}</option>
                      )}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5A655E]">
                    {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Ещё не входил"}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => patchUser(u.id, { isActive: !u.isActive })}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        u.isActive
                          ? "bg-[#4A6B53]/12 text-[#2E4A36]"
                          : "bg-stone-200 text-stone-600"
                      }`}
                    >
                      {u.isActive ? "Активен" : "Отключён"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setNewPassword("");
                        setResetTarget(u);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#D6C2A1] px-3 py-1 text-xs font-medium text-[#1F2E26] hover:bg-[#F2EDE4]"
                    >
                      <KeyRound className="h-3 w-3" />
                      Пароль
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#D6C2A1]/40 bg-white">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#D6C2A1]/40 bg-[#FAF8F5] uppercase tracking-wider text-[#5A655E]">
              <tr>
                <th className="px-4 py-3">Время</th>
                <th className="px-4 py-3">Кто</th>
                <th className="px-4 py-3">Действие</th>
                <th className="px-4 py-3">Объект</th>
                <th className="px-4 py-3">Детали</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6C2A1]/30">
              {audit.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#5A655E]">
                    Записей пока нет.
                  </td>
                </tr>
              ) : (
                audit.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[#5A655E]">
                      {formatDateTime(a.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[#1F2E26]">
                      @{a.actorUsername}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[#4A6B53]">
                      {a.action}
                    </td>
                    <td className="px-4 py-2.5 text-[#5A655E]">
                      {a.targetType}
                      {a.targetId ? ` #${a.targetId}` : ""}
                    </td>
                    <td className="px-4 py-2.5 text-[#1F2E26]/80">
                      {a.details || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2E26]/50 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold">
                Новый сотрудник
              </h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-full p-1.5 hover:bg-[#F2EDE4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">Имя *</label>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">
                  Логин (латиница) *
                </label>
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">Роль</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as StaffRole)}
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                >
                  <option value="moderator">Модератор</option>
                  <option value="admin">Администратор</option>
                  {currentRole === "owner" && <option value="owner">Владелец</option>}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5A655E]">
                  Пароль (от 8 символов) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
            </div>
            {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-full border border-[#D6C2A1] px-4 py-2 text-xs font-semibold"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1F2E26] px-5 py-2 text-xs font-semibold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Создать
              </button>
            </div>
          </form>
        </div>
      )}

      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2E26]/50 p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
          >
            <h3 className="font-display text-2xl font-semibold">
              Сброс пароля: @{resetTarget.username}
            </h3>
            <div className="mt-4">
              <label className="mb-1 block text-xs text-[#5A655E]">
                Новый пароль (от 8 символов)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D6C2A1] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-full border border-[#D6C2A1] px-4 py-2 text-xs font-semibold"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#1F2E26] px-5 py-2 text-xs font-semibold text-white"
              >
                Обновить пароль
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
