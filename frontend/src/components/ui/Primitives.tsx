"use client";

import React from "react";

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "cream";
  size?: "sm" | "md" | "lg";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 font-mono uppercase tracking-[0.08em] transition-all duration-200 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer border rounded-full whitespace-nowrap";
  const variants = {
    primary:
      "bg-[#1B4332] text-[#F4F1EB] border-[#1B4332] hover:bg-[#245741] hover:border-[#245741]",
    secondary:
      "bg-[#D9A86C] text-[#1B1E21] border-[#D9A86C] hover:bg-[#E2B986] hover:border-[#E2B986]",
    cream:
      "bg-[#F4F1EB] text-[#1B1E21] border-[#F4F1EB] hover:bg-[#D9A86C] hover:border-[#D9A86C]",
    outline:
      "bg-transparent text-[#1C1B19] border-[#1C1B19]/25 hover:bg-[#1C1B19] hover:text-[#F4F1EB] hover:border-[#1C1B19]",
    ghost:
      "bg-transparent text-[#605D57] border-transparent hover:text-[#1C1B19] hover:bg-[#1C1B19]/5",
    danger:
      "bg-[#9B2C2C] text-[#F4F1EB] border-[#9B2C2C] hover:bg-[#7F1D1D]",
  };
  const sizes = {
    sm: "text-[11px] px-4 py-2",
    md: "text-[11px] px-5 py-2.5",
    lg: "text-xs px-6 py-3",
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-[#F7F5F0] border border-[#1C1B19]/12 rounded-[2px] ${className}`}>
      {children}
    </div>
  );
}

export function Input({
  label,
  error,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      {label && (
        <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#605D57]">
          {label}
        </label>
      )}
      <input
        className={`w-full rounded-[2px] border border-[#1C1B19]/20 bg-[#F7F5F0] px-3 py-2.5 text-sm text-[#1C1B19] placeholder:text-[#605D57]/60 focus:border-[#1B4332] focus-visible:outline-2 focus-visible:outline-[#1B4332] focus-visible:outline-offset-0 transition-colors ${className}`}
        {...props}
      />
      {error && <span className="font-mono text-[11px] text-[#9B2C2C]">{error}</span>}
    </div>
  );
}

export function Select({
  label,
  children,
  className = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      {label && (
        <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#605D57]">
          {label}
        </label>
      )}
      <select
        className={`w-full rounded-[2px] border border-[#1C1B19]/20 bg-[#F7F5F0] px-3 py-2.5 text-sm text-[#1C1B19] focus:border-[#1B4332] focus-visible:outline-2 focus-visible:outline-[#1B4332] focus-visible:outline-offset-0 transition-colors ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "green" | "yellow" | "red" | "blue";
}) {
  const styles = {
    neutral: "bg-[#1C1B19]/5 text-[#605D57] border-[#1C1B19]/15",
    green: "bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/25",
    yellow: "bg-[#D9A86C]/18 text-[#7C4D12] border-[#D9A86C]/45",
    red: "bg-[#9B2C2C]/10 text-[#9B2C2C] border-[#9B2C2C]/25",
    blue: "bg-[#4F6F92]/12 text-[#2F4B6B] border-[#4F6F92]/30",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] rounded-[2px] border whitespace-nowrap ${styles[tone]}`}
    >
      {children}
    </span>
  );
}
