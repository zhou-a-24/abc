export function GlassCard({
  children,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section" | "aside";
}) {
  return <Tag className={`glass-card ${className}`}>{children}</Tag>;
}
