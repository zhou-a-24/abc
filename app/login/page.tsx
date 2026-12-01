"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { DetectiveMascot } from "@/components/mascot/DetectiveMascot";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Sheet } from "@/components/ui/Sheet";
import { useApp } from "@/components/providers/AppProvider";
import type { Grade } from "@/lib/domain/types";

const GRADES: { value: Grade; label: string; note: string }[] = [
  { value: 3, label: "三年级", note: "单词、句型起步" },
  { value: 4, label: "四年级", note: "语法开始变多" },
  { value: 5, label: "五年级", note: "阅读和时态" },
  { value: 6, label: "六年级", note: "综合运用" },
];

const LEGAL: Record<string, { title: string; body: string[] }> = {
  terms: {
    title: "用户协议",
    body: [
      "小小错题侦探（以下简称“本产品”）由家长为未成年子女使用。家长在登录前应确认已阅读并同意本协议。",
      "本产品只对老师已经批改过的英语试卷做转录，不重新判题、不自动评分、不提供原卷答案与讲解。",
      "服务以现状提供。因网络、识别模型或家长确认不完整造成的报告偏差，本产品不承担超出法定范围的责任。",
      "匿名登录的账号与本机绑定，清除浏览器数据或更换设备后可能无法恢复。",
    ],
  },
  privacy: {
    title: "隐私政策",
    body: [
      "我们不采集孩子的真实姓名、学校、班级和联系方式。",
      "原始试卷图片保存在私有空间，默认 7 天后自动清理；结构化学习数据默认保存 90 天。",
      "试卷图片只用于识别老师已有的批改标记，不会用于广告或对外共享。",
      "日志中不记录原始试卷、孩子作答和错因自述。你可以随时撤回同意并删除全部数据，删除会在 72 小时内完成。",
    ],
  },
  children: {
    title: "儿童个人信息保护说明",
    body: [
      "本产品面向小学 3—6 年级学生，由监护人注册并管理。未获得监护人授权前不能上传试卷或调用 AI 识别。",
      "追问环节只收集孩子对错误原因的自述，不下发对孩子的能力、态度评价，也不公开任何内容。",
      "建议上传前遮挡姓名、学校和班级等身份信息；上传时系统会重新压缩图片并清除非必要元数据。",
      "监护人可通过“设置与数据管理”随时查看、撤回同意或删除孩子的数据。",
    ],
  },
};

export default function LoginPage() {
  const router = useRouter();
  const { state, ready, initFamily, loading } = useApp();
  const [agreed, setAgreed] = useState(false);
  const [legalKey, setLegalKey] = useState<string | null>(null);
  const [showGrade, setShowGrade] = useState(false);
  const [grade, setGrade] = useState<Grade>(4);

  const returning = Boolean(state?.family);

  const handleLogin = () => {
    if (returning) {
      router.replace("/dashboard");
      return;
    }
    setShowGrade(true);
  };

  const confirmGrade = async () => {
    await initFamily(grade);
    setShowGrade(false);
    router.replace("/dashboard");
  };

  return (
    <AppLayout>
      <div className="flex min-h-[calc(844px-80px)] flex-col md:min-h-[760px]">
        <div className="flex flex-1 flex-col items-center pt-8">
          <div className="relative">
            <span className="absolute -left-8 top-6 h-3 w-3 rounded-full bg-sun/70" aria-hidden />
            <span className="absolute -right-6 top-2 h-2 w-2 rounded-full bg-sky/80" aria-hidden />
            <span className="absolute -right-10 bottom-8 h-2.5 w-2.5 rounded-full bg-lilac/90" aria-hidden />
            <DetectiveMascot size={188} />
          </div>

          <h1 className="mt-4 text-[30px] font-bold tracking-tight text-ink">
            小小错题侦探
          </h1>
          <p className="mt-1 text-[14px] font-medium text-ink-soft">
            发现错题里的学习秘密
          </p>

          <div className="glass-card mt-7 w-full p-5">
            <div className="flex items-start gap-2">
              <Sparkles size={18} className="mt-0.5 text-action" />
              <div>
                <p className="text-[17px] font-bold text-ink">
                  {returning ? "欢迎回来，小侦探" : "欢迎加入探索！"}
                </p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">
                  {returning
                    ? "你的线索还在，继续看看这周的发现吧。"
                    : "请家长登录，开启孩子的英语学情探索之旅。"}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <PrimaryButton
                onClick={handleLogin}
                loading={loading}
                disabled={!returning && !agreed}
              >
                {returning ? "继续上次的探索" : "家长快捷登录"}
              </PrimaryButton>
            </div>

            {!returning && (
              <>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setAgreed((value) => !value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setAgreed((value) => !value);
                    }
                  }}
                  className="mt-4 flex w-full cursor-pointer items-start gap-2 text-left"
                  aria-pressed={agreed}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${
                      agreed
                        ? "border-action bg-action text-white"
                        : "border-ink/25 bg-white/70 text-transparent"
                    }`}
                  >
                    <Check size={13} strokeWidth={3} />
                  </span>
                  <span className="text-[12px] leading-relaxed text-ink-soft">
                    我已阅读并同意
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setLegalKey("terms");
                      }}
                      className="mx-0.5 font-semibold text-action underline decoration-action/40"
                    >
                      《用户协议》
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setLegalKey("privacy");
                      }}
                      className="mx-0.5 font-semibold text-action underline decoration-action/40"
                    >
                      《隐私政策》
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setLegalKey("children");
                      }}
                      className="mx-0.5 font-semibold text-action underline decoration-action/40"
                    >
                      《儿童个人信息保护说明》
                    </button>
                    ，并确认我是孩子的监护人。
                  </span>
                </div>

                <p className="mt-3 rounded-xl bg-[#FDF4E2]/80 px-3 py-2 text-[11.5px] leading-relaxed text-[#7A652F]">
                  当前为家长快捷登录（匿名账号）。清除浏览器数据或更换设备后，学习记录可能无法恢复。
                </p>
              </>
            )}
          </div>
        </div>

        <p className="pb-10 pt-6 text-center text-[12.5px] text-ink-soft/80">
          每一次出错，都是一次新的发现
        </p>
      </div>

      <Sheet
        open={Boolean(legalKey)}
        title={legalKey ? LEGAL[legalKey].title : ""}
        onClose={() => setLegalKey(null)}
        footer={
          <PrimaryButton
            onClick={() => {
              setAgreed(true);
              setLegalKey(null);
            }}
          >
            我已阅读并同意
          </PrimaryButton>
        }
      >
        <div className="space-y-2.5">
          {legalKey &&
            LEGAL[legalKey].body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
        </div>
      </Sheet>

      <Sheet
        open={showGrade}
        title="孩子现在读几年级？"
        onClose={() => setShowGrade(false)}
        footer={
          <PrimaryButton onClick={confirmGrade} loading={loading}>
            开始探索
          </PrimaryButton>
        }
      >
        <p className="text-[13px] text-ink-soft">
          年级只用来调整知识卡和自测题的难度，之后可以在设置里修改。
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {GRADES.map((option) => {
            const selected = grade === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setGrade(option.value)}
                aria-pressed={selected}
                className={`rounded-[20px] border px-3 py-3 text-left transition active:scale-[0.99] ${
                  selected
                    ? "border-action/40 bg-[#E3F1E9]"
                    : "border-white/90 bg-white/70"
                }`}
              >
                <p className="text-[16px] font-bold text-ink">{option.label}</p>
                <p className="mt-0.5 text-[11.5px] text-ink-soft">{option.note}</p>
              </button>
            );
          })}
        </div>
      </Sheet>
    </AppLayout>
  );
}
