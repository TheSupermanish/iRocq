"use client";

import { useState, useCallback, useEffect } from "react";
import { useAccount, useChainId } from "wagmi";
import { api } from "@/lib/api";
import { useAppKit } from "@reown/appkit/react";
import { explorerSlugs } from "@/config/wagmiNetworks";
import { useDataProtector } from "@/hooks/useDataProtector";
import InvoiceForm from "@/components/InvoiceForm";
import InvoiceList from "@/components/InvoiceList";
import StepProgress from "@/components/StepProgress";
import type { Invoice, InvoiceFormData, RiskTier } from "@/types/invoice";

const STEPS = [
  { label: "Protect", description: "Encrypt invoice data" },
  { label: "Score", description: "TEE risk assessment" },
  { label: "List", description: "Publish to marketplace" },
];

// Scoring iApp address (placeholder until deployed)
const SCORING_IAPP_ADDRESS =
  process.env.NEXT_PUBLIC_SCORING_IAPP_ADDRESS ||
  "0x0000000000000000000000000000000000000000";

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

export default function DashboardPage() {
  const { isConnected, address } = useAccount();
  const { open } = useAppKit();
  const { dataProtectorCore } = useDataProtector();
  const chainId = useChainId();

  const getExplorerUrl = (address: string) => {
    const slug = explorerSlugs[chainId];
    return slug ? `https://explorer.iex.ec/${slug}/dataset/${address}` : null;
  };

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  // Load persisted invoices from DB
  useEffect(() => {
    if (!address) return;
    api
      .getInvoices(address)
      .then((data) => {
        const docs = data as Array<Record<string, unknown>>;
        setInvoices(
          docs.map((d) => ({
            id: d.invoiceId as string,
            name: d.name as string,
            status: d.status as Invoice["status"],
            protectedDataAddress: d.protectedDataAddress as string | undefined,
            riskTier: d.riskTier as Invoice["riskTier"],
            amountBracket: d.amountBracket as Invoice["amountBracket"],
            maturityBucket: d.maturityBucket as Invoice["maturityBucket"],
            discountBps: d.discountBps as number | undefined,
            createdAt: d.createdAt as number,
            owner: d.owner as string | undefined,
            txHash: d.txHash as string | undefined,
            schema: d.schema as Record<string, string> | undefined,
            multiaddr: d.multiaddr as string | undefined,
          }))
        );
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

  // Step 1: Protect invoice data via DataProtector
  const handleProtect = async (formData: InvoiceFormData) => {
    if (!dataProtectorCore) {
      setStatusMessage("DataProtector not initialized. Check wallet connection.");
      return;
    }

    setIsSubmitting(true);
    setCurrentStep(0);
    setStatusMessage("Encrypting invoice data...");

    const invoiceId = crypto.randomUUID();
    const invoice: Invoice = {
      id: invoiceId,
      name: `Invoice - ${formData.clientName}`,
      status: "protecting",
      createdAt: Date.now(),
    };

    setInvoices((prev) => [invoice, ...prev]);

    try {
      const protectedData = await dataProtectorCore.protectData({
        name: `Rocq Invoice - ${formData.clientName}`,
        data: {
          clientName: formData.clientName,
          amount: formData.amount,
          currency: formData.currency,
          dueDate: formData.dueDate,
          description: formData.description,
        },
      });

      const amount = parseFloat(formData.amount);
      updateInvoice(invoiceId, {
        status: "protected",
        protectedDataAddress: protectedData.address,
        amountBracket: getAmountBracket(amount),
        maturityBucket: getMaturityBucket(formData.dueDate),
        owner: protectedData.owner,
        txHash: protectedData.transactionHash,
        schema: protectedData.schema as Record<string, string>,
        multiaddr: (protectedData as Record<string, unknown>).multiaddr as string | undefined,
      });

      // Persist to DB
      api
        .createInvoice({
          invoiceId,
          name: `Invoice - ${formData.clientName}`,
          owner: protectedData.owner,
          protectedDataAddress: protectedData.address,
          txHash: protectedData.transactionHash,
          schema: protectedData.schema,
          multiaddr: (protectedData as Record<string, unknown>).multiaddr,
          amountBracket: getAmountBracket(amount),
          maturityBucket: getMaturityBucket(formData.dueDate),
          status: "protected",
        })
        .catch(console.error);

      setCurrentStep(1);
      setStatusMessage(
        `Invoice protected. Address: ${protectedData.address}`
      );
    } catch (error) {
      console.error("Error protecting data:", error);
      updateInvoice(invoiceId, { status: "draft" });
      setStatusMessage(
        `Error: ${error instanceof Error ? error.message : "Failed to protect data"}`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: Score via TEE iApp
  const handleScore = async (invoice: Invoice) => {
    if (!dataProtectorCore || !invoice.protectedDataAddress) return;

    setIsBusy(true);
    setCurrentStep(1);
    updateInvoice(invoice.id, { status: "scoring" });
    setStatusMessage("Submitting to TEE for risk scoring...");

    try {
      if (SCORING_IAPP_ADDRESS === "0x0000000000000000000000000000000000000000") {
        // Demo mode: mock scoring since iApp isn't deployed
        setStatusMessage("Demo mode: simulating TEE scoring...");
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
        api
          .updateInvoice(invoice.id, {
            status: "scored",
            riskTier,
            scoring: { riskTier, scoredAt: Date.now() },
          })
          .catch(console.error);
        setCurrentStep(2);
        setStatusMessage(`Scored: Tier ${riskTier}`);
      } else {
        // Real mode: grant access and process via TEE
        setStatusMessage("Granting access to scoring iApp...");
        await dataProtectorCore.grantAccess({
          protectedData: invoice.protectedDataAddress,
          authorizedApp: SCORING_IAPP_ADDRESS,
          authorizedUser: "0x0000000000000000000000000000000000000000",
          pricePerAccess: 0,
          numberOfAccess: 1,
        });

        setStatusMessage("Processing in TEE...");
        const result = await dataProtectorCore.processProtectedData({
          protectedData: invoice.protectedDataAddress,
          app: SCORING_IAPP_ADDRESS,
          maxPrice: 0,
        });

        const taskResult =
          await dataProtectorCore.getResultFromCompletedTask({
            taskId: result.taskId,
          });

        // Parse scoring result
        let scoreData: { risk_tier: string };
        if (taskResult instanceof ArrayBuffer || ArrayBuffer.isView(taskResult)) {
          const decoder = new TextDecoder();
          const resultText = decoder.decode(taskResult as ArrayBuffer);
          scoreData = JSON.parse(resultText);
        } else if (typeof taskResult === "string") {
          scoreData = JSON.parse(taskResult);
        } else {
          scoreData = taskResult as unknown as { risk_tier: string };
        }

        const riskTierResult = scoreData.risk_tier as RiskTier;
        updateInvoice(invoice.id, {
          status: "scored",
          riskTier: riskTierResult,
        });
        api
          .updateInvoice(invoice.id, {
            status: "scored",
            riskTier: riskTierResult,
            scoring: { riskTier: riskTierResult, scoredAt: Date.now() },
          })
          .catch(console.error);
        setCurrentStep(2);
        setStatusMessage(`Scored: Tier ${riskTierResult}`);
      }
    } catch (error) {
      console.error("Error scoring invoice:", error);
      updateInvoice(invoice.id, { status: "protected" });
      setStatusMessage(
        `Scoring error: ${error instanceof Error ? error.message : "Failed"}`
      );
    } finally {
      setIsBusy(false);
    }
  };

  // Step 3: List on marketplace
  const handleList = async (invoice: Invoice) => {
    setIsBusy(true);
    setStatusMessage("Listing on marketplace...");

    try {
      // For MVP: just update local state
      // In production: call RocqMarketplace.listInvoice() smart contract
      await new Promise((resolve) => setTimeout(resolve, 1000));

      updateInvoice(invoice.id, {
        status: "listed",
        discountBps: 500,
      });
      api
        .updateInvoice(invoice.id, {
          status: "listed",
          discountBps: 500,
          listing: { status: "open", discountBps: 500, listedAt: Date.now() },
        })
        .catch(console.error);
      setCurrentStep(0);
      setStatusMessage("Invoice listed on marketplace.");
    } catch (error) {
      console.error("Error listing invoice:", error);
      setStatusMessage(
        `Listing error: ${error instanceof Error ? error.message : "Failed"}`
      );
    } finally {
      setIsBusy(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4">Seller Dashboard</h1>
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
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

      <StepProgress steps={STEPS} currentStep={currentStep} />

      {statusMessage && (
        <div className="card mb-6">
          <p className="text-sm text-text-muted">{statusMessage}</p>
        </div>
      )}

      {/* Invoice Form */}
      <div className="card mb-8">
        <h2 className="text-lg font-semibold mb-4">New Invoice</h2>
        <InvoiceForm onSubmit={handleProtect} isSubmitting={isSubmitting} />
      </div>

      {/* Invoice List */}
      <div>
        <h2 className="text-lg font-semibold mb-4">
          Your Invoices ({invoices.length})
        </h2>
        <InvoiceList
          invoices={invoices}
          onScore={handleScore}
          onList={handleList}
          isBusy={isBusy}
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
    </div>
  );
}
