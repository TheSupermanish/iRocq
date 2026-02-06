"use client";

import type { RiskTier, AmountBracket, MaturityBucket } from "@/types/invoice";

interface Filters {
  riskTier: RiskTier | "all";
  amountBracket: AmountBracket | "all";
  maturityBucket: MaturityBucket | "all";
}

interface FilterBarProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export default function FilterBar({ filters, onChange }: FilterBarProps) {
  const update = (key: keyof Filters, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="flex flex-wrap gap-3 mb-6">
      <select
        value={filters.riskTier}
        onChange={(e) => update("riskTier", e.target.value)}
        className="h-9 text-xs"
      >
        <option value="all">All Risk Tiers</option>
        <option value="A">Tier A - Low Risk</option>
        <option value="B">Tier B - Medium Risk</option>
        <option value="C">Tier C - High Risk</option>
      </select>

      <select
        value={filters.amountBracket}
        onChange={(e) => update("amountBracket", e.target.value)}
        className="h-9 text-xs"
      >
        <option value="all">All Amounts</option>
        <option value="1k-10k">$1K - $10K</option>
        <option value="10k-50k">$10K - $50K</option>
        <option value="50k-100k">$50K - $100K</option>
        <option value="100k-500k">$100K - $500K</option>
        <option value="500k+">$500K+</option>
      </select>

      <select
        value={filters.maturityBucket}
        onChange={(e) => update("maturityBucket", e.target.value)}
        className="h-9 text-xs"
      >
        <option value="all">All Maturities</option>
        <option value="30d">30 Days</option>
        <option value="60d">60 Days</option>
        <option value="90d">90 Days</option>
        <option value="120d">120 Days</option>
      </select>
    </div>
  );
}

export type { Filters };
