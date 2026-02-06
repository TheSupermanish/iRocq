"use client";

import Link from "next/link";
import type { MarketplaceListing } from "@/types/invoice";

interface InvoiceCardProps {
  listing: MarketplaceListing;
}

const amountLabels: Record<string, string> = {
  "1k-10k": "$1K - $10K",
  "10k-50k": "$10K - $50K",
  "50k-100k": "$50K - $100K",
  "100k-500k": "$100K - $500K",
  "500k+": "$500K+",
};

const maturityLabels: Record<string, string> = {
  "30d": "30 Days",
  "60d": "60 Days",
  "90d": "90 Days",
  "120d": "120 Days",
};

const tierStyles: Record<string, { badge: string; text: string }> = {
  A: {
    badge: "bg-risk-a/10 text-risk-a border-risk-a/30",
    text: "text-risk-a",
  },
  B: {
    badge: "bg-risk-b/10 text-risk-b border-risk-b/30",
    text: "text-risk-b",
  },
  C: {
    badge: "bg-risk-c/10 text-risk-c border-risk-c/30",
    text: "text-risk-c",
  },
};

const tierLabel: Record<string, string> = {
  A: "LOW RISK",
  B: "MED RISK",
  C: "HIGH RISK",
};

export default function InvoiceCard({ listing }: InvoiceCardProps) {
  const discount = listing.discountBps / 100;
  const style = tierStyles[listing.riskTier] || tierStyles.C;
  const truncateSeller = `${listing.seller.slice(0, 6)}...${listing.seller.slice(-4)}`;

  const askNum = listing.askAmount ? Number(listing.askAmount) : 0;
  const fundedNum = listing.totalFunded ? Number(listing.totalFunded) : 0;
  const fundedPct = askNum > 0 ? Math.min((fundedNum / askNum) * 100, 100) : 0;
  const remainingPct = 100 - fundedPct;

  return (
    <Link href={`/invoice/${listing.id}`} className="block">
      <div className="card-hover flex flex-col h-full">
        {/* Top Badges */}
        <div className="flex items-center gap-2 mb-5">
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md border ${style.badge}`}>
            {listing.riskTier} RATING
          </span>
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-md border border-border text-text-muted bg-surface-overlay">
            {amountLabels[listing.amountBracket] || listing.amountBracket}
          </span>
          {listing.status === "settled" && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-md border border-sky-300 text-sky-700 bg-sky-50 ml-auto">
              SETTLED
            </span>
          )}
          {listing.status === "funded" && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-md border border-emerald-300 text-emerald-700 bg-emerald-50 ml-auto">
              FUNDED
            </span>
          )}
          {listing.status !== "funded" && listing.status !== "settled" && listing.stripeVerified && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md border border-emerald-200 text-emerald-700 bg-emerald-50 ml-auto">
              VERIFIED
            </span>
          )}
        </div>

        {/* Large Yield */}
        <div className="mb-4">
          <div className="flex items-baseline gap-1.5">
            <span className={`text-4xl font-bold tracking-tight ${style.text}`}>
              {discount.toFixed(1)}%
            </span>
            <span className="text-sm font-semibold text-text-muted uppercase">
              Yield
            </span>
          </div>
        </div>

        {/* Seller Info */}
        <div className="mb-1">
          <p className="text-base font-semibold text-text truncate">
            {listing.sellerBusinessName || truncateSeller}
          </p>
        </div>
        <div className="flex items-center gap-1.5 mb-4">
          {listing.scoringTaskId && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
              TEE SCORED
            </span>
          )}
          {listing.listingId != null && (
            <span className="text-[10px] text-text-muted font-mono">
              Listing #{listing.listingId}
            </span>
          )}
          <span className="text-[10px] text-text-muted">
            {new Date(listing.listedAt).toLocaleDateString()}
          </span>
        </div>

        {/* Stats Grid */}
        <div className="rounded-xl border border-border bg-surface-overlay p-3 mb-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] font-medium text-text-muted uppercase tracking-wider mb-0.5">
                Maturity
              </p>
              <p className="text-sm font-semibold text-text">
                {maturityLabels[listing.maturityBucket] || listing.maturityBucket}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium text-text-muted uppercase tracking-wider mb-0.5">
                Risk Tier
              </p>
              <p className={`text-sm font-semibold ${style.text}`}>
                Tier {listing.riskTier} &middot; {tierLabel[listing.riskTier]}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium text-text-muted uppercase tracking-wider mb-0.5">
                Bracket
              </p>
              <p className="text-sm font-semibold text-text">
                {amountLabels[listing.amountBracket] || listing.amountBracket}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium text-text-muted uppercase tracking-wider mb-0.5">
                Discount
              </p>
              <p className="text-sm font-semibold text-accent">
                {discount.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        {/* Ask Amount + Progress */}
        <div className="rounded-xl border border-border bg-surface-overlay p-3 mb-5">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-medium text-text-muted uppercase tracking-wider">
              Ask Amount
            </span>
            <span className="text-sm font-bold text-text">
              {askNum > 0
                ? `$${askNum.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                : amountLabels[listing.amountBracket] || "—"}
            </span>
          </div>
          {/* Progress Bar */}
          <div className="w-full h-2 rounded-full bg-border overflow-hidden mb-2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-300"
              style={{ width: `${fundedPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px]">
            <span className={fundedPct > 0 ? "text-primary font-semibold" : "text-text-muted"}>
              {fundedPct.toFixed(0)}% Funded
            </span>
            <span className="text-text-muted">
              {remainingPct.toFixed(0)}% Remaining
            </span>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-auto">
          {listing.status === "settled" ? (
            <div className="w-full h-10 rounded-xl bg-sky-500 flex items-center justify-center text-white text-sm font-semibold">
              View Settlement
            </div>
          ) : listing.status === "funded" ? (
            <div className="w-full h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white text-sm font-semibold">
              View Details
            </div>
          ) : (
            <div className="w-full h-10 rounded-xl bg-gradient-to-r from-primary to-primary-dark flex items-center justify-center text-white text-sm font-semibold transition-all hover:shadow-lg hover:shadow-primary/20">
              Fund Invoice
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
