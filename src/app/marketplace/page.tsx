"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import InvoiceCard from "@/components/InvoiceCard";
import FilterBar, { type Filters } from "@/components/FilterBar";
import type { MarketplaceListing } from "@/types/invoice";

interface DbListing {
  invoiceId: string;
  owner: string;
  sellerBusinessName?: string;
  protectedDataAddress?: string;
  riskTier?: string;
  amountBracket?: string;
  maturityBucket?: string;
  discountBps?: number;
  askAmount?: string;
  verifiedAmount?: string;
  stripeVerified?: boolean;
  scoring?: {
    taskId?: string;
    dealId?: string;
  };
  listing?: {
    status: string;
    discountBps?: number;
    askAmount?: string;
    totalFunded?: string;
    listedAt: number;
    listingId?: number;
  };
}

function toMarketplaceListing(doc: DbListing): MarketplaceListing {
  return {
    id: doc.invoiceId,
    seller: doc.owner,
    sellerBusinessName: doc.sellerBusinessName,
    protectedDataAddress: doc.protectedDataAddress ?? "",
    riskTier: (doc.riskTier as MarketplaceListing["riskTier"]) ?? "C",
    amountBracket:
      (doc.amountBracket as MarketplaceListing["amountBracket"]) ?? "1k-10k",
    maturityBucket:
      (doc.maturityBucket as MarketplaceListing["maturityBucket"]) ?? "30d",
    discountBps: doc.listing?.discountBps ?? doc.discountBps ?? 0,
    askAmount: doc.listing?.askAmount ?? doc.askAmount,
    faceValue: doc.verifiedAmount,
    listingId: doc.listing?.listingId,
    totalFunded: doc.listing?.totalFunded,
    stripeVerified: doc.stripeVerified,
    scoringTaskId: doc.scoring?.taskId,
    scoringDealId: doc.scoring?.dealId,
    status:
      (doc.listing?.status as MarketplaceListing["status"]) ?? "open",
    listedAt: doc.listing?.listedAt ?? Date.now(),
  };
}

export default function MarketplacePage() {
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState<Filters>({
    riskTier: "all",
    amountBracket: "all",
    maturityBucket: "all",
  });

  useEffect(() => {
    api
      .getMarketplace()
      .then((data) => {
        const docs = data as DbListing[];
        setListings(docs.map(toMarketplaceListing));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return listings.filter((l) => {
      if (filters.riskTier !== "all" && l.riskTier !== filters.riskTier)
        return false;
      if (
        filters.amountBracket !== "all" &&
        l.amountBracket !== filters.amountBracket
      )
        return false;
      if (
        filters.maturityBucket !== "all" &&
        l.maturityBucket !== filters.maturityBucket
      )
        return false;
      return true;
    });
  }, [filters, listings]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Marketplace</h1>
          <p className="text-text-muted text-sm mt-1 max-w-lg">
            Browse anonymized invoices scored by a TEE. Only risk tiers, amount
            brackets, and maturity are visible — raw invoice data stays encrypted.
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-3xl font-bold text-primary">
            {listings.length}
          </p>
          <p className="text-xs text-text-muted">Active Listings</p>
        </div>
      </div>

      {/* Privacy Banner */}
      <div className="card border-primary/20 mb-6">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
            <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div className="text-sm">
            <p className="font-medium text-text mb-1">Privacy-Preserving Marketplace</p>
            <p className="text-text-muted text-xs leading-relaxed">
              Every invoice listed here was encrypted client-side and scored inside
              an Intel SGX enclave. You see risk tier, amount bracket, maturity, and
              seller reputation — never client names, exact amounts, or payment terms.
              After funding, the seller can grant you encrypted data access via a privacy flip.
            </p>
          </div>
        </div>
      </div>

      <FilterBar filters={filters} onChange={setFilters} />

      {loading ? (
        <div className="card text-center py-16">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-muted">Loading listings...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-16">
          {listings.length === 0 ? (
            <>
              <div className="w-12 h-12 rounded-xl bg-surface-overlay flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-text-muted font-medium mb-2">No invoices listed yet</p>
              <p className="text-text-muted/70 text-sm mb-6 max-w-md mx-auto">
                Sellers can protect, score, and list invoices from the Create page.
                Listed invoices appear here with anonymized risk metadata.
              </p>
              <Link href="/dashboard" className="primary h-9 text-xs px-4">
                Create Invoice
              </Link>
            </>
          ) : (
            <>
              <p className="text-text-muted font-medium mb-2">No matches</p>
              <p className="text-text-muted/70 text-sm">
                No invoices match your current filters. Try adjusting the risk tier,
                amount bracket, or maturity criteria.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((listing) => (
            <InvoiceCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
