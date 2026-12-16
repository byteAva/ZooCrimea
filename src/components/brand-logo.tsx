import Image from "next/image";

export function BrandMark({
  className = "h-8 w-8",
}: {
  className?: string;
  inverse?: boolean;
}) {
  return (
    <Image
      src="/images/zookrym-logo.svg"
      alt=""
      aria-hidden="true"
      width={160}
      height={160}
      unoptimized
      className={`shrink-0 ${className}`}
    />
  );
}
