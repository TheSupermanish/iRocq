"use client";

import { useState, useEffect, useMemo } from "react";
import { api } from "@/lib/api";
import InvoiceCard from "@/components/InvoiceCard";
import FilterBar, { type Filters } from "@/components/FilterBar";
import type { MarketplaceListing } from "@/types/invoice";

interface DbListing {
  invoiceId: string;
  owner: string;
  protectedDataAddress?: string;
  riskTier?: string;
  amountBracket?: string;
  maturityBucket?: string;
  discountBps?: number;
  listing?: {
    status: string;
    discountBps?: number;
    funder?: string;
    listedAt: number;
  };
}

function toMarketplaceListing(doc: DbListing): MarketplaceListing {
  return {
    id: doc.invoiceId,
    seller: doc.owner,
    protectedDataAddress: doc.protectedDataAddress ?? "",
    riskTier: (doc.riskTier as MarketplaceListing["riskTier"]) ?? "C",
    amountBracket:
      (doc.amountBracket as MarketplaceListing["amountBracket"]) ?? "1k-10k",
    maturityBucket:
      (doc.maturityBucket as MarketplaceListing["maturityBucket"]) ?? "30d",
    discountBps: doc.listing?.discountBps ?? doc.discountBps ?? 0,
    funder: doc.listing?.funder,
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
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Marketplace</h1>
          <p className="text-text-muted text-sm mt-1">
            Browse anonymized invoices. Only risk tiers and brackets are
            visible -- raw data stays encrypted.
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary">
            {listings.length}
          </p>
          <p className="text-xs text-text-muted">Active Listings</p>
        </div>
      </div>

      <FilterBar filters={filters} onChange={setFilters} />

      {loading ? (
        <div className="card text-center py-12">
          <p className="text-text-muted">Loading listings...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-text-muted">
            {listings.length === 0
              ? "No invoices listed yet. Sellers can list scored invoices from the dashboard."
              : "No invoices match your filters. Try adjusting the criteria."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((listing) => (
            <InvoiceCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
