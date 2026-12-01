"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function KnowledgeChip({
  id,
  name,
  onClick,
  showArrow = true,
}: {
  id: string;
  name: string;
  onClick?: () => void;
  showArrow?: boolean;
}) {
  const content = (
    <>
      {name}
      {showArrow && <ChevronRight size={12} strokeWidth={2.4} />}
    </>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="chip active:scale-95">
        {content}
      </button>
    );
  }
  return (
    <Link href={`/knowledge/${id}`} className="chip active:scale-95">
      {content}
    </Link>
  );
}
