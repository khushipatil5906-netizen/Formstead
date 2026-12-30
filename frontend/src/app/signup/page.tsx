"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ViewfinderBrackets } from "@/components/landing/ViewfinderHUD";
import { Button, Input, Select } from "@/components/ui/Primitives";

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

function SignupInner() {
  const { signup } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = safeNext(searchParams.get("next"));
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Homeowner");
  const [organization, setOrganization] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError("Password must be at least 8 characters and include at least one letter and one number.");
      return;
    }
    setLoading(true);
    try {
      await signup({ full_name: fullName, email, password, role, organization });
      router.push(nextUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#EFECE6]">
      <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between bg-[#1B1E21] text-[#F4F1EB] p-12 overflow-hidden">
        <img
          src="/assets/hero/hero-03-loggia.webp"
          alt="Cantilevered travertine loggia of a contemporary Indian villa at dusk"
          className="absolute inset-0 h-full w-full object-cover opacity-58"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(27,30,33,0.65) 0%, rgba(27,30,33,0.22) 45%, rgba(27,30,33,0.88) 100%)",
          }}
        />
        <ViewfinderBrackets tone="light" />

        <Link href="/" className="relative z-10 flex items-center gap-3 self-start">
          <span className="font-display text-sm font-bold uppercase tracking-[0.06em]">
            FORMSTEAD
          </span>
          <span className="h-3 w-px bg-[#F4F1EB]/40" aria-hidden="true" />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4F1EB]/75">
            Concept Studio
          </span>
        </Link>

        <div className="relative z-10 space-y-4 max-w-md">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D9A86C]">
            01 / New Studio Workspace
          </div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-[-0.03em] leading-[0.95]">
            FROM BARE PLOT,{" "}
            <span className="font-serif italic font-normal lowercase text-[#D9A86C]">
              to certainty.
            </span>
          </h2>
          <p className="text-sm text-[#F4F1EB]/80 leading-relaxed">
            Create a residential brief in Guntha, sq.ft, or Acres and generate your validated 2D
            plan, PBR 3D villa, MEP routing, and 13-category ₹ BOQ in minutes.
          </p>
        </div>
      </div>

      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-7">
          <div className="space-y-2">
            <Link
              href="/"
              className="lg:hidden inline-block font-display text-xs font-bold uppercase tracking-[0.08em] text-[#1B4332] mb-2"
            >
              ← FORMSTEAD
            </Link>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1B4332]">
              Create Account
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-[-0.02em] text-[#1C1B19]">
              START YOUR PROJECT
            </h1>
          </div>

          {error && (
            <div
              role="alert"
              className="border border-[#9B2C2C]/35 bg-[#9B2C2C]/8 px-4 py-3 font-mono text-xs text-[#9B2C2C]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              required
              autoComplete="name"
              placeholder="Aarav Deshmukh"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Email Address"
              type="email"
              required
              autoComplete="email"
              placeholder="aarav@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password (8+ chars, letters + numbers)"
              type="password"
              required
              autoComplete="new-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select label="Primary Role" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="Homeowner">Homeowner</option>
                <option value="Architect">Architect</option>
                <option value="Civil Engineer">Civil Engineer</option>
                <option value="Developer">Residential Developer</option>
              </Select>
              <Input
                label="Firm / Org (Optional)"
                placeholder="Studio / Self"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full mt-2" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </form>

          <div className="border-t border-[#1C1B19]/14 pt-5 text-xs text-[#605D57] flex items-center justify-between">
            <span>Already registered?</span>
            <Link
              href={nextUrl !== "/dashboard" ? `/login?next=${encodeURIComponent(nextUrl)}` : "/login"}
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#1B4332] hover:underline"
            >
              Sign In →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#EFECE6]" />}>
      <SignupInner />
    </Suspense>
  );
}
