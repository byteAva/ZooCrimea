export function StudioSectionRule({
  left,
  right,
  className = "",
}: {
  left: string;
  right: string;
  className?: string;
}) {
  return (
    <div className={`studio-section-rule ${className}`}>
      <span>{left}</span>
      <span>{right}</span>
    </div>
  );
}
