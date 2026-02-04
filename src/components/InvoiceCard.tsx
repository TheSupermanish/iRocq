"use client";

import Link from "next/link";
import RiskBadge from "./RiskBadge";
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

export default function InvoiceCard({ listing }: InvoiceCardProps) {
  const discount = (listing.discountBps / 100).toFixed(1);

  return (
    <Link href={`/invoice/${listing.id}`}>
      <div className="card-hover">
        <div className="flex items-start justify-between mb-4">
          <RiskBadge tier={listing.riskTier} size="sm" />
          <span className="text-xs text-text-muted font-mono">
            #{listing.id}
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-xs text-text-muted mb-1">Amount Range</p>
            <p className="text-lg font-semibold">
              {amountLabels[listing.amountBracket] || listing.amountBracket}
            </p>
          </div>

          <div className="flex justify-between">
            <div>
              <p className="text-xs text-text-muted mb-0.5">Maturity</p>
              <p className="text-sm font-medium">
                {maturityLabels[listing.maturityBucket] || listing.maturityBucket}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-text-muted mb-0.5">Discount</p>
              <p className="text-sm font-medium text-accent">{discount}%</p>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border">
          <div className="flex justify-between items-center">
            <span className="text-xs text-text-muted">
              {new Date(listing.listedAt).toLocaleDateString()}
            </span>
            <span className="text-xs font-medium text-primary">
              View Details &rarr;
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
