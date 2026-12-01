"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageSkeleton } from "@/components/layout/PageSkeleton";

export default function HomePage() {
  const { state, ready } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    router.replace(state?.family ? "/dashboard" : "/login");
  }, [ready, state?.family, router]);

  return (
    <AppLayout>
      <PageSkeleton />
    </AppLayout>
  );
}
