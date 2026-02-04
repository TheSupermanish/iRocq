"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAccount } from "wagmi";
import { useAppKit } from "@reown/appkit/react";
import { api } from "@/lib/api";
import RiskBadge from "@/components/RiskBadge";
import type { MarketplaceListing } from "@/types/invoice";

interface DbInvoice {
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

function toMarketplaceListing(doc: DbInvoice): MarketplaceListing {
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
    status: (doc.listing?.status as MarketplaceListing["status"]) ?? "open",
    listedAt: doc.listing?.listedAt ?? Date.now(),
  };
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

export default function InvoiceDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { isConnected } = useAccount();
  const { open } = useAppKit();

  const [listing, setListing] = useState<MarketplaceListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api
      .getInvoice(id)
      .then((data) => {
        setListing(toMarketplaceListing(data as DbInvoice));
      })
      .catch(() => {
        setNotFound(true);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center">
          <p className="text-text-muted">Loading invoice...</p>
        </div>
      </div>
    );
  }

  if (notFound || !listing) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4">Invoice Not Found</h1>
          <p className="text-text-muted mb-6">
            This invoice does not exist or has been removed.
          </p>
          <Link href="/marketplace" className="primary">
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const discount = (listing.discountBps / 100).toFixed(1);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        href="/marketplace"
        className="text-sm text-text-muted hover:text-text transition-colors mb-6 inline-block"
      >
        &larr; Back to Marketplace
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold">Invoice #{listing.id}</h1>
              <RiskBadge tier={listing.riskTier} />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-text-muted mb-1">Amount Range</p>
                <p className="text-xl font-semibold">
                  {amountLabels[listing.amountBracket]}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1">Maturity</p>
                <p className="text-xl font-semibold">
                  {maturityLabels[listing.maturityBucket]}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1">Discount Rate</p>
                <p className="text-xl font-semibold text-accent">
                  {discount}%
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1">Status</p>
                <p className="text-xl font-semibold capitalize">
                  {listing.status}
                </p>
              </div>
            </div>
          </div>

          {/* Privacy notice */}
          <div className="card border-primary/20">
            <h3 className="font-semibold mb-2 text-sm">
              Privacy Guarantee
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              This invoice&apos;s raw data (client name, exact amount, payment
              terms) is encrypted via iExec DataProtector and was scored inside a
              TEE. Only the risk tier, amount bracket, and maturity bucket shown
              above are public. The seller controls access to the underlying
              data.
            </p>
          </div>

          {/* Protected data reference */}
          <div className="card">
            <h3 className="font-semibold mb-3 text-sm">On-Chain References</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-text-muted">
                  Protected Data Address
                </span>
                <span className="text-xs font-mono text-text">
                  {listing.protectedDataAddress}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-text-muted">Seller</span>
                <span className="text-xs font-mono text-text">
                  {listing.seller}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-text-muted">Listed</span>
                <span className="text-xs text-text">
                  {new Date(listing.listedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Funding panel */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="font-semibold mb-4">Fund This Invoice</h2>
            {!isConnected ? (
              <div>
                <p className="text-sm text-text-muted mb-4">
                  Connect your wallet to fund this invoice and earn yield at
                  maturity.
                </p>
                <button
                  onClick={() => open({ view: "Connect" })}
                  className="primary w-full"
                >
                  Connect Wallet
                </button>
              </div>
            ) : listing.status === "open" ? (
              <div>
                <p className="text-sm text-text-muted mb-4">
                  Fund this invoice at a {discount}% discount. You&apos;ll
                  receive the full face value at maturity.
                </p>
                <div className="mb-4">
                  <label className="block text-xs text-text-muted mb-1">
                    Amount (ETH)
                  </label>
                  <input
                    type="number"
                    placeholder="0.1"
                    min="0"
                    step="0.001"
                  />
                </div>
                <button className="primary w-full">Fund Invoice</button>
                <p className="text-xs text-text-muted mt-2 text-center">
                  Funds are sent directly to the seller via smart contract
                </p>
              </div>
            ) : (
              <p className="text-sm text-text-muted">
                This invoice has already been {listing.status}.
              </p>
            )}
          </div>

          <div className="card">
            <h3 className="font-semibold mb-3 text-sm">Risk Breakdown</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text-muted">Amount Risk</span>
                  <span className="text-text">
                    {listing.amountBracket === "1k-10k" ||
                    listing.amountBracket === "10k-50k"
                      ? "Low"
                      : listing.amountBracket === "50k-100k"
                      ? "Medium"
                      : "High"}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-overlay rounded-full">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{
                      width:
                        listing.amountBracket === "1k-10k"
                          ? "20%"
                          : listing.amountBracket === "10k-50k"
                          ? "40%"
                          : listing.amountBracket === "50k-100k"
                          ? "60%"
                          : listing.amountBracket === "100k-500k"
                          ? "80%"
                          : "100%",
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text-muted">Maturity Risk</span>
                  <span className="text-text">
                    {listing.maturityBucket === "30d"
                      ? "Low"
                      : listing.maturityBucket === "60d"
                      ? "Medium"
                      : "High"}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-overlay rounded-full">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{
                      width:
                        listing.maturityBucket === "30d"
                          ? "25%"
                          : listing.maturityBucket === "60d"
                          ? "50%"
                          : listing.maturityBucket === "90d"
                          ? "75%"
                          : "100%",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
