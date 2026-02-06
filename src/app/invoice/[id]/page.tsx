"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAccount, useWriteContract, useReadContract } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { waitForTransactionReceipt } from "@wagmi/core";
import { toast } from "sonner";
import { useAppKit } from "@reown/appkit/react";
import { api } from "@/lib/api";
import { wagmiAdapter } from "@/config/wagmiConfig";
import {
  MARKETPLACE_ABI,
  MARKETPLACE_ADDRESS,
  MOCKUSD_ABI,
  MOCKUSD_ADDRESS,
} from "@/config/marketplaceAbi";
import { useChainSwitch } from "@/hooks/useChainSwitch";
import { useDataProtector } from "@/hooks/useDataProtector";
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
  askAmount?: string;
  verifiedAmount?: string;
  stripeVerified?: boolean;
  listingId?: number;
  listing?: {
    status: string;
    discountBps?: number;
    listedAt: number;
    askAmount?: string;
    totalFunded?: string;
  };
  scoring?: {
    riskTier?: string;
    scoredAt?: number;
    taskId?: string;
    dealId?: string;
  };
  grantLog?: Array<{
    grantedTo: string;
    app?: string;
    volume: number;
    grantedAt: number;
  }>;
}

interface OnChainContribution {
  funder: string;
  amount: bigint;
  fundedAt: bigint;
  redeemed: boolean;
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
    faceValue: doc.verifiedAmount,
    askAmount: doc.listing?.askAmount ?? doc.askAmount,
    totalFunded: doc.listing?.totalFunded,
    stripeVerified: doc.stripeVerified,
    status: (doc.listing?.status as MarketplaceListing["status"]) ?? "open",
    listedAt: doc.listing?.listedAt ?? Date.now(),
    listingId: doc.listingId,
    scoringTaskId: doc.scoring?.taskId,
    scoringDealId: doc.scoring?.dealId,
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

const MUSD_DECIMALS = 6;

export default function InvoiceDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { isConnected, address } = useAccount();
  const { open } = useAppKit();
  const { writeContractAsync } = useWriteContract();
  const { ensureArbitrumSepolia } = useChainSwitch();
  const { dataProtectorCore } = useDataProtector();

  const [listing, setListing] = useState<MarketplaceListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [fundAmount, setFundAmount] = useState("");
  const [isMinting, setIsMinting] = useState(false);
  const [isFunding, setIsFunding] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [isGrantingAccess, setIsGrantingAccess] = useState(false);
  const [grantedAddresses, setGrantedAddresses] = useState<Set<string>>(new Set());
  const [sellerBusinessName, setSellerBusinessName] = useState<string | null>(null);

  // Read mUSDC balance
  const { data: musdBalance, refetch: refetchBalance } = useReadContract({
    address: MOCKUSD_ADDRESS,
    abi: MOCKUSD_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Read seller profile
  const { data: sellerProfile } = useReadContract({
    address: MARKETPLACE_ADDRESS,
    abi: MARKETPLACE_ABI,
    functionName: "getSellerProfile",
    args: listing?.seller ? [listing.seller as `0x${string}`] : undefined,
    query: { enabled: !!listing?.seller },
  });

  // Read on-chain contributions
  const { data: onChainContributions, refetch: refetchContributions } = useReadContract({
    address: MARKETPLACE_ADDRESS,
    abi: MARKETPLACE_ABI,
    functionName: "getContributions",
    args: listing?.listingId !== undefined ? [BigInt(listing.listingId)] : undefined,
    query: { enabled: listing?.listingId !== undefined },
  });

  // Read on-chain listing for live data
  const { data: onChainListing, refetch: refetchListing } = useReadContract({
    address: MARKETPLACE_ADDRESS,
    abi: MARKETPLACE_ABI,
    functionName: "getListing",
    args: listing?.listingId !== undefined ? [BigInt(listing.listingId)] : undefined,
    query: { enabled: listing?.listingId !== undefined },
  });

  useEffect(() => {
    api
      .getInvoice(id, address)
      .then((data) => {
        const doc = data as DbInvoice;
        setListing(toMarketplaceListing(doc));
        if (doc.grantLog) {
          setGrantedAddresses(new Set(doc.grantLog.map((g) => g.grantedTo.toLowerCase())));
        }
        // Fetch seller business name
        if (doc.owner) {
          fetch(`/api/stripe/connect?wallet=${doc.owner}`)
            .then((r) => r.json())
            .then((d) => { if (d.connected) setSellerBusinessName(d.connection.businessName); })
            .catch(() => {});
        }
      })
      .catch(() => {
        setNotFound(true);
      })
      .finally(() => setLoading(false));
  }, [id, address]);

  // Derive contributions list
  const contributions = useMemo(() => {
    if (!onChainContributions) return [];
    return (onChainContributions as OnChainContribution[]).map((c) => ({
      funder: c.funder,
      amount: formatUnits(c.amount, MUSD_DECIMALS),
      fundedAt: new Date(Number(c.fundedAt) * 1000),
      redeemed: c.redeemed,
    }));
  }, [onChainContributions]);

  // Live on-chain data
  const liveOnChain = useMemo(() => {
    if (!onChainListing) return null;
    const l = onChainListing as {
      totalFunded: bigint;
      askAmount: bigint;
      faceValue: bigint;
      totalRepaid: bigint;
      fundsReleased: boolean;
    };
    return {
      totalFunded: formatUnits(l.totalFunded, MUSD_DECIMALS),
      askAmount: formatUnits(l.askAmount, MUSD_DECIMALS),
      faceValue: formatUnits(l.faceValue, MUSD_DECIMALS),
      totalRepaid: formatUnits(l.totalRepaid, MUSD_DECIMALS),
      fundsReleased: l.fundsReleased,
      totalFundedRaw: l.totalFunded,
      askAmountRaw: l.askAmount,
      faceValueRaw: l.faceValue,
    };
  }, [onChainListing]);

  const askAmountNum = liveOnChain
    ? Number(liveOnChain.askAmount)
    : listing?.askAmount
    ? Number(listing.askAmount)
    : 0;
  const faceValueNum = liveOnChain
    ? Number(liveOnChain.faceValue)
    : listing?.faceValue
    ? Number(listing.faceValue)
    : 0;
  const totalFundedNum = liveOnChain ? Number(liveOnChain.totalFunded) : 0;
  const totalRepaidNum = liveOnChain ? Number(liveOnChain.totalRepaid) : 0;
  const fundsReleased = liveOnChain?.fundsReleased ?? false;
  const remainingAmount = Math.max(0, askAmountNum - totalFundedNum);
  const fundingPercent = askAmountNum > 0 ? Math.min(100, (totalFundedNum / askAmountNum) * 100) : 0;

  // Derive effective status from on-chain data (source of truth)
  // DB can be stale if the funder's browser failed the DB update after on-chain tx
  const effectiveStatus = useMemo((): MarketplaceListing["status"] => {
    if (!listing) return "open";
    if (liveOnChain) {
      if (Number(liveOnChain.totalRepaid) > 0) return "settled";
      if (liveOnChain.fundsReleased) return "funded";
    }
    return listing.status;
  }, [listing, liveOnChain]);

  // Auto-sync DB when on-chain status differs
  useEffect(() => {
    if (!listing || !liveOnChain) return;
    if (effectiveStatus !== listing.status) {
      api.updateInvoice(listing.id, {
        status: effectiveStatus === "funded" ? "funded" : effectiveStatus === "settled" ? "settled" : listing.status,
        listing: { status: effectiveStatus, totalFunded: liveOnChain.totalFunded },
      }).then(() => {
        setListing((prev) => prev ? { ...prev, status: effectiveStatus, totalFunded: liveOnChain.totalFunded } : prev);
      }).catch(console.error);
    }
  }, [effectiveStatus, listing, liveOnChain]);

  const isSeller =
    listing && address && listing.seller.toLowerCase() === address.toLowerCase();

  const isAFunder = useMemo(() => {
    if (!address || !contributions.length) return false;
    return contributions.some(
      (c) => c.funder.toLowerCase() === address.toLowerCase()
    );
  }, [address, contributions]);

  const myContribution = useMemo(() => {
    if (!address || !contributions.length) return 0;
    return contributions
      .filter((c) => c.funder.toLowerCase() === address.toLowerCase())
      .reduce((sum, c) => sum + Number(c.amount), 0);
  }, [address, contributions]);

  const myRedeemed = useMemo(() => {
    if (!address || !contributions.length) return false;
    return contributions
      .filter((c) => c.funder.toLowerCase() === address.toLowerCase())
      .every((c) => c.redeemed);
  }, [address, contributions]);

  const handleMint = async () => {
    if (!address) return;
    setIsMinting(true);
    const tid = "mint";

    try {
      toast.loading("Switching to Arbitrum Sepolia...", { id: tid });
      await ensureArbitrumSepolia();
      toast.loading("Minting 10,000 mUSDC to your wallet...", { id: tid });

      const hash = await writeContractAsync({
        address: MOCKUSD_ADDRESS,
        abi: MOCKUSD_ABI,
        functionName: "mint",
        args: [address, parseUnits("10000", MUSD_DECIMALS)],
        chainId: 421614,
      });

      toast.loading("Waiting for confirmation...", { id: tid });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash });
      await refetchBalance();
      toast.success("Minted 10,000 mUSDC!", { id: tid });
    } catch (error) {
      toast.error(`Mint failed: ${error instanceof Error ? error.message : "Unknown error"}`, { id: tid });
    } finally {
      setIsMinting(false);
    }
  };

  const handleFund = async () => {
    if (listing?.listingId == null || !fundAmount || !address) return;

    setIsFunding(true);
    const tid = "fund";

    try {
      toast.loading("Switching to Arbitrum Sepolia...", { id: tid });
      await ensureArbitrumSepolia();
      const amountUnits = parseUnits(fundAmount, MUSD_DECIMALS);

      toast.loading("Approving mUSDC spend...", { id: tid });
      const approveHash = await writeContractAsync({
        address: MOCKUSD_ADDRESS,
        abi: MOCKUSD_ABI,
        functionName: "approve",
        args: [MARKETPLACE_ADDRESS, amountUnits],
        chainId: 421614,
      });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash: approveHash });

      toast.loading("Confirm funding transaction...", { id: tid });
      const hash = await writeContractAsync({
        address: MARKETPLACE_ADDRESS,
        abi: MARKETPLACE_ABI,
        functionName: "fundInvoice",
        args: [BigInt(listing.listingId), amountUnits],
        chainId: 421614,
      });

      toast.loading("Waiting for on-chain confirmation...", { id: tid });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash });

      await Promise.all([refetchContributions(), refetchListing(), refetchBalance()]);

      const newTotalFunded = totalFundedNum + Number(fundAmount);
      const isNowFullyFunded = newTotalFunded >= askAmountNum;

      await api.updateInvoice(listing.id, {
        status: isNowFullyFunded ? "funded" : "listed",
        listing: {
          status: isNowFullyFunded ? "funded" : "open",
          totalFunded: String(newTotalFunded),
        },
      });

      if (isNowFullyFunded) {
        setListing({ ...listing, status: "funded", totalFunded: String(newTotalFunded) });
      } else {
        setListing({ ...listing, totalFunded: String(newTotalFunded) });
      }

      toast.success(
        isNowFullyFunded
          ? `Invoice fully funded! Funds released to seller (minus 1% fee).`
          : `Contributed ${fundAmount} mUSDC to escrow (${Math.round((newTotalFunded / askAmountNum) * 100)}% funded)`,
        { id: tid }
      );
      setFundAmount("");
    } catch (error) {
      toast.error(
        `Funding failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        { id: tid }
      );
    } finally {
      setIsFunding(false);
    }
  };

  const handleSettle = async () => {
    if (listing?.listingId == null || !address) return;

    setIsSettling(true);
    const tid = "settle";

    try {
      toast.loading("Switching to Arbitrum Sepolia...", { id: tid });
      await ensureArbitrumSepolia();

      const faceValueUnits = liveOnChain?.faceValueRaw ?? parseUnits(String(faceValueNum), MUSD_DECIMALS);
      toast.loading("Approving mUSDC spend (invoice amount)...", { id: tid });
      const approveHash = await writeContractAsync({
        address: MOCKUSD_ADDRESS,
        abi: MOCKUSD_ABI,
        functionName: "approve",
        args: [MARKETPLACE_ADDRESS, faceValueUnits],
        chainId: 421614,
      });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash: approveHash });

      toast.loading("Confirm settlement...", { id: tid });
      const hash = await writeContractAsync({
        address: MARKETPLACE_ADDRESS,
        abi: MARKETPLACE_ABI,
        functionName: "settleInvoice",
        args: [BigInt(listing.listingId)],
        chainId: 421614,
      });

      toast.loading("Waiting for on-chain confirmation...", { id: tid });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash });

      await api.updateInvoice(listing.id, {
        status: "settled",
        listing: { status: "settled" },
      });

      setListing({ ...listing, status: "settled" });
      await Promise.all([refetchListing(), refetchBalance()]);
      toast.success("Invoice settled! Funders can now redeem their returns.", { id: tid });
    } catch (error) {
      toast.error(
        `Settlement failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        { id: tid }
      );
    } finally {
      setIsSettling(false);
    }
  };

  const handleRedeem = async () => {
    if (listing?.listingId == null || !address) return;

    setIsRedeeming(true);
    const tid = "redeem";

    try {
      toast.loading("Switching to Arbitrum Sepolia...", { id: tid });
      await ensureArbitrumSepolia();

      toast.loading("Confirm redemption...", { id: tid });
      const hash = await writeContractAsync({
        address: MARKETPLACE_ADDRESS,
        abi: MARKETPLACE_ABI,
        functionName: "redeemFunds",
        args: [BigInt(listing.listingId)],
        chainId: 421614,
      });

      toast.loading("Waiting for on-chain confirmation...", { id: tid });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash });

      await Promise.all([refetchContributions(), refetchListing(), refetchBalance()]);

      const myShare = totalFundedNum > 0 ? myContribution / totalFundedNum : 0;
      const myReturn = totalRepaidNum * myShare;

      toast.success(
        `Redeemed ${myReturn.toLocaleString(undefined, { maximumFractionDigits: 2 })} mUSDC! Yield: +${(myReturn - myContribution).toLocaleString(undefined, { maximumFractionDigits: 2 })} mUSDC`,
        { id: tid }
      );
    } catch (error) {
      toast.error(
        `Redeem failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        { id: tid }
      );
    } finally {
      setIsRedeeming(false);
    }
  };

  const handleCancel = async () => {
    if (listing?.listingId == null) return;

    setIsCancelling(true);
    const tid = "cancel";

    try {
      toast.loading("Switching to Arbitrum Sepolia...", { id: tid });
      await ensureArbitrumSepolia();
      toast.loading("Confirm cancellation in your wallet...", { id: tid });

      const hash = await writeContractAsync({
        address: MARKETPLACE_ADDRESS,
        abi: MARKETPLACE_ABI,
        functionName: "cancelInvoice",
        args: [BigInt(listing.listingId)],
        chainId: 421614,
      });

      toast.loading("Waiting for on-chain confirmation...", { id: tid });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash });

      await api.updateInvoice(listing.id, {
        status: "scored",
        listing: { status: "cancelled" },
      });

      setListing({ ...listing, status: "cancelled" });
      toast.success("Listing cancelled. Escrowed funds refunded to funders.", { id: tid });
    } catch (error) {
      toast.error(
        `Cancel failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        { id: tid }
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const handleClaimDefault = async () => {
    if (listing?.listingId == null) return;

    setIsClaiming(true);
    const tid = "default";

    try {
      toast.loading("Switching to Arbitrum Sepolia...", { id: tid });
      await ensureArbitrumSepolia();
      toast.loading("Confirm default claim in your wallet...", { id: tid });

      const hash = await writeContractAsync({
        address: MARKETPLACE_ADDRESS,
        abi: MARKETPLACE_ABI,
        functionName: "claimDefault",
        args: [BigInt(listing.listingId)],
        chainId: 421614,
      });

      toast.loading("Waiting for on-chain confirmation...", { id: tid });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash });

      await api.updateInvoice(listing.id, {
        status: "defaulted",
        listing: { status: "defaulted" },
      });

      setListing({ ...listing, status: "defaulted" });
      toast.success("Default claimed. Seller deposit slashed pro-rata to all funders.", { id: tid });
      refetchBalance();
    } catch (error) {
      toast.error(
        `Default claim failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        { id: tid }
      );
    } finally {
      setIsClaiming(false);
    }
  };

  const handleGrantAccess = async (funderAddress: string) => {
    if (!listing?.protectedDataAddress || !dataProtectorCore) return;

    setIsGrantingAccess(true);
    const tid = `grant-${funderAddress.slice(0, 8)}`;
    toast.loading("Granting encrypted data access...", { id: tid });

    try {
      const iAppAddress =
        process.env.NEXT_PUBLIC_SCORING_IAPP_ADDRESS ||
        "0x0000000000000000000000000000000000000000";

      await dataProtectorCore.grantAccess({
        protectedData: listing.protectedDataAddress,
        authorizedApp: iAppAddress !== "0x0000000000000000000000000000000000000000"
          ? iAppAddress
          : undefined as unknown as string,
        authorizedUser: funderAddress,
        pricePerAccess: 0,
        numberOfAccess: 1,
      });

      await api.updateInvoice(listing.id, {
        grant: {
          grantedTo: funderAddress,
          app: iAppAddress,
          volume: 1,
          grantedAt: Date.now(),
        },
      });

      setGrantedAddresses((prev) => new Set([...prev, funderAddress.toLowerCase()]));
      toast.success(`Data access granted to ${funderAddress.slice(0, 6)}...${funderAddress.slice(-4)}`, { id: tid });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed";
      if (msg.includes("already exists") || msg.includes("order already")) {
        setGrantedAddresses((prev) => new Set([...prev, funderAddress.toLowerCase()]));
        toast.info("Data access was already granted.", { id: tid });
      } else {
        toast.error(`Grant access failed: ${msg}`, { id: tid });
      }
    } finally {
      setIsGrantingAccess(false);
    }
  };

  const handleGrantAllFunders = async () => {
    const ungrantedFunders = contributions
      .map((c) => c.funder)
      .filter((f, i, arr) => arr.indexOf(f) === i)
      .filter((f) => !grantedAddresses.has(f.toLowerCase()));

    for (const funder of ungrantedFunders) {
      await handleGrantAccess(funder);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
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
  const hasContract =
    MARKETPLACE_ADDRESS !== "0x0000000000000000000000000000000000000000";
  const balanceFormatted = musdBalance
    ? formatUnits(musdBalance as bigint, MUSD_DECIMALS)
    : "0";

  const uniqueFunders = contributions
    .map((c) => c.funder)
    .filter((f, i, arr) => arr.indexOf(f) === i);

  const expectedReturn = fundAmount && faceValueNum > 0 && askAmountNum > 0
    ? (Number(fundAmount) / askAmountNum * faceValueNum).toFixed(2)
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        href="/marketplace"
        className="text-sm text-text-muted hover:text-text transition-colors mb-6 inline-block"
      >
        &larr; Back to Marketplace
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Invoice Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold">Invoice #{listing.id.slice(0, 8)}</h1>
                  {listing.stripeVerified && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#635BFF]/10 text-[#635BFF]">
                      Stripe Verified
                    </span>
                  )}
                </div>
                {listing.listingId !== undefined && (
                  <span className="text-xs text-primary font-mono bg-primary/10 px-2 py-0.5 rounded mt-1 inline-block">
                    On-chain #{listing.listingId}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <RiskBadge tier={listing.riskTier} />
                <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                  effectiveStatus === "open" ? "bg-blue-50 text-blue-700" :
                  effectiveStatus === "funded" ? "bg-emerald-50 text-emerald-700" :
                  effectiveStatus === "settled" ? "bg-green-50 text-green-700" :
                  effectiveStatus === "cancelled" ? "bg-gray-100 text-gray-600" :
                  "bg-red-50 text-red-700"
                }`}>
                  {effectiveStatus}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {faceValueNum > 0 && (
                <div className="bg-surface-overlay rounded-xl p-3">
                  <p className="text-xs text-text-muted mb-1">Invoice Amount</p>
                  <p className="text-lg font-bold">{faceValueNum.toLocaleString()}</p>
                  <p className="text-xs text-text-muted">mUSDC</p>
                </div>
              )}
              <div className="bg-surface-overlay rounded-xl p-3">
                <p className="text-xs text-text-muted mb-1">Ask Amount</p>
                <p className="text-lg font-bold text-primary">
                  {askAmountNum > 0 ? `${askAmountNum.toLocaleString()}` : "N/A"}
                </p>
                <p className="text-xs text-text-muted">mUSDC</p>
              </div>
              <div className="bg-surface-overlay rounded-xl p-3">
                <p className="text-xs text-text-muted mb-1">Maturity</p>
                <p className="text-lg font-bold">{maturityLabels[listing.maturityBucket]}</p>
              </div>
              <div className="bg-surface-overlay rounded-xl p-3">
                <p className="text-xs text-text-muted mb-1">Discount Rate</p>
                <p className="text-lg font-bold text-accent">{discount}%</p>
              </div>
            </div>

          </div>

          {/* Funding Progress */}
          {listing.listingId !== undefined && (effectiveStatus === "open" || effectiveStatus === "funded" || effectiveStatus === "settled") && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm">Funding Progress</h3>
                <span className="text-sm font-bold">{fundingPercent > 0 && fundingPercent < 1 ? "<1" : fundingPercent.toFixed(0)}%</span>
              </div>

              <div className="w-full h-3 bg-surface-overlay rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    fundingPercent >= 100 ? "bg-emerald-500" :
                    fundingPercent >= 50 ? "bg-primary" : "bg-blue-400"
                  }`}
                  style={{ width: `${fundingPercent > 0 ? Math.max(fundingPercent, 2) : 0}%` }}
                />
              </div>

              <div className="flex justify-between text-xs text-text-muted">
                <span><span className="font-semibold text-text">{totalFundedNum.toLocaleString()}</span> mUSDC funded</span>
                <span><span className="font-semibold text-text">{remainingAmount.toLocaleString()}</span> mUSDC remaining</span>
              </div>

              {fundsReleased && (
                <div className="mt-3 pt-3 border-t border-border">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-emerald-600 font-medium">
                      Funds released to seller (minus 1% platform fee)
                    </span>
                  </div>
                </div>
              )}

              {totalRepaidNum > 0 && (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-green-600 font-medium">
                    Seller repaid {totalRepaidNum.toLocaleString()} mUSDC — funders can redeem
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                <div className="flex -space-x-2">
                  {uniqueFunders.slice(0, 5).map((f) => (
                    <div key={f} className="w-6 h-6 rounded-full bg-primary/20 border-2 border-white flex items-center justify-center" title={f}>
                      <span className="text-[8px] font-bold text-primary">{f.slice(2, 4).toUpperCase()}</span>
                    </div>
                  ))}
                  {uniqueFunders.length > 5 && (
                    <div className="w-6 h-6 rounded-full bg-surface-overlay border-2 border-white flex items-center justify-center">
                      <span className="text-[8px] font-bold text-text-muted">+{uniqueFunders.length - 5}</span>
                    </div>
                  )}
                </div>
                <span className="text-xs text-text-muted">
                  {uniqueFunders.length} funder{uniqueFunders.length !== 1 ? "s" : ""}
                  {contributions.length > uniqueFunders.length && ` (${contributions.length} contributions)`}
                </span>
              </div>
            </div>
          )}

          {/* Contributions Table */}
          {contributions.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-sm mb-3">Contributions</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 text-text-muted font-medium">Funder</th>
                      <th className="text-right py-2 text-text-muted font-medium">Amount</th>
                      <th className="text-right py-2 text-text-muted font-medium">Share</th>
                      <th className="text-right py-2 text-text-muted font-medium">Redeemed</th>
                      <th className="text-right py-2 text-text-muted font-medium">Date</th>
                      {isSeller && effectiveStatus === "funded" && (
                        <th className="text-right py-2 text-text-muted font-medium">Access</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {contributions.map((c, i) => {
                      const share = totalFundedNum > 0 ? ((Number(c.amount) / totalFundedNum) * 100).toFixed(1) : "0";
                      const isMe = address && c.funder.toLowerCase() === address.toLowerCase();
                      const hasAccess = grantedAddresses.has(c.funder.toLowerCase());
                      return (
                        <tr key={i} className={`border-b border-border/50 ${isMe ? "bg-primary/5" : ""}`}>
                          <td className="py-2 font-mono">
                            {c.funder.slice(0, 6)}...{c.funder.slice(-4)}
                            {isMe && <span className="ml-1 text-[10px] text-primary font-semibold">(you)</span>}
                          </td>
                          <td className="py-2 text-right font-semibold">{Number(c.amount).toLocaleString()} mUSDC</td>
                          <td className="py-2 text-right text-text-muted">{share}%</td>
                          <td className="py-2 text-right">
                            {c.redeemed ? <span className="text-emerald-600 font-medium">Yes</span> : <span className="text-text-muted">No</span>}
                          </td>
                          <td className="py-2 text-right text-text-muted">{c.fundedAt.toLocaleDateString()}</td>
                          {isSeller && effectiveStatus === "funded" && (
                            <td className="py-2 text-right">
                              {hasAccess ? (
                                <span className="text-emerald-600 font-medium">Granted</span>
                              ) : (
                                <button onClick={() => handleGrantAccess(c.funder)} disabled={isGrantingAccess} className="text-primary hover:underline font-medium">
                                  Grant
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TEE Proof & Data Protection */}
          <div className={`card ${effectiveStatus === "defaulted" ? "border-risk-c/20" : "border-primary/20"}`}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <svg className="w-3.5 h-3.5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="font-semibold text-sm">Confidential Data Protection</h3>
            </div>

            <div className="space-y-3">
              {/* Encryption Layer */}
              <div className="bg-surface-overlay rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-xs font-semibold text-text">Client-Side Encryption</span>
                </div>
                <p className="text-[11px] text-text-muted leading-relaxed pl-4">
                  Invoice data (client name, exact amount, payment terms, documents) was encrypted in the seller&apos;s browser before leaving their device. The encrypted payload is stored via iExec DataProtector — only authorized parties with on-chain access grants can decrypt.
                </p>
              </div>

              {/* TEE Scoring Layer */}
              <div className="bg-surface-overlay rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className={`w-2 h-2 rounded-full ${listing.scoringTaskId ? "bg-emerald-500" : "bg-risk-b"}`} />
                  <span className="text-xs font-semibold text-text">
                    {listing.scoringTaskId ? "TEE-Scored (Intel SGX)" : "Mock Scored"}
                  </span>
                </div>
                <p className="text-[11px] text-text-muted leading-relaxed pl-4">
                  {listing.scoringTaskId
                    ? "Risk scoring was performed inside an Intel SGX Trusted Execution Environment. The enclave decrypted the invoice data, computed the risk tier, and returned only the anonymized result. No human or external process had access to the raw data."
                    : "This invoice was scored using a local mock algorithm (demo mode). In production, scoring runs inside a TEE for verifiable confidential computation."}
                </p>
                {listing.scoringTaskId && (
                  <div className="mt-2 pl-4 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-text-muted">Task:</span>
                      <a
                        href={`https://explorer.iex.ec/arbitrum-sepolia-testnet/task/${listing.scoringTaskId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-mono text-primary hover:underline truncate max-w-[200px]"
                      >
                        {listing.scoringTaskId.slice(0, 10)}...{listing.scoringTaskId.slice(-8)}
                      </a>
                    </div>
                    {listing.scoringDealId && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-text-muted">Deal:</span>
                        <a
                          href={`https://explorer.iex.ec/arbitrum-sepolia-testnet/deal/${listing.scoringDealId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-mono text-primary hover:underline truncate max-w-[200px]"
                        >
                          {listing.scoringDealId.slice(0, 10)}...{listing.scoringDealId.slice(-8)}
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Access Control Layer */}
              <div className="bg-surface-overlay rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-xs font-semibold text-text">On-Chain Access Control</span>
                </div>
                <p className="text-[11px] text-text-muted leading-relaxed pl-4">
                  Data access is governed by on-chain smart contract orders. After funding, the seller can grant individual funders access to the encrypted data (&quot;privacy flip&quot;). Each grant is an on-chain transaction — auditable, revocable, and cryptographically enforced.
                </p>
              </div>

              {/* What's visible vs hidden */}
              <div className="border border-border rounded-xl p-3">
                <p className="text-xs font-semibold text-text mb-2">What funders see vs. what&apos;s hidden</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[10px] font-semibold text-emerald-600 mb-1">VISIBLE (Public)</p>
                    <ul className="text-[11px] text-text-muted space-y-0.5">
                      <li>Risk Tier (A/B/C)</li>
                      <li>Amount Bracket</li>
                      <li>Maturity Bucket</li>
                      <li>Discount Rate</li>
                      <li>Seller Reputation</li>
                      <li>TEE Task Hash</li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-risk-c mb-1">HIDDEN (Encrypted)</p>
                    <ul className="text-[11px] text-text-muted space-y-0.5">
                      <li>Client Name</li>
                      <li>Exact Amount</li>
                      <li>Due Date</li>
                      <li>Description</li>
                      <li>Attached Documents</li>
                      <li>Payment Terms</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* On-Chain References */}
          <div className="card">
            <h3 className="font-semibold mb-3 text-sm">On-Chain References</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-text-muted">Protected Data</span>
                {listing.protectedDataAddress ? (
                  <a
                    href={`https://explorer.iex.ec/arbitrum-sepolia-testnet/dataset/${listing.protectedDataAddress}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-primary hover:underline truncate max-w-[240px]"
                  >
                    {listing.protectedDataAddress.slice(0, 10)}...{listing.protectedDataAddress.slice(-8)}
                  </a>
                ) : (
                  <span className="text-xs font-mono text-text-muted">N/A</span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-text-muted">Seller</span>
                <div className="flex items-center gap-2">
                  {sellerBusinessName && (
                    <span className="text-xs font-medium text-text">{sellerBusinessName}</span>
                  )}
                  <span className="text-xs font-mono text-text-muted truncate max-w-[180px]">{listing.seller}</span>
                </div>
              </div>
              {listing.listingId !== undefined && (
                <div className="flex justify-between items-center">
                  <span className="text-xs text-text-muted">On-Chain Listing ID</span>
                  <span className="text-xs font-mono text-text">#{listing.listingId}</span>
                </div>
              )}
              {listing.scoringTaskId && (
                <div className="flex justify-between items-center">
                  <span className="text-xs text-text-muted">TEE Task</span>
                  <a
                    href={`https://explorer.iex.ec/arbitrum-sepolia-testnet/task/${listing.scoringTaskId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-primary hover:underline truncate max-w-[240px]"
                  >
                    {listing.scoringTaskId.slice(0, 10)}...{listing.scoringTaskId.slice(-8)}
                  </a>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-xs text-text-muted">Listed</span>
                <span className="text-xs text-text">{new Date(listing.listedAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Seller Profile */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Seller Profile</h3>
              {sellerBusinessName && (
                <span className="text-sm font-medium text-text bg-surface-overlay px-2.5 py-1 rounded-lg">
                  {sellerBusinessName}
                </span>
              )}
            </div>
            {sellerProfile ? (() => {
              const profile = sellerProfile as { deposit: bigint; verified: boolean; totalListed: number; totalFunded: number; totalSettled: number; totalDefaulted: number };
              const deposit = formatUnits(profile.deposit, MUSD_DECIMALS);
              const listed = Number(profile.totalListed);
              const funded = Number(profile.totalFunded);
              const settled = Number(profile.totalSettled);
              const defaulted = Number(profile.totalDefaulted);
              const rate = funded > 0 ? settled / funded : 0;
              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="bg-surface-overlay rounded-xl p-3">
                    <p className="text-xs text-text-muted mb-1">Deposit</p>
                    <p className="text-sm font-bold">{Number(deposit).toLocaleString()} mUSDC</p>
                  </div>
                  <div className="bg-surface-overlay rounded-xl p-3">
                    <p className="text-xs text-text-muted mb-1">Verified</p>
                    <p className={`text-sm font-bold ${profile.verified ? "text-emerald-600" : "text-text-muted"}`}>{profile.verified ? "Yes" : "No"}</p>
                  </div>
                  <div className="bg-surface-overlay rounded-xl p-3"><p className="text-xs text-text-muted mb-1">Listed</p><p className="text-sm font-bold">{listed}</p></div>
                  <div className="bg-surface-overlay rounded-xl p-3"><p className="text-xs text-text-muted mb-1">Funded</p><p className="text-sm font-bold">{funded}</p></div>
                  <div className="bg-surface-overlay rounded-xl p-3"><p className="text-xs text-text-muted mb-1">Settled</p><p className="text-sm font-bold text-emerald-600">{settled}</p></div>
                  <div className="bg-surface-overlay rounded-xl p-3"><p className="text-xs text-text-muted mb-1">Defaulted</p><p className="text-sm font-bold text-risk-c">{defaulted}</p></div>
                  {funded > 0 && (
                    <div className="col-span-2 sm:col-span-3 bg-surface-overlay rounded-xl p-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-text-muted">Settlement Rate</span>
                        <span className={`text-sm font-bold ${rate >= 0.8 ? "text-emerald-600" : rate >= 0.5 ? "text-risk-b" : "text-risk-c"}`}>{Math.round(rate * 100)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-white rounded-full mt-2">
                        <div className={`h-full rounded-full ${rate >= 0.8 ? "bg-emerald-500" : rate >= 0.5 ? "bg-risk-b" : "bg-risk-c"}`} style={{ width: `${Math.round(rate * 100)}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })() : (
              <p className="text-xs text-text-muted">{listing.listingId !== undefined ? "Loading profile..." : "No on-chain profile (not listed on-chain)"}</p>
            )}
          </div>
        </div>

        {/* Right Column: Actions */}
        <div className="space-y-6">
          {isConnected && (
            <div className="card">
              <h2 className="font-semibold mb-2">Your mUSDC Balance</h2>
              <p className="text-2xl font-bold text-accent mb-3">{Number(balanceFormatted).toLocaleString()} mUSDC</p>
              <button onClick={handleMint} disabled={isMinting} className="ghost w-full text-sm">
                {isMinting ? "Minting..." : "Mint 10,000 mUSDC (Free)"}
              </button>
            </div>
          )}

          <div className="card">
            <h2 className="font-semibold mb-4">Fund This Invoice</h2>
            {!isConnected ? (
              <div>
                <p className="text-sm text-text-muted mb-4">Connect your wallet to fund this invoice and earn yield at maturity.</p>
                <button onClick={() => open({ view: "Connect" })} className="primary w-full">Connect Wallet</button>
              </div>
            ) : effectiveStatus === "open" && !isSeller ? (
              <div>
                <p className="text-sm text-text-muted mb-4">
                  Contribute any amount up to <span className="font-semibold text-primary">{remainingAmount.toLocaleString()} mUSDC</span> remaining. Funds are held in smart contract escrow until fully funded.
                </p>
                <div className="mb-3">
                  <label className="block text-xs text-text-muted mb-1">Fund Amount (mUSDC)</label>
                  <input type="number" placeholder={remainingAmount > 0 ? String(Math.min(1000, remainingAmount)) : "0"} min="1" max={remainingAmount} step="100" value={fundAmount} onChange={(e) => setFundAmount(e.target.value)} />
                </div>
                <div className="flex gap-2 mb-4">
                  {[25, 50, 75, 100].map((pct) => {
                    const val = Math.floor((remainingAmount * pct) / 100);
                    if (val <= 0) return null;
                    return (
                      <button key={pct} onClick={() => setFundAmount(String(val))} className="flex-1 text-xs py-1.5 rounded-lg border border-border hover:border-primary hover:text-primary transition-colors">
                        {pct}%
                      </button>
                    );
                  })}
                </div>
                {expectedReturn && Number(fundAmount) > 0 && (
                  <div className="bg-emerald-50 rounded-xl p-3 mb-4">
                    <p className="text-xs text-emerald-800 mb-1">Expected Return at Maturity</p>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-emerald-700">You invest {Number(fundAmount).toLocaleString()} mUSDC</span>
                      <span className="text-sm font-bold text-emerald-700">+{(Number(expectedReturn) - Number(fundAmount)).toFixed(2)} mUSDC</span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-xs text-emerald-700">Redeem after settlement</span>
                      <span className="text-sm font-bold text-emerald-800">{Number(expectedReturn).toLocaleString()} mUSDC</span>
                    </div>
                  </div>
                )}
                <button onClick={handleFund} disabled={isFunding || !hasContract || listing.listingId == null || !fundAmount || Number(fundAmount) <= 0} className="primary w-full">
                  {isFunding ? "Funding..." : `Fund ${fundAmount || "0"} mUSDC`}
                </button>
                {!hasContract && <p className="text-xs text-risk-b mt-2 text-center">Marketplace contract not deployed yet.</p>}
                {hasContract && listing.listingId === undefined && <p className="text-xs text-risk-b mt-2 text-center">This listing does not have an on-chain ID.</p>}
                <p className="text-xs text-text-muted mt-2 text-center">Funds held in escrow until fully funded, then released to seller</p>
              </div>
            ) : effectiveStatus === "open" && isSeller ? (
              <p className="text-sm text-text-muted">You are the seller. You cannot fund your own listing.</p>
            ) : effectiveStatus === "funded" && isAFunder ? (
              <div>
                <div className="bg-emerald-50 rounded-xl p-3 mb-3">
                  <p className="text-xs text-emerald-800 mb-1">Your Contribution</p>
                  <p className="text-lg font-bold text-emerald-700">{myContribution.toLocaleString()} mUSDC</p>
                  <p className="text-xs text-emerald-700">{totalFundedNum > 0 ? `${((myContribution / totalFundedNum) * 100).toFixed(1)}% share` : ""}</p>
                </div>
                <p className="text-xs text-text-muted">Waiting for the seller to settle at maturity. You&apos;ll redeem your pro-rata share of the invoice amount.</p>
              </div>
            ) : (
              <p className="text-sm text-text-muted">This invoice has been {effectiveStatus}.</p>
            )}
          </div>

          {/* Redeem Panel */}
          {isAFunder && effectiveStatus === "settled" && hasContract && listing.listingId !== undefined && (
            <div className="card border-emerald-200">
              <h2 className="font-semibold mb-3 text-emerald-700">Redeem Funds</h2>
              {myRedeemed ? (
                <div className="bg-emerald-50 rounded-xl p-3">
                  <p className="text-xs text-emerald-800 mb-1">Already Redeemed</p>
                  <p className="text-sm font-bold text-emerald-700">You have claimed your returns.</p>
                </div>
              ) : (
                <div>
                  <div className="bg-emerald-50 rounded-xl p-3 mb-3">
                    <p className="text-xs text-emerald-800 mb-1">Your Expected Return</p>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-emerald-700">Invested</span>
                      <span className="text-sm font-medium text-emerald-700">{myContribution.toLocaleString()} mUSDC</span>
                    </div>
                    {totalRepaidNum > 0 && totalFundedNum > 0 && (
                      <>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs text-emerald-700">Return</span>
                          <span className="text-sm font-bold text-emerald-800">{(totalRepaidNum * (myContribution / totalFundedNum)).toLocaleString(undefined, { maximumFractionDigits: 2 })} mUSDC</span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs text-emerald-700">Yield</span>
                          <span className="text-sm font-bold text-emerald-800">+{((totalRepaidNum * (myContribution / totalFundedNum)) - myContribution).toLocaleString(undefined, { maximumFractionDigits: 2 })} mUSDC ({discount}%)</span>
                        </div>
                      </>
                    )}
                  </div>
                  <button onClick={handleRedeem} disabled={isRedeeming} className="primary w-full">
                    {isRedeeming ? "Redeeming..." : "Redeem Funds"}
                  </button>
                </div>
              )}
            </div>
          )}

          {isSeller && effectiveStatus === "funded" && contributions.length > 0 && (
            <div className="card border-primary/20">
              <h2 className="font-semibold mb-3 text-sm">Data Access for Funders</h2>
              <p className="text-xs text-text-muted mb-3">Grant encrypted data access to funders via DataProtector so they can verify the invoice details.</p>
              {(() => {
                const ungrantedCount = uniqueFunders.filter((f) => !grantedAddresses.has(f.toLowerCase())).length;
                const allGranted = ungrantedCount === 0;
                return (
                  <>
                    <div className="flex items-center gap-2 mb-3">
                      <div className={`w-3 h-3 rounded-full ${allGranted ? "bg-emerald-500" : "bg-risk-b animate-pulse"}`} />
                      <span className={`text-sm font-medium ${allGranted ? "text-emerald-600" : "text-risk-b"}`}>
                        {allGranted ? "All funders have access" : `${ungrantedCount} funder${ungrantedCount > 1 ? "s" : ""} pending`}
                      </span>
                    </div>
                    {!allGranted && (
                      <button onClick={handleGrantAllFunders} disabled={isGrantingAccess || !dataProtectorCore} className="primary w-full text-sm">
                        {isGrantingAccess ? "Granting..." : `Grant Access to All (${ungrantedCount})`}
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {isAFunder && effectiveStatus === "funded" && !isSeller && (
            <div className="card border-primary/20">
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-3 h-3 rounded-full ${grantedAddresses.has(address!.toLowerCase()) ? "bg-emerald-500" : "bg-risk-b animate-pulse"}`} />
                <span className={`text-sm font-medium ${grantedAddresses.has(address!.toLowerCase()) ? "text-emerald-600" : "text-risk-b"}`}>
                  {grantedAddresses.has(address!.toLowerCase()) ? "Data Access Granted" : "Awaiting Data Access"}
                </span>
              </div>
              <p className="text-xs text-text-muted">
                {grantedAddresses.has(address!.toLowerCase())
                  ? "The seller has granted you access to the encrypted invoice data."
                  : "The seller needs to grant you access to the encrypted invoice data via DataProtector."}
              </p>
            </div>
          )}

          {isSeller && effectiveStatus === "funded" && hasContract && listing.listingId !== undefined && (
            <div className="card">
              <h2 className="font-semibold mb-4">Settle & Repay</h2>
              <p className="text-sm text-text-muted mb-4">Repay the invoice amount ({faceValueNum.toLocaleString()} mUSDC) to settle this invoice. Funders will claim their pro-rata share.</p>
              <button onClick={handleSettle} disabled={isSettling} className="primary w-full">
                {isSettling ? "Settling..." : `Repay ${faceValueNum.toLocaleString()} mUSDC & Settle`}
              </button>
              <p className="text-xs text-text-muted mt-2 text-center">Invoice amount goes to escrow. {uniqueFunders.length} funder{uniqueFunders.length !== 1 ? "s" : ""} will redeem individually.</p>
            </div>
          )}

          {isAFunder && effectiveStatus === "funded" && hasContract && listing.listingId !== undefined && (
            <div className="card border-risk-c/20">
              <h2 className="font-semibold mb-4 text-risk-c">Report Default</h2>
              <p className="text-sm text-text-muted mb-4">If the seller has failed to repay, you can claim their registration deposit. It will be slashed and distributed pro-rata to all funders.</p>
              <button onClick={handleClaimDefault} disabled={isClaiming} className="w-full px-4 py-2 rounded-lg bg-risk-c/10 text-risk-c border border-risk-c/20 hover:bg-risk-c/20 transition-colors text-sm font-medium">
                {isClaiming ? "Claiming..." : "Claim Default & Slash Deposit"}
              </button>
            </div>
          )}

          {isSeller && effectiveStatus === "open" && hasContract && listing.listingId !== undefined && (
            <div className="card">
              <button onClick={handleCancel} disabled={isCancelling} className="ghost w-full">
                {isCancelling ? "Cancelling..." : "Cancel Listing"}
              </button>
              {totalFundedNum > 0 && (
                <p className="text-xs text-risk-b mt-2 text-center">Escrowed contributions ({totalFundedNum.toLocaleString()} mUSDC) will be refunded to funders.</p>
              )}
            </div>
          )}

          <div className="card">
            <h3 className="font-semibold mb-3 text-sm">Risk Breakdown</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text-muted">Amount Risk</span>
                  <span className="text-text">{listing.amountBracket === "1k-10k" || listing.amountBracket === "10k-50k" ? "Low" : listing.amountBracket === "50k-100k" ? "Medium" : "High"}</span>
                </div>
                <div className="w-full h-1.5 bg-surface-overlay rounded-full">
                  <div className="h-full rounded-full bg-primary" style={{ width: listing.amountBracket === "1k-10k" ? "20%" : listing.amountBracket === "10k-50k" ? "40%" : listing.amountBracket === "50k-100k" ? "60%" : listing.amountBracket === "100k-500k" ? "80%" : "100%" }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text-muted">Maturity Risk</span>
                  <span className="text-text">{listing.maturityBucket === "30d" ? "Low" : listing.maturityBucket === "60d" ? "Medium" : "High"}</span>
                </div>
                <div className="w-full h-1.5 bg-surface-overlay rounded-full">
                  <div className="h-full rounded-full bg-accent" style={{ width: listing.maturityBucket === "30d" ? "25%" : listing.maturityBucket === "60d" ? "50%" : listing.maturityBucket === "90d" ? "75%" : "100%" }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
