import { Star } from "lucide-react";

export function RatingStars({
  rating,
  size = "sm",
  showValue = false,
  count,
}: {
  rating: number;
  size?: "xs" | "sm" | "md";
  showValue?: boolean;
  count?: number;
}) {
  const iconClass =
    size === "xs" ? "h-3.5 w-3.5" : size === "md" ? "h-5 w-5" : "h-4 w-4";

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex items-center gap-0.5" aria-label={`Оценка ${rating} из 5`}>
        {[1, 2, 3, 4, 5].map((i) => {
          const filled = rating >= i - 0.25;
          return (
            <Star
              key={i}
              className={`${iconClass} ${
                filled
                  ? "fill-[#C2A049] text-[#C2A049]"
                  : "fill-transparent text-[#D6C2A1]"
              }`}
              strokeWidth={1.6}
            />
          );
        })}
      </div>
      {showValue && rating > 0 && (
        <span className="text-xs font-semibold tabular-nums text-[#1F2E26]">
          {rating.toFixed(1).replace(".", ",")}
        </span>
      )}
      {typeof count === "number" && (
        <span className="text-xs text-[#5A655E] tabular-nums">({count})</span>
      )}
    </div>
  );
}
