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
    <div className="min-h-screen flex flex-col bg-[#F8F9F7]">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">User Profile &amp; Settings</h1>
          <p className="text-xs text-[#5B6470]">Configure your default regional rates and land measurement units.</p>
        </div>
        <SettingsForm key={user.id} user={user} refreshUser={refreshUser} />
      </main>
    </div>
  );
}
