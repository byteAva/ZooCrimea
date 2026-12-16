import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B86B43]">
        Ошибка 404
      </p>
      <h1 className="font-display mt-3 text-5xl font-semibold text-[#1F2E26]">
        Страница не найдена
      </h1>
      <p className="mt-3 text-sm text-[#5A655E]">
        Возможно, ссылка устарела или товар временно скрыт с витрины.
      </p>
      <div className="mt-7 flex gap-3">
        <Link
          href="/"
          className="rounded-full bg-[#1F2E26] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4A6B53]"
        >
          На главную
        </Link>
        <Link
          href="/catalog"
          className="rounded-full border border-[#D6C2A1] px-6 py-2.5 text-sm font-semibold text-[#1F2E26] hover:bg-[#F2EDE4]"
        >
          В каталог
        </Link>
      </div>
    </div>
  );
}
