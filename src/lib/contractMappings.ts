import type { RiskTier, AmountBracket, MaturityBucket } from "@/types/invoice";

export const RISK_TIER_TO_UINT8: Record<RiskTier, number> = { A: 0, B: 1, C: 2 };
export const UINT8_TO_RISK_TIER: Record<number, RiskTier> = { 0: "A", 1: "B", 2: "C" };

export const AMOUNT_BRACKET_TO_UINT8: Record<AmountBracket, number> = {
  "1k-10k": 0,
  "10k-50k": 1,
  "50k-100k": 2,
  "100k-500k": 3,
  "500k+": 4,
};
export const UINT8_TO_AMOUNT_BRACKET: Record<number, AmountBracket> = {
  0: "1k-10k",
  1: "10k-50k",
  2: "50k-100k",
  3: "100k-500k",
  4: "500k+",
};

export const MATURITY_BUCKET_TO_DAYS: Record<MaturityBucket, number> = {
  "30d": 30,
  "60d": 60,
  "90d": 90,
  "120d": 120,
};

export const LISTING_STATUS_MAP: Record<number, string> = {
  0: "open",
  1: "funded",
  2: "settled",
  3: "cancelled",
  4: "defaulted",
};
