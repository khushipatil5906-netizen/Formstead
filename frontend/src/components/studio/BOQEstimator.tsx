"use client";

import React, { useState } from "react";
import { Download, Plus, Save, Trash2 } from "lucide-react";
import { downloadFileWithAuth } from "@/lib/api";
import { formatINR } from "@/lib/format";
import type { BOQData, BOQItem } from "@/lib/types";
import { Button, Card, Input, Select } from "@/components/ui/Primitives";

interface Props {
  projectId: number;
  boq: BOQData;
  onSaveBOQ: (items: BOQItem[], regionalTier: string) => Promise<void>;
  busy?: boolean;
}

export function BOQEstimator({ projectId, boq, onSaveBOQ, busy = false }: Props) {
  const [items, setItems] = useState<BOQItem[]>(boq.items || []);
  const [regionalTier, setRegionalTier] = useState(boq.regional_tier || "Pune / Tier-1");
  const [newDesc, setNewDesc] = useState("");
  const [newCat, setNewCat] = useState("Finishing");
  const [newQty, setNewQty] = useState(1);
  const newUnit = "lumpsum";
  const [newRate, setNewRate] = useState(25000);

  const updateItem = (id: string, field: "quantity" | "rate", val: number) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const next = { ...it, [field]: val };
        next.total_amount = Math.round(next.quantity * next.rate * 100) / 100;
        return next;
      })
    );
  };

  const handleAddItem = () => {
    if (!newDesc.trim()) return;
    const item: BOQItem = {
      id: `custom-${Date.now()}`,
      category: newCat,
      group: newCat === "MEP" ? "MEP" : newCat === "Finishing" ? "Finishing" : "Civil",
      description: newDesc.trim(),
      quantity: newQty,
      unit: newUnit,
      rate: newRate,
      total_amount: Math.round(newQty * newRate * 100) / 100,
    };
    setItems((prev) => [...prev, item]);
    setNewDesc("");
  };

  const handleRemove = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const s = boq.summary;
  const maxBar = Math.max(1, s.civil_construction_cost, s.mep_cost, s.finishing_cost);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-[#D9A86C] bg-[#1B1E21] text-[#F4F1EB] px-4 py-3 text-xs">
        <span>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D9A86C] mr-2">
            Indicative BOQ
          </span>
          Range <span className="font-mono tabular-nums">{formatINR(s.estimate_range_low, true)} – {formatINR(s.estimate_range_high, true)}</span> (excludes land &amp; statutory fees).
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="cream"
            onClick={() => downloadFileWithAuth(`/api/planning/${projectId}/boq/csv`, `FORMSTEAD_BOQ_${projectId}.csv`)}
          >
            <Download className="h-3 w-3" aria-hidden="true" /> Export CSV
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onSaveBOQ(items, regionalTier)} disabled={busy}>
            <Save className="h-3 w-3" aria-hidden="true" /> {busy ? "Saving..." : "Recalculate & Save"}
          </Button>
        </div>
      </div>

      {/* Summary Cards & Cost Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Card className="p-3.5">
            <div className="text-[11px] text-[#5B6470]">Civil Construction</div>
            <div className="text-base font-semibold text-[#111827] mt-0.5">{formatINR(s.civil_construction_cost, true)}</div>
          </Card>
          <Card className="p-3.5">
            <div className="text-[11px] text-[#5B6470]">MEP Services</div>
            <div className="text-base font-semibold text-[#111827] mt-0.5">{formatINR(s.mep_cost, true)}</div>
          </Card>
          <Card className="p-3.5">
            <div className="text-[11px] text-[#5B6470]">Finishing &amp; Joinery</div>
            <div className="text-base font-semibold text-[#111827] mt-0.5">{formatINR(s.finishing_cost, true)}</div>
          </Card>
          <Card className="p-3.5">
            <div className="text-[11px] text-[#5B6470]">Est. Material (62%)</div>
            <div className="text-base font-semibold text-[#3B6E8C] mt-0.5">{formatINR(s.material_cost, true)}</div>
          </Card>
          <Card className="p-3.5">
            <div className="text-[11px] text-[#5B6470]">Est. Labour (38%)</div>
            <div className="text-base font-semibold text-[#3B6E8C] mt-0.5">{formatINR(s.labour_cost, true)}</div>
          </Card>
          <div className="bg-[#1B1E21] text-[#F4F1EB] p-4 border border-[#1B1E21]">
            <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#D9A86C]">Overall (incl. 7%)</div>
            <div className="font-mono text-lg font-semibold text-[#F4F1EB] tabular-nums mt-1">{formatINR(s.estimated_overall_cost, true)}</div>
          </div>
        </div>

        <Card className="lg:col-span-5 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">Cost Distribution</h3>
            <Select value={regionalTier} onChange={(e) => setRegionalTier(e.target.value)} className="text-xs py-1">
              <option value="Pune / Tier-1">Pune / Tier-1</option>
              <option value="Metro Tier-1">Metro Tier-1</option>
              <option value="Tier-2 City">Tier-2 City</option>
              <option value="Semi-Urban">Semi-Urban</option>
            </Select>
          </div>
          <div className="space-y-2.5 text-xs">
            {[
              { label: "Civil Structure", val: s.civil_construction_cost, color: "bg-[#1B4332]" },
              { label: "Finishes & Joinery", val: s.finishing_cost, color: "bg-[#D9A86C]" },
              { label: "MEP Services", val: s.mep_cost, color: "bg-[#4F6F92]" },
            ].map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between font-mono text-[11px] tabular-nums">
                  <span>{bar.label}</span>
                  <span>{formatINR(bar.val)}</span>
                </div>
                <div className="h-1.5 w-full bg-[#1C1B19]/10 overflow-hidden">
                  <div className={`h-full ${bar.color}`} style={{ width: `${Math.round((bar.val / maxBar) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Editable BOQ Table */}
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#EFECE6] border-b border-[#1C1B19]/14 font-mono text-[10px] uppercase tracking-[0.1em] text-[#605D57]">
            <tr>
              <th className="px-3 py-2.5">Category</th>
              <th className="px-3 py-2.5">Description</th>
              <th className="px-3 py-2.5 w-28">Quantity</th>
              <th className="px-3 py-2.5">Unit</th>
              <th className="px-3 py-2.5 w-28">Rate (₹)</th>
              <th className="px-3 py-2.5 text-right">Total (₹)</th>
              <th className="px-3 py-2.5 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6E1]">
            {items.map((it) => (
              <tr key={it.id} className="hover:bg-[#FAFBF9]">
                <td className="px-3 py-2 font-medium text-[#111827]">{it.category}</td>
                <td className="px-3 py-2 text-[#4B5563]">{it.description}</td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    step="0.1"
                    value={it.quantity}
                    onChange={(e) => updateItem(it.id, "quantity", parseFloat(e.target.value) || 0)}
                    className="w-24 rounded border border-[#D4D9D3] px-2 py-1 text-xs font-mono"
                  />
                </td>
                <td className="px-3 py-2 text-[#5B6470]">{it.unit}</td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    step="1"
                    value={it.rate}
                    onChange={(e) => updateItem(it.id, "rate", parseFloat(e.target.value) || 0)}
                    className="w-24 rounded border border-[#D4D9D3] px-2 py-1 text-xs font-mono"
                  />
                </td>
                <td className="px-3 py-2 text-right font-mono font-medium text-[#111827]">
                  {formatINR(it.total_amount)}
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    onClick={() => handleRemove(it.id)}
                    className="p-1 text-[#9CA3AF] hover:text-[#B91C1C] cursor-pointer"
                    title="Remove item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Add Custom BOQ Item */}
      <Card className="p-4">
        <div className="text-xs font-semibold text-[#111827] mb-3">Add Custom BOQ Item</div>
        <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end">
          <Select label="Group" value={newCat} onChange={(e) => setNewCat(e.target.value)}>
            <option value="Civil">Civil</option>
            <option value="MEP">MEP</option>
            <option value="Finishing">Finishing</option>
          </Select>
          <div className="sm:col-span-2">
            <Input
              label="Description"
              placeholder="e.g., Compound wall & gate"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </div>
          <Input label="Qty" type="number" value={newQty} onChange={(e) => setNewQty(parseFloat(e.target.value) || 1)} />
          <Input label="Rate (₹)" type="number" value={newRate} onChange={(e) => setNewRate(parseFloat(e.target.value) || 0)} />
          <Button type="button" variant="outline" onClick={handleAddItem}>
            <Plus className="h-3.5 w-3.5" /> Add Item
          </Button>
        </div>
      </Card>
    </div>
  );
}
