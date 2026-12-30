"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { VillaWalkthrough } from "@/components/landing/walkthrough/VillaWalkthrough";

function WalkthroughInner() {
  const sp = useSearchParams();
  const showDebug = sp.get("debug") === "1";
  const view = sp.get("view");
  const mode = view === "top-gf" ? "top-gf" : view === "top-uf" ? "top-uf" : "walk";
  return <VillaWalkthrough initialDebug={mode} showDebug={showDebug} />;
}

export default function WalkthroughPage() {
  return (
    <main className="bg-[#EFECE6] text-[#1B1E21]">
      <Suspense fallback={<div className="min-h-screen bg-[#1B1E21]" />}>
        <WalkthroughInner />
      </Suspense>

      {/* Plain placeholder section directly below 100% scroll per FLOW_SPEC.md Section E */}
      <section
        id="after-walkthrough"
        className="min-h-[85vh] bg-[#E2DFD9] border-t border-[#1B1E21]/12 flex items-center justify-center px-6 py-24"
      >
        <div className="max-w-xl text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6B6A66]">
            End of Walkthrough
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold uppercase tracking-[0.02em] mt-3">
            Next section placeholder
          </h2>
          <p className="text-sm text-[#4C4B47] mt-4">
            Normal page scroll resumes here after the 100% table pullback.
          </p>
        </div>
      </section>
    </main>
  );
}
