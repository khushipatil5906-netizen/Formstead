"use client";

import React from "react";

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer border";
  const variants = {
    primary: "bg-[#143D2B] text-white border-[#143D2B] hover:bg-[#1B4D37] shadow-xs",
    secondary: "bg-[#1F7A52] text-white border-[#1F7A52] hover:bg-[#186342] shadow-xs",
    outline: "bg-white text-[#111827] border-[#D4D9D3] hover:bg-[#F3F5F2] hover:border-[#B6BEB7]",
    ghost: "bg-transparent text-[#374151] border-transparent hover:bg-[#ECEFEA]",
    danger: "bg-[#B91C1C] text-white border-[#B91C1C] hover:bg-[#991B1B]",
  };
  const sizes = {
    sm: "text-xs px-3 py-1.5 rounded-md",
    md: "text-sm px-4 py-2 rounded-md",
    lg: "text-sm px-5 py-2.5 rounded-md",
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
    <div className={`bg-white border border-[#E2E6E1] rounded-lg shadow-[0_1px_2px_rgba(17,24,39,0.04)] ${className}`}>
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
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium text-[#374151]">{label}</label>}
      <input
        className={`w-full rounded-md border border-[#D4D9D3] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#143D2B] focus:outline-none focus:ring-1 focus:ring-[#143D2B] ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-[#B91C1C]">{error}</span>}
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
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium text-[#374151]">{label}</label>}
      <select
        className={`w-full rounded-md border border-[#D4D9D3] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#143D2B] focus:outline-none focus:ring-1 focus:ring-[#143D2B] ${className}`}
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
    neutral: "bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]",
    green: "bg-[#ECFDF5] text-[#14532D] border-[#A7F3D0]",
    yellow: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    red: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
    blue: "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded border ${styles[tone]}`}>
      {children}
    </span>
  );
}
