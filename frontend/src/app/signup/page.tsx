"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button, Card, Input, Select } from "@/components/ui/Primitives";

export default function SignupPage() {
  const { signup } = useAuth();
  const router = useRouter();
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
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9F7] arch-grid-bg px-4 py-10">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#143D2B] text-white">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#111827]">Create FORMSTEAD Account</h1>
            <p className="text-xs text-[#5B6470]">Start planning your villa or bungalow feasibility</p>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            required
            placeholder="Aarav Deshmukh"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <Input
            label="Email Address"
            type="email"
            required
            placeholder="aarav@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Password (min 8 chars, letters + numbers)"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Select label="Primary Role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Homeowner">Homeowner</option>
            <option value="Architect">Architect</option>
            <option value="Civil Engineer">Civil Engineer</option>
            <option value="Developer">Residential Developer</option>
          </Select>
          <Input
            label="Firm / Organization (Optional)"
            placeholder="Studio / Self"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <div className="text-center text-xs text-[#5B6470]">
          Already registered?{" "}
          <Link href="/login" className="font-medium text-[#143D2B] hover:underline">
            Sign in
          </Link>
        </div>
      </Card>
    </div>
  );
}
