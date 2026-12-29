export function formatINR(amount: number, compact = false): string {
  if (!Number.isFinite(amount)) return "₹0";
  if (compact) {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    }
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2)} L`;
    }
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function convertUnitToSqft(val: number, unit: string): number {
  const factors: Record<string, number> = {
    sqft: 1,
    sqm: 10.7639104,
    guntha: 1089,
    acres: 43560,
  };
  return Math.round(val * (factors[unit] ?? 1) * 100) / 100;
}
