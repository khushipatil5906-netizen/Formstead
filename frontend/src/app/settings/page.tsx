"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";
import { Navbar } from "@/components/layout/Navbar";
import { Button, Card, Input, Select } from "@/components/ui/Primitives";

function SettingsForm({ user, refreshUser }: { user: User; refreshUser: () => Promise<void> }) {
  const [fullName, setFullName] = useState(user.full_name);
  const [role, setRole] = useState(user.role);
  const [organization, setOrganization] = useState(user.organization);
  const [preferredRegion, setPreferredRegion] = useState(user.preferred_region);
  const [preferredUnit, setPreferredUnit] = useState(user.preferred_unit);
  const [savedMsg, setSavedMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      await apiFetch("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName,
          role,
          organization,
          preferred_region: preferredRegion,
          preferred_unit: preferredUnit,
        }),
      });
      await refreshUser();
      setSavedMsg("Profile preferences saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <form onSubmit={handleSave} className="space-y-4">
        <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        <Input label="Email" value={user.email} disabled className="bg-[#F3F4F6]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Homeowner">Homeowner</option>
            <option value="Architect">Architect</option>
            <option value="Civil Engineer">Civil Engineer</option>
            <option value="Developer">Residential Developer</option>
          </Select>
          <Input label="Organization" value={organization} onChange={(e) => setOrganization(e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Default City / Region"
            value={preferredRegion}
            onChange={(e) => setPreferredRegion(e.target.value)}
          />
          <Select label="Preferred Land Unit" value={preferredUnit} onChange={(e) => setPreferredUnit(e.target.value)}>
            <option value="sqft">Square Feet (sq.ft)</option>
            <option value="sqm">Square Metres (sq.m)</option>
            <option value="guntha">Guntha (1,089 sq.ft)</option>
            <option value="acres">Acres (43,560 sq.ft)</option>
          </Select>
        </div>

        {savedMsg && <div className="text-xs font-medium text-[#14532D]">{savedMsg}</div>}

        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </Button>
      </form>
    </Card>
  );
}

export default function SettingsPage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  if (!user) return null;

  return (
    <div className="min-h-screen flex flex-col bg-[#EFECE6] pt-16">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl px-4 sm:px-8 py-10 space-y-8">
        <div className="border-b border-[#1C1B19]/14 pb-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1B4332] mb-1">
            Studio Preferences
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-[-0.02em] text-[#1C1B19]">
            Profile &amp; Settings
          </h1>
          <p className="text-xs text-[#605D57] mt-1">
            Configure your default regional rates and land measurement units.
          </p>
        </div>
        <SettingsForm key={user.id} user={user} refreshUser={refreshUser} />
      </main>
    </div>
  );
}
