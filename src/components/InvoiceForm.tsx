"use client";

import { useState } from "react";
import type { InvoiceFormData } from "@/types/invoice";

interface InvoiceFormProps {
  onSubmit: (data: InvoiceFormData) => void;
  isSubmitting: boolean;
}

export default function InvoiceForm({ onSubmit, isSubmitting }: InvoiceFormProps) {
  const [formData, setFormData] = useState<InvoiceFormData>({
    clientName: "",
    amount: "",
    currency: "USD",
    dueDate: "",
    description: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const update = (field: keyof InvoiceFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const isValid =
    formData.clientName &&
    formData.amount &&
    parseFloat(formData.amount) > 0 &&
    formData.dueDate;

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-text-muted mb-1.5">
            Client Name
          </label>
          <input
            type="text"
            placeholder="e.g. Acme Corp"
            value={formData.clientName}
            onChange={(e) => update("clientName", e.target.value)}
            maxLength={100}
          />
          <p className="text-xs text-text-muted/50 mt-1">
            Encrypted and never exposed publicly
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-muted mb-1.5">
            Invoice Amount
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              placeholder="50000"
              value={formData.amount}
              onChange={(e) => update("amount", e.target.value)}
              min="0"
              step="0.01"
              className="flex-1"
            />
            <select
              value={formData.currency}
              onChange={(e) => update("currency", e.target.value)}
              className="w-24"
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="ETH">ETH</option>
              <option value="USDC">USDC</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-muted mb-1.5">
            Due Date
          </label>
          <input
            type="date"
            value={formData.dueDate}
            onChange={(e) => update("dueDate", e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-muted mb-1.5">
            Description
          </label>
          <input
            type="text"
            placeholder="e.g. Q4 consulting services"
            value={formData.description}
            onChange={(e) => update("description", e.target.value)}
            maxLength={200}
          />
        </div>
      </div>

      <div className="mt-6">
        <button
          type="submit"
          disabled={!isValid || isSubmitting}
          className="primary"
        >
          {isSubmitting ? "Encrypting..." : "Protect Invoice Data"}
        </button>
      </div>
    </form>
  );
}
