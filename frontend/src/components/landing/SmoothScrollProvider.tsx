"use client";

import React from "react";

// Native browser scroll pairs far more smoothly with damped Three.js useFrame camera interpolation
export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
