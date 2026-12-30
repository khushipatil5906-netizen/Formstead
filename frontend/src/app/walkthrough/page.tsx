"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { VillaWalkthrough } from "@/components/landing/walkthrough/VillaWalkthrough";

function WalkthroughInner() {
  const sp = useSearchParams();
  const d = sp.get("debug");
  const mode = d === "top-gf" ? "top-gf" : d === "top-uf" ? "top-uf" : "walk";
  return <VillaWalkthrough initialDebug={mode} />;
}

export default function WalkthroughPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#1B1E21]" />}>
      <WalkthroughInner />
    </Suspense>
  );
}
