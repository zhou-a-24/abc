"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Info, ShieldCheck, Sparkles } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageSkeleton } from "@/components/layout/PageSkeleton";
import { NavigationHeader } from "@/components/ui/NavigationHeader";
import { ProgressIndicator } from "@/components/ui/ProgressIndicator";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { Toast } from "@/components/ui/Toast";
import { UploadCard } from "@/components/business/UploadCard";
import { useApp } from "@/components/providers/AppProvider";
import { compressImage } from "@/lib/utils/image";
import { hashString } from "@/lib/utils/id";

export default function UploadPage() {
  const router = useRouter();
  const { state, ready, api, refresh, setToast } = useApp();
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [stage, setStage] = useState<"idle" | "transcribing" | "failed">("idle");
  const [failedPaperId, setFailedPaperId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && !state?.family) router.replace("/login");
  }, [ready, state?.family, router]);

  if (!ready || !state?.family) {
    return (
      <AppLayout>
        <PageSkeleton />
      </AppLayout>
    );
  }

  const pickFile = async (file: File) => {
    try {
      const dataUrl = await compressImage(file);
      setPreview(dataUrl);
      setStage("idle");
      if (!title && file.name) {
        const cleaned = file.name.replace(/\.[^.]+$/, "").slice(0, 24);
        setTitle(cleaned.includes("IMG") ? "" : cleaned);
      }
    } catch {
      setToast("这张图片读不出来，换一张试试");
    }
  };

  const start = async (force = false, paperId?: string) => {
    if (!force && !preview) return;
    setBusy(true);
    setStage("transcribing");
    try {
      let id = paperId ?? failedPaperId;
      if (!id) {
        const created = await api.createPaper({
          title: title.trim() || "英语练习卷",
          imageDataUrl: preview ?? "",
          imageHash: preview ? hashString(preview) : "",
        });
        if (created.duplicate) {
          await refresh();
          setToast("这张卷子已经上传过了，直接继续确认");
          const existing = state.papers.find((paper) => paper.id === created.paperId);
          setBusy(false);
          setStage("idle");
          if (existing?.status === "confirmed") router.push("/dashboard");
          else router.push("/confirm");
          return;
        }
        id = created.paperId;
      }
      const next = await api.transcribePaper(id!, force);
      await refresh();
      const paper = next.papers.find((item) => item.id === id);
      if (paper?.status === "transcribe_failed") {
        setFailedPaperId(id!);
        setStage("failed");
        setBusy(false);
        return;
      }
      router.push("/confirm");
    } catch (err) {
      setStage("failed");
      setToast(err instanceof Error ? err.message : "识别失败，请重试");
    } finally {
      setBusy(false);
    }
  };

  if (stage === "transcribing") {
    return (
      <AppLayout>
        <NavigationHeader title="收集新线索" />
        <div className="mt-1 mb-4">
          <ProgressIndicator current={1} />
        </div>
        <div className="space-y-3">
          <LoadingState
            title="小侦探正在读这张卷子…"
            description="只识别老师已经画出的批改标记，不会重新判题。通常需要几秒钟。"
          />
          <div className="rounded-[20px] border border-white/70 bg-white/55 px-4 py-3 text-[12.5px] leading-relaxed text-ink-soft">
            <p className="flex items-center gap-1.5 font-semibold text-ink">
              <ShieldCheck size={14} className="text-action" /> 图片正在私有空间处理
            </p>
            <p className="mt-1">原图保留 7 天，之后自动清理；不会用于训练或对外共享。</p>
          </div>
          {preview && (
            <img
              src={preview}
              alt="正在识别的试卷"
              className="h-40 w-full rounded-[20px] object-cover opacity-70"
            />
          )}
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Toast />
      <NavigationHeader title="收集新线索" backHref="/dashboard" />
      <div className="mb-4">
        <ProgressIndicator current={1} />
      </div>

      <div className="mb-4">
        <h2 className="page-title">今天发现了什么？</h2>
        <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">
          上传一张老师已经批改的英语卷，我们先请家长确认，再交给孩子。
        </p>
      </div>

      {stage === "failed" ? (
        <div className="space-y-3">
          <ErrorState
            title="这张卷子暂时没读清楚"
            description="可能是光线或角度的问题。可以重试一次，也可以直接手动补录错题。"
            action={
              <div className="mt-2 flex w-full gap-2">
                <SecondaryButton
                  fullWidth
                  loading={busy}
                  onClick={() => start(true, failedPaperId ?? undefined)}
                >
                  重试识别
                </SecondaryButton>
                <PrimaryButton
                  onClick={() => router.push("/confirm")}
                  className="!min-h-[48px] !text-[15px]"
                >
                  手动补录
                </PrimaryButton>
              </div>
            }
          />
          {preview && (
            <img
              src={preview}
              alt="上传的试卷"
              className="h-44 w-full rounded-[20px] object-cover"
            />
          )}
        </div>
      ) : (
        <>
          <UploadCard
            preview={preview}
            onPick={pickFile}
            onRemove={() => setPreview(null)}
            disabled={busy}
          />

          <label className="mt-4 block">
            <span className="text-[12.5px] font-semibold text-ink-soft">
              试卷名称（选填）
            </span>
            <input
              value={title}
              maxLength={24}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="例如：英语第三单元测试"
              className="mt-1.5 h-12 w-full rounded-[18px] border border-white/85 bg-white/70 px-4 text-[15px] text-ink outline-none placeholder:text-ink-soft/50 focus:border-forest"
            />
          </label>

          <div className="mt-4 rounded-[20px] border border-[#F0DCB0] bg-[#FDF3DC]/85 px-4 py-3">
            <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#8A6516]">
              <Info size={14} /> 小侦探提示
            </p>
            <ul className="mt-1.5 space-y-1 text-[12px] leading-relaxed text-[#7A652F]">
              <li>· 光线充足，整页拍清楚，四角不要裁掉。</li>
              <li>
                · 上传前请遮挡姓名、学校和班级；系统会重新压缩并清除拍摄设备等非必要信息。
              </li>
              <li>· 只识别老师已有的批改标记，不再判断题、不给答案。</li>
            </ul>
          </div>

          <div className="mt-5">
            <PrimaryButton onClick={() => start()} disabled={!preview || busy}>
              <Camera size={18} /> 开始寻找学习线索
            </PrimaryButton>
            <p className="mt-3 flex items-center justify-center gap-1 text-[11.5px] text-ink-soft/80">
              <Sparkles size={12} /> 下一步由家长确认识别结果
            </p>
          </div>
        </>
      )}
    </AppLayout>
  );
}
