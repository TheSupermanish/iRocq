"use client";

import { useState } from "react";
import { toast } from "sonner";

type Step = "form" | "connecting" | "done";

interface StripeMockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnected: (connection: {
    stripeAccountId: string;
    businessName: string;
    accountAge: number;
    totalVolume: string;
    invoiceCount: number;
  }) => void;
  walletAddress: string;
}

export default function StripeMockModal({
  isOpen,
  onClose,
  onConnected,
  walletAddress,
}: StripeMockModalProps) {
  const [step, setStep] = useState<Step>("form");
  const [businessName, setBusinessName] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) return;

    setStep("connecting");

    try {
      const res = await fetch("/api/stripe/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress, businessName: businessName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Connection failed");

      setStep("done");
      setTimeout(() => {
        onConnected(data.connection);
        resetAndClose();
      }, 1500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Connection failed");
      setStep("form");
    }
  };

  const resetAndClose = () => {
    setStep("form");
    setBusinessName("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
      <div className="bg-white border border-border rounded-2xl w-full max-w-md mx-4 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#635BFF]/20 flex items-center justify-center">
              <span className="text-xs font-bold text-[#635BFF]">S</span>
            </div>
            <span className="text-sm font-semibold">Stripe Connect</span>
            <span className="text-xs text-text-muted">(Mock)</span>
          </div>
          <button
            onClick={resetAndClose}
            className="text-text-muted hover:text-text text-lg leading-none"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {step === "form" && (
            <div>
              <h3 className="text-lg font-semibold mb-1">Connect your Stripe account</h3>
              <p className="text-sm text-text-muted mb-4">
                Link your business Stripe account to verify invoices and build
                seller reputation.
              </p>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs text-text-muted mb-1">
                    Business Name
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Acme Corp"
                    className="w-full"
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  disabled={!businessName.trim()}
                  className="primary w-full"
                >
                  Connect Stripe Account
                </button>
              </form>
            </div>
          )}

          {step === "connecting" && (
            <div className="text-center py-8">
              <div className="w-12 h-12 rounded-full border-2 border-[#635BFF] border-t-transparent animate-spin mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-1">Connecting...</h3>
              <p className="text-sm text-text-muted">
                Setting up your Stripe Connect account
              </p>
            </div>
          )}

          {step === "done" && (
            <div className="text-center py-8">
              <div className="w-12 h-12 rounded-full bg-[#635BFF]/20 flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl text-[#635BFF]">&#10003;</span>
              </div>
              <h3 className="text-lg font-semibold mb-1">Connected!</h3>
              <p className="text-sm text-text-muted">
                Your Stripe account is now linked. Invoices will be
                auto-verified.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-4">
          <p className="text-xs text-text-muted text-center">
            This is a simulated Stripe Connect flow for demo purposes.
            <br />
            No real Stripe data is accessed.
          </p>
        </div>
      </div>
    </div>
  );
}
