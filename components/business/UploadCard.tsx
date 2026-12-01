"use client";

import { Camera, ImagePlus, RefreshCcw, Trash2 } from "lucide-react";
import { useRef } from "react";
import { PrimaryButton } from "@/components/ui/PrimaryButton";

export function UploadCard({
  preview,
  onPick,
  onRemove,
  disabled = false,
}: {
  preview: string | null;
  onPick: (file: File) => void;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);

  return (
    <div className="glass-card p-4">
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onPick(file);
          event.target.value = "";
        }}
      />
      <input
        ref={albumRef}
        type="file"
        accept="image/png,image/jpeg"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onPick(file);
          event.target.value = "";
        }}
      />

      {preview ? (
        <div className="relative overflow-hidden rounded-[20px] border border-white/80 bg-white/60">
          <img
            src={preview}
            alt="待识别的英语试卷"
            className="h-[240px] w-full object-cover"
          />
          <div className="absolute bottom-2 right-2 flex gap-2">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-2 text-[13px] font-semibold text-ink shadow-soft"
            >
              <RefreshCcw size={14} /> 替换
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-2 text-[13px] font-semibold text-[#B4553C] shadow-soft"
            >
              <Trash2 size={14} /> 移除
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-[20px] border border-dashed border-[#BFE0D1] bg-[#EAF5EE]/70 px-4 pb-4 pt-5">
          <div className="flex justify-center">
            <svg width="170" height="120" viewBox="0 0 170 120" aria-hidden>
              <rect x="42" y="12" width="58" height="78" rx="8" fill="#FFFDF6" stroke="#BFDCCB" />
              <line x1="54" y1="30" x2="88" y2="30" stroke="#BCD3C6" strokeWidth="3" strokeLinecap="round" />
              <line x1="54" y1="42" x2="88" y2="42" stroke="#BCD3C6" strokeWidth="3" strokeLinecap="round" />
              <line x1="54" y1="54" x2="76" y2="54" stroke="#BCD3C6" strokeWidth="3" strokeLinecap="round" />
              <path d="M74 62l7 7" stroke="#E48C74" strokeWidth="4" strokeLinecap="round" />
              <circle cx="114" cy="70" r="19" fill="rgba(255,255,255,0.6)" stroke="#4F8F74" strokeWidth="6" />
              <line x1="128" y1="84" x2="142" y2="98" stroke="#4F8F74" strokeWidth="8" strokeLinecap="round" />
            </svg>
          </div>
          <p className="mt-2 text-center text-[15px] font-semibold text-ink">
            添加英语试卷照片
          </p>
          <p className="mt-1 text-center text-[12px] text-ink-soft">
            一次一张，拍有红勾红叉的那一面
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <PrimaryButton
              onClick={() => cameraRef.current?.click()}
              disabled={disabled}
              className="!min-h-[48px] !rounded-[18px] !text-[15px]"
            >
              <Camera size={17} /> 拍照
            </PrimaryButton>
            <button
              type="button"
              onClick={() => albumRef.current?.click()}
              disabled={disabled}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[18px] border border-white/90 bg-[#E9F3ED] text-[15px] font-semibold text-ink active:scale-[0.99]"
            >
              <ImagePlus size={17} /> 从相册选
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
