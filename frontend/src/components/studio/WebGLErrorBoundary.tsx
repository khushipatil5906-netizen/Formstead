"use client";

import React from "react";
import { RotateCcw } from "lucide-react";

interface State {
  hasError: boolean;
  message: string;
}

export class WebGLErrorBoundary extends React.Component<
  { children: React.ReactNode; fallbackImage?: string },
  State
> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || "WebGL viewport could not initialize on this device.",
    };
  }

  componentDidCatch() {
    // Error handled cleanly via fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative h-[560px] w-full bg-[#1B1E21] text-[#F4F1EB] flex flex-col items-center justify-center p-8 text-center border border-[#F4F1EB]/12">
          {this.props.fallbackImage && (
            <img
              src={this.props.fallbackImage}
              alt="Architectural 3D fallback preview"
              className="absolute inset-0 h-full w-full object-cover opacity-20"
            />
          )}
          <div className="relative z-10 max-w-md space-y-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D9A86C]">
              3D Viewport Fallback
            </div>
            <h3 className="font-display text-lg uppercase">Interactive WebGL Paused</h3>
            <p className="text-xs text-[#9BA0A6] leading-relaxed">{this.state.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="inline-flex items-center gap-2 rounded-full border border-[#F4F1EB]/30 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F4F1EB] hover:bg-[#F4F1EB] hover:text-[#1B1E21] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Retry 3D Canvas
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
