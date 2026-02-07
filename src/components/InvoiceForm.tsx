"use client";

import { useState, useRef } from "react";
import { toast } from "sonner";
import type { InvoiceFormData } from "@/types/invoice";

interface InvoiceFormProps {
  onSubmit: (data: InvoiceFormData) => void;
  isSubmitting: boolean;
}

export default function InvoiceForm({ onSubmit, isSubmitting }: InvoiceFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState<InvoiceFormData>({
    clientName: "",
    amount: "",
    currency: "USD",
    dueDate: "",
    description: "",
  });
  const [fileName, setFileName] = useState<string>("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const update = (field: keyof InvoiceFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Max 5MB
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large. Max 5MB.");
      return;
    }

    // Only allow PDF and images
    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/jpg"];
    if (!allowed.includes(file.type)) {
      toast.error("Only PDF, PNG, and JPG files are allowed.");
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      // Remove data URL prefix (e.g., "data:application/pdf;base64,")
      const base64Data = base64.split(",")[1];
      setFormData((prev) => ({
        ...prev,
        documentBase64: base64Data,
        documentName: file.name,
        documentType: file.type,
      }));
      setFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const clearFile = () => {
    setFormData((prev) => ({
      ...prev,
      documentBase64: undefined,
      documentName: undefined,
      documentType: undefined,
    }));
    setFileName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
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

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-text-muted mb-1.5">
            Invoice Document (Optional)
          </label>
          <div className="flex items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileChange}
              className="hidden"
              id="invoice-doc"
            />
            <label
              htmlFor="invoice-doc"
              className="ghost cursor-pointer text-sm"
            >
              {fileName ? "Change File" : "Upload PDF/Image"}
            </label>
            {fileName && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-text-muted truncate max-w-[200px]">
                  {fileName}
                </span>
                <button
                  type="button"
                  onClick={clearFile}
                  className="text-risk-c hover:text-risk-c/80 text-xs"
                >
                  Remove
                </button>
              </div>
            )}
          </div>
          <p className="text-xs text-text-muted/50 mt-1">
            Encrypted with your invoice data. Funders with access can verify authenticity. Max 5MB.
          </p>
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
