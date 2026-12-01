"use client";

import { Loader2 } from "lucide-react";

export function SecondaryButton({
  children,
  onClick,
  disabled = false,
  loading = false,
  className = "",
  fullWidth = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  fullWidth?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={`btn-secondary ${fullWidth ? "w-full" : ""} ${
        disabled ? "opacity-50" : ""
      } ${className}`}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}
