"use client";

import { useState } from "react";
import { toast } from "sonner";

type Step = "select" | "login" | "accounts" | "verifying" | "done";

const MOCK_BANKS = [
  { name: "Chase", logo: "JPM" },
  { name: "Bank of America", logo: "BAC" },
  { name: "Wells Fargo", logo: "WFC" },
  { name: "Citi", logo: "C" },
];

interface PlaidMockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: () => void;
  sellerAddress: string;
}

export default function PlaidMockModal({
  isOpen,
  onClose,
  onVerified,
  sellerAddress,
}: PlaidMockModalProps) {
  const [step, setStep] = useState<Step>("select");
  const [selectedBank, setSelectedBank] = useState("");

  if (!isOpen) return null;

  const handleBankSelect = (bank: string) => {
    setSelectedBank(bank);
    setStep("login");
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setStep("accounts");
  };

  const handleAccountSelect = () => {
    setStep("verifying");
    callVerifyApi();
  };

  const callVerifyApi = async () => {
    try {
      const res = await fetch("/api/verify-seller", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sellerAddress }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");

      setStep("done");
      setTimeout(() => {
        onVerified();
        resetAndClose();
      }, 1500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
      setStep("select");
    }
  };

  const resetAndClose = () => {
    setStep("select");
    setSelectedBank("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
      <div className="bg-white border border-border rounded-2xl w-full max-w-md mx-4 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center">
              <span className="text-xs font-bold text-primary">P</span>
            </div>
            <span className="text-sm font-semibold">Plaid</span>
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
          {step === "select" && (
            <div>
              <h3 className="text-lg font-semibold mb-1">Select your bank</h3>
              <p className="text-sm text-text-muted mb-4">
                Connect your bank account to verify your identity.
              </p>
              <div className="space-y-2">
                {MOCK_BANKS.map((bank) => (
                  <button
                    key={bank.name}
                    onClick={() => handleBankSelect(bank.name)}
                    className="w-full flex items-center gap-3 p-3 rounded-lg border border-border hover:border-primary/40 hover:bg-primary/5 transition-colors text-left"
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <span className="text-xs font-bold text-primary">
                        {bank.logo}
                      </span>
                    </div>
                    <span className="text-sm font-medium">{bank.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === "login" && (
            <div>
              <h3 className="text-lg font-semibold mb-1">
                Sign in to {selectedBank}
              </h3>
              <p className="text-sm text-text-muted mb-4">
                Enter any credentials — this is a mock demo.
              </p>
              <form onSubmit={handleLogin} className="space-y-3">
                <div>
                  <label className="block text-xs text-text-muted mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    defaultValue="demo_user"
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs text-text-muted mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    defaultValue="password"
                    className="w-full"
                  />
                </div>
                <button type="submit" className="primary w-full">
                  Sign In
                </button>
              </form>
            </div>
          )}

          {step === "accounts" && (
            <div>
              <h3 className="text-lg font-semibold mb-1">Select account</h3>
              <p className="text-sm text-text-muted mb-4">
                Choose the account to link for verification.
              </p>
              <div className="space-y-2">
                <button
                  onClick={handleAccountSelect}
                  className="w-full flex items-center justify-between p-3 rounded-lg border border-border hover:border-primary/40 hover:bg-primary/5 transition-colors text-left"
                >
                  <div>
                    <p className="text-sm font-medium">Business Checking</p>
                    <p className="text-xs text-text-muted">****4829</p>
                  </div>
                  <span className="text-xs text-text-muted">$24,500.00</span>
                </button>
                <button
                  onClick={handleAccountSelect}
                  className="w-full flex items-center justify-between p-3 rounded-lg border border-border hover:border-primary/40 hover:bg-primary/5 transition-colors text-left"
                >
                  <div>
                    <p className="text-sm font-medium">Business Savings</p>
                    <p className="text-xs text-text-muted">****7712</p>
                  </div>
                  <span className="text-xs text-text-muted">$152,300.00</span>
                </button>
              </div>
            </div>
          )}

          {step === "verifying" && (
            <div className="text-center py-8">
              <div className="w-12 h-12 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-1">Verifying...</h3>
              <p className="text-sm text-text-muted">
                Confirming verification on-chain
              </p>
            </div>
          )}

          {step === "done" && (
            <div className="text-center py-8">
              <div className="w-12 h-12 rounded-full bg-risk-a/20 flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl text-risk-a">&#10003;</span>
              </div>
              <h3 className="text-lg font-semibold mb-1">Verified!</h3>
              <p className="text-sm text-text-muted">
                Your seller profile is now verified on-chain.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-4">
          <p className="text-xs text-text-muted text-center">
            This is a simulated Plaid flow for demo purposes.
            <br />
            No real bank data is accessed.
          </p>
        </div>
      </div>
    </div>
  );
}
