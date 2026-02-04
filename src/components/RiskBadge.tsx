import type { RiskTier } from "@/types/invoice";

interface RiskBadgeProps {
  tier: RiskTier;
  size?: "sm" | "md" | "lg";
}

const tierConfig: Record<
  RiskTier,
  { label: string; color: string; bg: string }
> = {
  A: {
    label: "Low Risk",
    color: "text-risk-a",
    bg: "bg-risk-a/10 border-risk-a/20",
  },
  B: {
    label: "Medium Risk",
    color: "text-risk-b",
    bg: "bg-risk-b/10 border-risk-b/20",
  },
  C: {
    label: "High Risk",
    color: "text-risk-c",
    bg: "bg-risk-c/10 border-risk-c/20",
  },
};

const sizeClasses = {
  sm: "text-xs px-2 py-0.5",
  md: "text-sm px-2.5 py-1",
  lg: "text-base px-3 py-1.5",
};

export default function RiskBadge({ tier, size = "md" }: RiskBadgeProps) {
  const config = tierConfig[tier];

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${config.bg} ${config.color} ${sizeClasses[size]}`}
    >
      <span className="font-bold">Tier {tier}</span>
      <span className="font-normal opacity-80">{config.label}</span>
    </span>
  );
}
