"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useAccount, useChainId, useWriteContract, useReadContract } from "wagmi";
import { waitForTransactionReceipt } from "@wagmi/core";
import { decodeEventLog, parseUnits, formatUnits } from "viem";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAppKit } from "@reown/appkit/react";
import { explorerSlugs } from "@/config/wagmiNetworks";
import { wagmiAdapter } from "@/config/wagmiConfig";
import {
  MARKETPLACE_ABI,
  MARKETPLACE_ADDRESS,
  MOCKUSD_ABI,
  MOCKUSD_ADDRESS,
} from "@/config/marketplaceAbi";
import { useChainSwitch } from "@/hooks/useChainSwitch";
import {
  RISK_TIER_TO_UINT8,
  AMOUNT_BRACKET_TO_UINT8,
  MATURITY_BUCKET_TO_DAYS,
} from "@/lib/contractMappings";

import { useDataProtector } from "@/hooks/useDataProtector";
import InvoiceForm from "@/components/InvoiceForm";
import InvoiceList from "@/components/InvoiceList";
import StepProgress from "@/components/StepProgress";
import PlaidMockModal from "@/components/PlaidMockModal";
import StripeMockModal from "@/components/StripeMockModal";
import type { Invoice, InvoiceFormData, RiskTier, AmountBracket, MaturityBucket } from "@/types/invoice";
import JSZip from "jszip";

const STEPS = [
  { label: "Protect", description: "Encrypt invoice data" },
  { label: "Score", description: "TEE risk assessment" },
  { label: "List", description: "Publish to marketplace" },
];

// Scoring iApp address (placeholder until deployed)
const SCORING_IAPP_ADDRESS =
  process.env.NEXT_PUBLIC_SCORING_IAPP_ADDRESS ||
  "0x0000000000000000000000000000000000000000";

const MUSD_DECIMALS = 6;
const MIN_DISCOUNT_BPS = 400; // 4%
const MAX_DISCOUNT_BPS = 5000; // 50%

function getAmountBracket(amount: number) {
  if (amount < 10000) return "1k-10k" as const;
  if (amount < 50000) return "10k-50k" as const;
  if (amount < 100000) return "50k-100k" as const;
  if (amount < 500000) return "100k-500k" as const;
  return "500k+" as const;
}

function getMaturityBucket(dueDate: string) {
  const days = Math.ceil(
    (new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  if (days <= 30) return "30d" as const;
  if (days <= 60) return "60d" as const;
  if (days <= 90) return "90d" as const;
  return "120d" as const;
}

// Mock scoring for demo when iApp is not deployed
function mockScore(amount: number, daysToMaturity: number): RiskTier {
  if (amount < 50000 && daysToMaturity <= 60) return "A";
  if (amount < 200000 && daysToMaturity <= 90) return "B";
  return "C";
}

interface StripeConnection {
  stripeAccountId: string;
  businessName: string;
  accountAge: number;
  totalVolume: string;
  invoiceCount: number;
}

export default function DashboardPage() {
  const { isConnected, address } = useAccount();
  const { open } = useAppKit();
  const { dataProtectorCore, iexec } = useDataProtector();
  const chainId = useChainId();
  const { writeContractAsync } = useWriteContract();
  const { ensureArbitrumSepolia } = useChainSwitch();

  const getExplorerUrl = (address: string) => {
    const slug = explorerSlugs[chainId];
    return slug ? `https://explorer.iex.ec/${slug}/dataset/${address}` : null;
  };

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [depositAmount, setDepositAmount] = useState("500");
  const [showPlaidModal, setShowPlaidModal] = useState(false);
  const [showStripeModal, setShowStripeModal] = useState(false);
  const [stripeConnection, setStripeConnection] = useState<StripeConnection | null>(null);
  const [showListingForm, setShowListingForm] = useState(false);
  const [discountBpsInput, setDiscountBpsInput] = useState("400"); // 4% default

  // Refs for polling effect — avoids stale closures
  const invoicesRef = useRef(invoices);
  invoicesRef.current = invoices;
  const activeInvoiceIdRef = useRef(activeInvoiceId);
  activeInvoiceIdRef.current = activeInvoiceId;

  const activeInvoice = activeInvoiceId
    ? invoices.find((inv) => inv.id === activeInvoiceId) ?? null
    : null;

  // Read seller profile from contract
  const { data: sellerProfile, refetch: refetchProfile } = useReadContract({
    address: MARKETPLACE_ADDRESS,
    abi: MARKETPLACE_ABI,
    functionName: "getSellerProfile",
    args: address ? [address] : undefined,
    query: { enabled: !!address && MARKETPLACE_ADDRESS !== "0x0000000000000000000000000000000000000000" },
  });

  // Read mUSDC balance
  const { data: musdBalance, refetch: refetchBalance } = useReadContract({
    address: MOCKUSD_ADDRESS,
    abi: MOCKUSD_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  const isRegistered = sellerProfile
    ? (sellerProfile as { deposit: bigint }).deposit > BigInt(0)
    : false;

  const sellerDeposit = sellerProfile
    ? formatUnits((sellerProfile as { deposit: bigint }).deposit, MUSD_DECIMALS)
    : "0";

  const sellerVerified = sellerProfile
    ? (sellerProfile as { verified: boolean }).verified
    : false;

  const balanceFormatted = musdBalance
    ? formatUnits(musdBalance as bigint, MUSD_DECIMALS)
    : "0";

  // Load persisted invoices from DB
  useEffect(() => {
    if (!address) return;
    api
      .getInvoices(address)
      .then((data) => {
        const docs = data as Array<Record<string, unknown>>;
        setInvoices(
          docs.map((d) => {
            const scoring = d.scoring as Record<string, unknown> | undefined;
            return {
              id: d.invoiceId as string,
              name: d.name as string,
              status: d.status as Invoice["status"],
              protectedDataAddress: d.protectedDataAddress as string | undefined,
              riskTier: d.riskTier as Invoice["riskTier"],
              amountBracket: d.amountBracket as Invoice["amountBracket"],
              maturityBucket: d.maturityBucket as Invoice["maturityBucket"],
              discountBps: d.discountBps as number | undefined,
              askAmount: d.askAmount as string | undefined,
              createdAt: d.createdAt as number,
              owner: d.owner as string | undefined,
              txHash: d.txHash as string | undefined,
              schema: d.schema as Record<string, string> | undefined,
              multiaddr: d.multiaddr as string | undefined,
              verifiedAmount: d.verifiedAmount as string | undefined,
              stripeVerified: d.stripeVerified as boolean | undefined,
              stripeInvoiceId: d.stripeInvoiceId as string | undefined,
              scoringTaskId: scoring?.taskId as string | undefined,
              scoringDealId: scoring?.dealId as string | undefined,
              listingId: d.listingId as number | undefined,
            };
          })
        );
      })
      .catch(console.error);
  }, [address]);

  // Load Stripe connection status
  useEffect(() => {
    if (!address) return;
    fetch(`/api/stripe/connect?wallet=${address}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.connected) setStripeConnection(data.connection);
      })
      .catch(console.error);
  }, [address]);

  const updateInvoice = useCallback(
    (id: string, updates: Partial<Invoice>) => {
      setInvoices((prev) =>
        prev.map((inv) => (inv.id === id ? { ...inv, ...updates } : inv))
      );
    },
    []
  );

  // Poll for pending scoring tasks every 15s
  // Uses refs to always read latest invoices/activeInvoiceId (avoids stale closure)
  useEffect(() => {
    if (!iexec) return;

    const checkPending = async () => {
      const currentInvoices = invoicesRef.current;
      const pendingScoring = currentInvoices.filter(
        (inv) => inv.status === "scoring" && inv.scoringTaskId
      );
      if (pendingScoring.length === 0) return;

      for (const invoice of pendingScoring) {
        try {
          const task = await iexec.task.show(invoice.scoringTaskId!);
          const status = Number(task.status);
          // status 3 = COMPLETED, 4 = FAILED
          if (status === 3) {
            const result = await iexec.task.fetchResults(invoice.scoringTaskId!);
            const blob = await result.blob();
            const arrayBuffer = await blob.arrayBuffer();
            let riskTier: RiskTier = "C";
            try {
              const zip = await JSZip.loadAsync(arrayBuffer);
              const resultFile = zip.file("result.json") || zip.file(/result\.json$/i)[0];
              if (resultFile) {
                const text = await resultFile.async("string");
                const parsed = JSON.parse(text) as { risk_tier: string };
                riskTier = parsed.risk_tier as RiskTier;
              }
            } catch {
              console.warn("Could not parse task result, defaulting to tier C");
            }
            updateInvoice(invoice.id, { status: "scored", riskTier });
            await api.updateInvoice(invoice.id, {
              status: "scored",
              riskTier,
              scoring: { riskTier, scoredAt: Date.now(), taskId: invoice.scoringTaskId },
            });
            if (activeInvoiceIdRef.current === invoice.id) setCurrentStep(2);
            toast.success(`${invoice.name} scored: Tier ${riskTier}`);
          } else if (status === 4) {
            updateInvoice(invoice.id, { status: "protected" });
            await api.updateInvoice(invoice.id, { status: "protected" });
            if (activeInvoiceIdRef.current === invoice.id) setCurrentStep(1);
            toast.error(`Scoring failed for ${invoice.name}. Try again.`);
          } else {
            toast.loading(`${invoice.name} is still being scored in TEE...`, { id: `scoring-${invoice.id}`, duration: 14000 });
          }
        } catch (err: unknown) {
          // Task from a different chain (e.g. old Bellecour tasks) — reset to protected
          const message = err instanceof Error ? err.message : String(err);
          if (message.includes("No task found")) {
            console.warn(`Task ${invoice.scoringTaskId} not found on current chain, resetting.`);
            updateInvoice(invoice.id, { status: "protected", scoringTaskId: undefined });
            await api.updateInvoice(invoice.id, { status: "protected" });
          } else {
            console.error("Error polling task:", err);
          }
        }
      }
    };

    checkPending();
    const interval = setInterval(checkPending, 15000);
    return () => clearInterval(interval);
  }, [iexec, updateInvoice]);

  // Seller Registration
  const handleRegister = async () => {
    if (!address) return;
    setIsRegistering(true);
    const tid = "register";

    try {
      toast.loading("Switching to Arbitrum Sepolia...", { id: tid });
      await ensureArbitrumSepolia();
      const amount = parseUnits(depositAmount, MUSD_DECIMALS);

      // Mint mUSDC if balance is insufficient
      const balance = musdBalance as bigint | undefined;
      if (!balance || balance < amount) {
        toast.loading("Minting mUSDC for deposit...", { id: tid });
        const mintHash = await writeContractAsync({
          address: MOCKUSD_ADDRESS,
          abi: MOCKUSD_ABI,
          functionName: "mint",
          args: [address, amount],
          chainId: 421614,
        });
        await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash: mintHash });
      }

      // Approve
      toast.loading("Approving mUSDC for marketplace...", { id: tid });
      const approveHash = await writeContractAsync({
        address: MOCKUSD_ADDRESS,
        abi: MOCKUSD_ABI,
        functionName: "approve",
        args: [MARKETPLACE_ADDRESS, amount],
        chainId: 421614,
      });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash: approveHash });

      // Register
      toast.loading("Confirm registration in your wallet...", { id: tid });
      const hash = await writeContractAsync({
        address: MARKETPLACE_ADDRESS,
        abi: MARKETPLACE_ABI,
        functionName: "registerSeller",
        args: [amount],
        chainId: 421614,
      });

      toast.loading("Waiting for confirmation...", { id: tid });
      await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash });
      await refetchProfile();
      await refetchBalance();
      toast.success(`Registered as seller with ${depositAmount} mUSDC deposit!`, { id: tid });
    } catch (error: unknown) {
      const err = error as { message?: string; cause?: { message?: string }; originalError?: { message?: string; shortMessage?: string } };
      const detail =
        err?.cause?.message ||
        err?.originalError?.shortMessage ||
        err?.originalError?.message ||
        err?.message ||
        "Unknown error";
      toast.error(`Registration failed: ${detail}`, { id: tid });
    } finally {
      setIsRegistering(false);
    }
  };

  // Step 1: Protect invoice data via DataProtector
  const handleProtect = async (formData: InvoiceFormData) => {
    if (!dataProtectorCore) {
      toast.error("DataProtector not initialized. Check wallet connection.");
      return;
    }

    setIsSubmitting(true);
    setCurrentStep(0);
    const tid = "protect";
    toast.loading("Encrypting invoice data...", { id: tid });

    const invoiceId = crypto.randomUUID();
    const invoice: Invoice = {
      id: invoiceId,
      name: `Invoice - ${formData.clientName}`,
      status: "protecting",
      createdAt: Date.now(),
    };

    setInvoices((prev) => [invoice, ...prev]);

    try {
      // Build data object with optional document
      const dataToProtect: Record<string, string | number | boolean> = {
        clientName: formData.clientName,
        amount: formData.amount,
        currency: formData.currency,
        dueDate: formData.dueDate,
        description: formData.description,
      };

      // Include document if uploaded
      if (formData.documentBase64) {
        dataToProtect.documentBase64 = formData.documentBase64;
        dataToProtect.documentName = formData.documentName || "invoice";
        dataToProtect.documentType = formData.documentType || "application/pdf";
      }

      const protectedData = await dataProtectorCore.protectData({
        name: `Rocq Invoice - ${invoiceId.slice(0, 8)}`,
        data: dataToProtect,
      });

      const amount = parseFloat(formData.amount);

      // Auto-verify via Stripe if connected
      let stripeVerified = false;
      let stripeInvoiceId: string | undefined;
      if (stripeConnection) {
        try {
          const verifyRes = await fetch("/api/stripe/verify-invoice", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              walletAddress: address,
              invoiceId,
              amount: formData.amount,
              customerName: formData.clientName,
            }),
          });
          const verifyData = await verifyRes.json();
          if (verifyData.verified) {
            stripeVerified = true;
            stripeInvoiceId = verifyData.stripeInvoiceId;
          }
        } catch {
          console.warn("Stripe verification failed, continuing without");
        }
      }

      updateInvoice(invoiceId, {
        status: "protected",
        protectedDataAddress: protectedData.address,
        amountBracket: getAmountBracket(amount),
        maturityBucket: getMaturityBucket(formData.dueDate),
        verifiedAmount: formData.amount,
        stripeVerified,
        stripeInvoiceId,
        owner: protectedData.owner,
        txHash: protectedData.transactionHash,
        schema: protectedData.schema as Record<string, string>,
        multiaddr: (protectedData as Record<string, unknown>).multiaddr as string | undefined,
      });

      // Persist to DB — never store clientName in plain text
      await api.createInvoice({
        invoiceId,
        name: `Invoice #${invoiceId.slice(0, 8)}`,
        owner: protectedData.owner,
        protectedDataAddress: protectedData.address,
        txHash: protectedData.transactionHash,
        schema: protectedData.schema,
        multiaddr: (protectedData as Record<string, unknown>).multiaddr,
        amountBracket: getAmountBracket(amount),
        maturityBucket: getMaturityBucket(formData.dueDate),
        verifiedAmount: formData.amount,
        stripeVerified,
        stripeInvoiceId,
        status: "protected",
        hasDocument: !!formData.documentBase64,
        documentName: formData.documentName,
      });

      setCurrentStep(1);
      setActiveInvoiceId(invoiceId);
      const verifyMsg = stripeVerified ? " (Stripe Verified)" : "";
      toast.success(`Invoice protected!${verifyMsg} Address: ${protectedData.address.slice(0, 12)}...`, { id: tid });
    } catch (error: unknown) {
      console.error("Error protecting data:", error);
      updateInvoice(invoiceId, { status: "draft" });
      const err = error as { message?: string; cause?: { message?: string }; originalError?: { message?: string; shortMessage?: string } };
      const detail =
        err?.cause?.message ||
        err?.originalError?.shortMessage ||
        err?.originalError?.message ||
        err?.message ||
        "Unknown error";
      toast.error(`Protect failed: ${detail}`, { id: tid });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: Score via TEE iApp
  const handleScore = async (invoice: Invoice) => {
    if (!dataProtectorCore || !invoice.protectedDataAddress) return;

    setIsBusy(true);
    setCurrentStep(1);
    setActiveInvoiceId(invoice.id);
    updateInvoice(invoice.id, { status: "scoring" });
    const tid = `score-${invoice.id}`;
    toast.loading("Submitting to TEE for risk scoring...", { id: tid });

    try {
      if (SCORING_IAPP_ADDRESS === "0x0000000000000000000000000000000000000000") {
        // Demo mode: mock scoring since iApp isn't deployed
        toast.loading("Demo mode: simulating TEE scoring...", { id: tid });
        await new Promise((resolve) => setTimeout(resolve, 2000));

        const daysToMaturity = invoice.maturityBucket
          ? parseInt(invoice.maturityBucket)
          : 90;
        const amount =
          invoice.amountBracket === "1k-10k"
            ? 5000
            : invoice.amountBracket === "10k-50k"
            ? 30000
            : invoice.amountBracket === "50k-100k"
            ? 75000
            : invoice.amountBracket === "100k-500k"
            ? 250000
            : 750000;

        const riskTier = mockScore(amount, daysToMaturity);
        updateInvoice(invoice.id, { status: "scored", riskTier });
        await api.updateInvoice(invoice.id, {
          status: "scored",
          riskTier,
          scoring: { riskTier, scoredAt: Date.now() },
        });
        setCurrentStep(2);
        toast.success(`Scored: Tier ${riskTier}`, { id: tid });
      } else {
        // Real mode: grant access (skip if already granted) and process via TEE
        toast.loading("Granting access to scoring iApp...", { id: tid });
        try {
          await dataProtectorCore.grantAccess({
            protectedData: invoice.protectedDataAddress,
            authorizedApp: SCORING_IAPP_ADDRESS,
            authorizedUser: "0x0000000000000000000000000000000000000000",
            pricePerAccess: 0,
            numberOfAccess: 1,
          });
        } catch (grantErr) {
          // Grant may already exist on-chain — continue to processing
          console.warn("Grant access skipped (may already exist):", grantErr);
        }

        // Auto-deposit RLC if account stake is insufficient
        if (iexec && address) {
          const TASK_COST = BigInt(100000000); // 0.1 RLC in nRLC
          const balance = await iexec.account.checkBalance(address);
          const stake = BigInt(balance.stake.toString());
          const locked = BigInt(balance.locked.toString());
          const available = stake > locked ? stake - locked : BigInt(0);
          if (available < TASK_COST) {
            const needed = TASK_COST - available;
            // Check wallet RLC balance before attempting deposit
            const walletBalance = await iexec.wallet.checkBalances(address);
            const walletRlc = BigInt(walletBalance.nRLC.toString());
            if (walletRlc < needed) {
              throw new Error(
                `Insufficient RLC in wallet. Need ${Number(needed) / 1e9} RLC but wallet has ${Number(walletRlc) / 1e9} RLC. ` +
                `Get RLC from a faucet or bridge to this chain.`
              );
            }
            toast.loading(`Depositing ${Number(needed) / 1e9} RLC into iExec account...`, { id: tid });
            await iexec.account.deposit(needed.toString());
          }
        }

        toast.loading("Submitting task to TEE...", { id: tid });
        const processResult = await dataProtectorCore.processProtectedData({
          protectedData: invoice.protectedDataAddress,
          app: SCORING_IAPP_ADDRESS,
          workerpoolMaxPrice: 100000000,
          waitForResult: false as const,
          onStatusUpdate: ({ title }) => {
            const labels: Record<string, string> = {
              FETCH_ORDERS: "Fetching orders...",
              FETCH_WORKERPOOL_ORDERBOOK: "Finding TEE worker...",
              REQUEST_TO_PROCESS_PROTECTED_DATA: "Creating deal on-chain...",
            };
            toast.loading(labels[title] || title, { id: tid });
          },
        });

        // Save taskId/dealId to DB so we can poll later
        const { taskId, dealId } = processResult;
        updateInvoice(invoice.id, { scoringTaskId: taskId, scoringDealId: dealId });
        await api.updateInvoice(invoice.id, {
          status: "scoring",
          scoring: { taskId, dealId, scoredAt: Date.now() },
        });
        toast.success(
          `Task submitted! ID: ${taskId.slice(0, 10)}... — scoring will complete shortly.`,
          { id: tid }
        );
      }
    } catch (error: unknown) {
      console.error("Error scoring invoice:", error);
      updateInvoice(invoice.id, { status: "protected" });
      const err = error as { message?: string; cause?: { message?: string }; originalError?: { message?: string; shortMessage?: string } };
      const detail =
        err?.cause?.message ||
        err?.originalError?.shortMessage ||
        err?.originalError?.message ||
        err?.message ||
        "Unknown error";
      toast.error(`Scoring failed: ${detail}`, { id: tid });
    } finally {
      setIsBusy(false);
    }
  };

  // Step 3: List on marketplace — with faceValue + discountBps (V2 escrow contract)
  const handleList = async (invoice: Invoice, discountBps: number) => {
    if (
      !invoice.protectedDataAddress ||
      !invoice.riskTier ||
      !invoice.amountBracket ||
      !invoice.maturityBucket ||
      !invoice.verifiedAmount
    ) {
      toast.error("Invoice is missing required fields for listing.");
      return;
    }

    if (discountBps < MIN_DISCOUNT_BPS || discountBps > MAX_DISCOUNT_BPS) {
      toast.error(`Discount must be between ${MIN_DISCOUNT_BPS / 100}% and ${MAX_DISCOUNT_BPS / 100}%.`);
      return;
    }

    const faceValue = parseFloat(invoice.verifiedAmount);
    if (faceValue <= 0) {
      toast.error("Invalid invoice amount.");
      return;
    }

    const askAmount = faceValue * (10000 - discountBps) / 10000;

    setIsBusy(true);
    setCurrentStep(2);
    setActiveInvoiceId(invoice.id);
    const tid = `list-${invoice.id}`;

    try {
      const faceValueUnits = parseUnits(invoice.verifiedAmount, MUSD_DECIMALS);

      if (MARKETPLACE_ADDRESS === "0x0000000000000000000000000000000000000000") {
        // No contract deployed — fallback to DB-only listing
        toast.loading("Listing on marketplace (off-chain)...", { id: tid });
        await new Promise((resolve) => setTimeout(resolve, 1000));

        updateInvoice(invoice.id, { status: "listed", discountBps, askAmount: String(askAmount) });
        await api.updateInvoice(invoice.id, {
          status: "listed",
          discountBps,
          askAmount: String(askAmount),
          listing: { status: "open", discountBps, askAmount: String(askAmount), listedAt: Date.now() },
        });
        setCurrentStep(0);
        toast.success("Invoice listed on marketplace.", { id: tid });
        return;
      }

      toast.loading("Switching to Arbitrum Sepolia...", { id: tid });
      await ensureArbitrumSepolia();

      toast.loading("Confirm the listing transaction in your wallet...", { id: tid });
      const hash = await writeContractAsync({
        address: MARKETPLACE_ADDRESS,
        abi: MARKETPLACE_ABI,
        functionName: "listInvoice",
        args: [
          invoice.protectedDataAddress as `0x${string}`,
          RISK_TIER_TO_UINT8[invoice.riskTier as RiskTier],
          AMOUNT_BRACKET_TO_UINT8[invoice.amountBracket as AmountBracket],
          MATURITY_BUCKET_TO_DAYS[invoice.maturityBucket as MaturityBucket],
          discountBps,
          faceValueUnits,
        ],
        chainId: 421614,
      });

      toast.loading("Waiting for on-chain confirmation...", { id: tid });
      const receipt = await waitForTransactionReceipt(wagmiAdapter.wagmiConfig, { hash });

      // Parse InvoiceListed event to get on-chain listingId
      let onChainListingId: number | undefined;
      for (const log of receipt.logs) {
        try {
          const decoded = decodeEventLog({
            abi: MARKETPLACE_ABI,
            data: log.data,
            topics: log.topics,
          });
          if (decoded.eventName === "InvoiceListed") {
            onChainListingId = Number(
              (decoded.args as { listingId: bigint }).listingId
            );
            break;
          }
        } catch {
          // Not our event, skip
        }
      }

      updateInvoice(invoice.id, {
        status: "listed",
        discountBps,
        askAmount: String(askAmount),
        listingId: onChainListingId,
      });
      await api.updateInvoice(invoice.id, {
        status: "listed",
        discountBps,
        askAmount: String(askAmount),
        listingId: onChainListingId,
        listing: {
          status: "open",
          discountBps,
          askAmount: String(askAmount),
          listedAt: Date.now(),
          listingTxHash: hash,
        },
      });
      setCurrentStep(0);
      toast.success(
        `Listed on-chain! Listing #${onChainListingId ?? "?"} — Ask: ${askAmount.toLocaleString()} mUSDC`,
        { id: tid }
      );
    } catch (error: unknown) {
      console.error("Error listing invoice:", error);
      const err = error as { message?: string; cause?: { message?: string }; originalError?: { message?: string; shortMessage?: string } };
      const detail =
        err?.cause?.message ||
        err?.originalError?.shortMessage ||
        err?.originalError?.message ||
        err?.message ||
        "Unknown error";
      toast.error(`Listing failed: ${detail}`, { id: tid });
    } finally {
      setIsBusy(false);
    }
  };

  // Disconnect Stripe
  const handleStripeDisconnect = async () => {
    if (!address) return;
    try {
      await fetch("/api/stripe/connect", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress: address }),
      });
      setStripeConnection(null);
      toast.success("Stripe disconnected.");
    } catch {
      toast.error("Failed to disconnect Stripe.");
    }
  };

  if (!isConnected) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4">Create Invoice</h1>
          <p className="text-text-muted mb-6">
            Connect your wallet to manage your invoices.
          </p>
          <button
            onClick={() => open({ view: "Connect" })}
            className="primary"
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">Create & Manage</h1>

      {/* Seller Registration */}
      {MARKETPLACE_ADDRESS !== "0x0000000000000000000000000000000000000000" && (
        <div className="card mb-6">
          {isRegistered ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">
                  Seller Registered
                  {sellerVerified && (
                    <span className="ml-2 text-xs text-risk-a font-semibold">Verified</span>
                  )}
                </p>
                <p className="text-xs text-text-muted">
                  Deposit: {Number(sellerDeposit).toLocaleString()} mUSDC | Balance: {Number(balanceFormatted).toLocaleString()} mUSDC
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!sellerVerified && (
                  <button
                    onClick={() => setShowPlaidModal(true)}
                    className="text-xs font-medium px-3 py-1.5 rounded border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
                  >
                    Verify with Plaid
                  </button>
                )}
                <span className="text-xs text-risk-a font-semibold px-2 py-1 bg-risk-a/10 rounded">
                  Active
                </span>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="text-lg font-semibold mb-2">Register as Seller</h2>
              <p className="text-sm text-text-muted mb-4">
                Deposit mUSDC to register as a seller. This deposit acts as collateral
                and is slashed if you default on a funded invoice. Minimum: 100 mUSDC.
              </p>
              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <label className="block text-xs text-text-muted mb-1">
                    Deposit Amount (mUSDC)
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="100"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="500"
                  />
                </div>
                <button
                  onClick={handleRegister}
                  disabled={isRegistering || !depositAmount || parseFloat(depositAmount) < 100}
                  className="primary h-10"
                >
                  {isRegistering ? "Registering..." : "Register & Deposit"}
                </button>
              </div>
              <p className="text-xs text-text-muted mt-2">
                mUSDC will be auto-minted if your balance is insufficient (testnet only).
              </p>
            </div>
          )}
        </div>
      )}

      {/* Stripe Connection Card */}
      <div className="card mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#635BFF]/20 flex items-center justify-center">
              <span className="text-xs font-bold text-[#635BFF]">S</span>
            </div>
            <span className="text-sm font-semibold">Stripe Connect</span>
          </div>
          {stripeConnection ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-risk-a font-semibold px-2 py-1 bg-risk-a/10 rounded">
                Connected
              </span>
              <button
                onClick={handleStripeDisconnect}
                className="text-xs text-risk-c hover:underline"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowStripeModal(true)}
              className="text-xs font-medium px-3 py-1.5 rounded border border-[#635BFF]/30 text-[#635BFF] hover:bg-[#635BFF]/10 transition-colors"
            >
              Connect Stripe
            </button>
          )}
        </div>
        {stripeConnection && (
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <p className="text-xs text-text-muted">Business</p>
              <p className="text-sm font-medium">{stripeConnection.businessName}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Account Age</p>
              <p className="text-sm font-medium">
                {Math.round(stripeConnection.accountAge / 86400000)} days
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Total Volume</p>
              <p className="text-sm font-medium">
                ${Number(stripeConnection.totalVolume).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Invoices</p>
              <p className="text-sm font-medium">{stripeConnection.invoiceCount}</p>
            </div>
          </div>
        )}
        {!stripeConnection && (
          <p className="text-xs text-text-muted mt-2">
            Connect your Stripe account to auto-verify invoices and build seller reputation.
          </p>
        )}
      </div>

      <StepProgress steps={STEPS} currentStep={currentStep} />

      {/* Step 0: Invoice Form — Step 1+: Active Invoice Detail */}
      {activeInvoice && currentStep >= 1 ? (
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">{activeInvoice.name}</h2>
              {activeInvoice.stripeVerified && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#635BFF]/10 text-[#635BFF]">
                  Stripe Verified
                </span>
              )}
            </div>
            <button
              onClick={() => {
                setActiveInvoiceId(null);
                setCurrentStep(0);
              }}
              className="ghost text-xs"
            >
              + New Invoice
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div>
              <p className="text-xs text-text-muted mb-1">Status</p>
              <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded ${
                activeInvoice.status === "protected" ? "bg-primary/10 text-primary" :
                activeInvoice.status === "scored" ? "bg-risk-a/10 text-risk-a" :
                activeInvoice.status === "scoring" ? "bg-risk-b/10 text-risk-b" :
                activeInvoice.status === "listed" ? "bg-accent/10 text-accent" :
                "bg-surface-overlay text-text-muted"
              }`}>
                {activeInvoice.status.charAt(0).toUpperCase() + activeInvoice.status.slice(1)}
              </span>
            </div>
            {activeInvoice.amountBracket && (
              <div>
                <p className="text-xs text-text-muted mb-1">Amount Bracket</p>
                <p className="text-sm font-medium">{activeInvoice.amountBracket}</p>
              </div>
            )}
            {activeInvoice.maturityBucket && (
              <div>
                <p className="text-xs text-text-muted mb-1">Maturity</p>
                <p className="text-sm font-medium">{activeInvoice.maturityBucket}</p>
              </div>
            )}
            {activeInvoice.riskTier && (
              <div>
                <p className="text-xs text-text-muted mb-1">Risk Tier</p>
                <span className={`inline-block text-xs font-bold px-2 py-0.5 rounded ${
                  activeInvoice.riskTier === "A" ? "bg-risk-a/10 text-risk-a" :
                  activeInvoice.riskTier === "B" ? "bg-risk-b/10 text-risk-b" :
                  "bg-risk-c/10 text-risk-c"
                }`}>
                  Tier {activeInvoice.riskTier}
                </span>
              </div>
            )}
          </div>

          {activeInvoice.protectedDataAddress && (
            <div className="mb-4">
              <p className="text-xs text-text-muted mb-1">Protected Data Address</p>
              <p className="text-sm font-mono bg-surface-overlay px-3 py-1.5 rounded-lg border border-border break-all">
                {activeInvoice.protectedDataAddress}
              </p>
            </div>
          )}

          {activeInvoice.txHash && (
            <div className="mb-4">
              <p className="text-xs text-text-muted mb-1">Transaction Hash</p>
              <p className="text-sm font-mono bg-surface-overlay px-3 py-1.5 rounded-lg border border-border break-all">
                {activeInvoice.txHash}
              </p>
            </div>
          )}

          {/* Action buttons based on current step */}
          <div className="flex items-center gap-3 mt-4">
            {activeInvoice.status === "protecting" && (
              <p className="text-sm text-text-muted flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                Encrypting invoice data...
              </p>
            )}
            {activeInvoice.status === "protected" && (
              <button
                onClick={() => handleScore(activeInvoice)}
                disabled={isBusy}
                className="primary h-10"
              >
                {isBusy ? "Scoring..." : "Score Invoice"}
              </button>
            )}
            {activeInvoice.status === "scoring" && (
              <div className="flex items-center gap-3">
                <p className="text-sm text-text-muted flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  Scoring in progress...
                </p>
                <button
                  onClick={() => {
                    updateInvoice(activeInvoice.id, { status: "protected" });
                    api.updateInvoice(activeInvoice.id, { status: "protected" });
                    setCurrentStep(1);
                    toast.info("Reset to protected. You can retry scoring.");
                  }}
                  className="ghost text-xs text-risk-c"
                >
                  Cancel &amp; Retry
                </button>
              </div>
            )}
            {activeInvoice.status === "scored" && isRegistered && !showListingForm && (
              <button
                onClick={() => {
                  setShowListingForm(true);
                  setDiscountBpsInput("400");
                }}
                disabled={isBusy}
                className="primary h-10"
              >
                List on Marketplace
              </button>
            )}
            {activeInvoice.status === "listed" && (
              <p className="text-sm text-risk-a font-medium">
                Listed on marketplace{activeInvoice.listingId != null ? ` (#${activeInvoice.listingId})` : ""}
              </p>
            )}
          </div>

          {/* Discount slider listing form */}
          {showListingForm && activeInvoice.status === "scored" && (() => {
            const faceValue = activeInvoice.verifiedAmount ? parseFloat(activeInvoice.verifiedAmount) : 0;
            const discountBps = parseInt(discountBpsInput) || MIN_DISCOUNT_BPS;
            const computedAsk = faceValue * (10000 - discountBps) / 10000;
            const platformFee = computedAsk * 0.01; // 1%
            const sellerReceives = computedAsk - platformFee;
            const invalidDiscount = discountBps < MIN_DISCOUNT_BPS || discountBps > MAX_DISCOUNT_BPS;

            return (
              <div className="mt-4 pt-4 border-t border-border">
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-text-muted">Invoice Amount (verified)</span>
                    <span className="text-sm font-bold text-text">
                      {faceValue.toLocaleString()} mUSDC
                    </span>
                  </div>

                  <label className="block text-xs text-text-muted mb-1">
                    Discount Rate — {(discountBps / 100).toFixed(1)}%
                  </label>
                  <input
                    type="range"
                    min={MIN_DISCOUNT_BPS}
                    max={MAX_DISCOUNT_BPS}
                    step="50"
                    value={discountBpsInput}
                    onChange={(e) => setDiscountBpsInput(e.target.value)}
                    className="w-full accent-primary"
                  />
                  <div className="flex justify-between text-[10px] text-text-muted mt-1">
                    <span>{MIN_DISCOUNT_BPS / 100}% min</span>
                    <span>{MAX_DISCOUNT_BPS / 100}% max</span>
                  </div>
                </div>

                {/* Computed breakdown */}
                <div className="bg-surface-overlay rounded-xl p-3 mb-4 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-text-muted">Ask Amount</span>
                    <span className="font-semibold text-primary">
                      {computedAsk.toLocaleString(undefined, { maximumFractionDigits: 2 })} mUSDC
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-text-muted">Platform Fee (1%)</span>
                    <span className="text-risk-b">
                      -{platformFee.toLocaleString(undefined, { maximumFractionDigits: 2 })} mUSDC
                    </span>
                  </div>
                  <div className="flex justify-between text-xs pt-2 border-t border-border">
                    <span className="font-medium">You Receive</span>
                    <span className="font-bold text-risk-a">
                      {sellerReceives.toLocaleString(undefined, { maximumFractionDigits: 2 })} mUSDC
                    </span>
                  </div>
                  <div className="flex justify-between text-xs pt-1">
                    <span className="text-text-muted">Funder Yield</span>
                    <span className="text-accent font-medium">
                      {(discountBps / 100).toFixed(1)}% ({(faceValue - computedAsk).toLocaleString(undefined, { maximumFractionDigits: 2 })} mUSDC)
                    </span>
                  </div>
                </div>

                {invalidDiscount && (
                  <p className="text-xs text-risk-c mb-2">
                    Discount must be between {MIN_DISCOUNT_BPS / 100}% and {MAX_DISCOUNT_BPS / 100}%.
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      handleList(activeInvoice, discountBps);
                      setShowListingForm(false);
                    }}
                    disabled={isBusy || invalidDiscount || faceValue <= 0}
                    className="primary h-10 text-xs px-4"
                  >
                    {isBusy ? "Listing..." : "Confirm & List"}
                  </button>
                  <button
                    onClick={() => setShowListingForm(false)}
                    className="ghost h-10 text-xs px-3"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="card mb-8">
          <h2 className="text-lg font-semibold mb-4">New Invoice</h2>
          <InvoiceForm onSubmit={handleProtect} isSubmitting={isSubmitting} />
        </div>
      )}

      {/* Invoice List */}
      <div>
        <h2 className="text-lg font-semibold mb-4">
          Your Invoices ({invoices.length})
        </h2>
        <InvoiceList
          invoices={invoices}
          onScore={handleScore}
          onList={handleList}
          onActivate={(invoice) => {
            setActiveInvoiceId(invoice.id);
            setCurrentStep(2);
            setShowListingForm(true);
            setDiscountBpsInput("400");
          }}
          isBusy={isBusy}
          isRegistered={isRegistered}
          getExplorerUrl={getExplorerUrl}
          dataProtectorCore={dataProtectorCore}
        />
      </div>

      {SCORING_IAPP_ADDRESS ===
        "0x0000000000000000000000000000000000000000" && (
        <div className="mt-6 p-4 rounded-lg bg-risk-b/10 border border-risk-b/20">
          <p className="text-xs text-risk-b">
            Demo mode: Scoring uses mock data. Set
            NEXT_PUBLIC_SCORING_IAPP_ADDRESS in .env.local to use a deployed TEE
            iApp.
          </p>
        </div>
      )}

      {/* Mock Plaid Verification Modal */}
      {address && (
        <PlaidMockModal
          isOpen={showPlaidModal}
          onClose={() => setShowPlaidModal(false)}
          onVerified={() => {
            refetchProfile();
            toast.success("Seller verified on-chain via Plaid!");
          }}
          sellerAddress={address}
        />
      )}

      {/* Mock Stripe Connect Modal */}
      {address && (
        <StripeMockModal
          isOpen={showStripeModal}
          onClose={() => setShowStripeModal(false)}
          onConnected={(conn) => {
            setStripeConnection(conn);
            toast.success("Stripe account connected!");
          }}
          walletAddress={address}
        />
      )}
    </div>
  );
}
