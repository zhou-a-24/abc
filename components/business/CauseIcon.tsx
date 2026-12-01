"use client";

import {
  Blocks,
  CircleDashed,
  Eye,
  HelpCircle,
  MapPin,
  MessageCircle,
  PenLine,
  SpellCheck,
} from "lucide-react";
import type { CauseTagId } from "@/lib/domain/types";
import { causeColor } from "@/lib/config";

const ICONS = {
  "spell-check": SpellCheck,
  blocks: Blocks,
  eye: Eye,
  "map-pin": MapPin,
  "message-circle": MessageCircle,
  "pen-line": PenLine,
  "circle-dashed": CircleDashed,
  "help-circle": HelpCircle,
} as const;

export function CauseIcon({
  tag,
  iconKey,
  size = 16,
}: {
  tag: CauseTagId;
  iconKey?: string;
  size?: number;
}) {
  const palette = causeColor(tag);
  const Icon = ICONS[(iconKey ?? "help-circle") as keyof typeof ICONS] ?? HelpCircle;
  return (
    <span
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
      style={{ backgroundColor: palette.bg, color: palette.icon }}
    >
      <Icon size={size} strokeWidth={2.2} />
    </span>
  );
}
