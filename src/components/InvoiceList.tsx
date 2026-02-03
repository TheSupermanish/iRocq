"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useSignMessage } from "wagmi";
import type { Invoice, FileRef } from "@/types/invoice";
import type { IExecDataProtectorCore } from "@iexec/dataprotector";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { deriveKey, encryptFile, SIGN_MESSAGE } from "@/lib/crypto";
import RiskBadge from "./RiskBadge";
import GrantAccessPanel from "./GrantAccessPanel";

interface InvoiceListProps {
  invoices: Invoice[];
  onScore: (invoice: Invoice) => void;
  onList: (invoice: Invoice, discountBps: number) => void;
  onActivate?: (invoice: Invoice) => void;
  isBusy: boolean;
  isRegistered?: boolean;
  getExplorerUrl?: (address: string) => string | null;
  dataProtectorCore?: IExecDataProtectorCore | null;
}

const statusLabels: Record<string, { text: string; color: string }> = {
  draft: { text: "Draft", color: "text-text-muted" },
  protecting: { text: "Encrypting...", color: "text-risk-b" },
  protected: { text: "Protected", color: "text-primary" },
  scoring: { text: "Scoring...", color: "text-risk-b" },
  scored: { text: "Scored", color: "text-accent" },
  listed: { text: "Listed", color: "text-risk-a" },
  funded: { text: "Funded", color: "text-risk-a" },
  settled: { text: "Settled", color: "text-text-muted" },
  defaulted: { text: "Defaulted", color: "text-risk-c" },
};

export default function InvoiceList({
  invoices,
  onScore,
  onList,
  onActivate,
  isBusy,
  isRegistered,
  getExplorerUrl,
  dataProtectorCore,
}: InvoiceListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [encKey, setEncKey] = useState<CryptoKey | null>(null);
  const [uploading, setUploading] = useState(false);
  const [filesMap, setFilesMap] = useState<Record<string, FileRef[]>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<string | null>(null);
  const { signMessageAsync } = useSignMessage();

  // Load files when a panel is expanded
  useEffect(() => {
    if (!expandedId) return;
    if (filesMap[expandedId]) return;
    api
      .getFiles(expandedId)
      .then((data) => {
        setFilesMap((prev) => ({
          ...prev,
          [expandedId]: data as FileRef[],
        }));
      })
      .catch(() => {});
  }, [expandedId, filesMap]);

  const getOrDeriveKey = useCallback(async () => {
    if (encKey) return encKey;
    const sig = await signMessageAsync({ message: SIGN_MESSAGE });
    const key = await deriveKey(sig);
    setEncKey(key);
    return key;
  }, [encKey, signMessageAsync]);

  const handleUploadClick = (invoiceId: string) => {
    uploadTargetRef.current = invoiceId;
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const invoiceId = uploadTargetRef.current;
    if (!file || !invoiceId) return;

    // Reset input so the same file can be selected again
    e.target.value = "";

    setUploading(true);
    const tid = `upload-${invoiceId}`;
    toast.loading("Sign message to derive encryption key...", { id: tid });

    try {
      const key = await getOrDeriveKey();
      toast.loading("Encrypting file...", { id: tid });

      const plaintext = await file.arrayBuffer();
      const { ciphertext, iv } = await encryptFile(key, plaintext);

      toast.loading("Uploading encrypted file...", { id: tid });

      const blob = new Blob([ciphertext]);
      const formData = new FormData();
      formData.append("file", blob, file.name + ".enc");
      formData.append("iv", iv);
      formData.append("filename", file.name);
      formData.append("mimeType", file.type);

      const added = (await api.uploadFile(invoiceId, formData)) as FileRef;

      setFilesMap((prev) => ({
        ...prev,
        [invoiceId]: [...(prev[invoiceId] ?? []), added],
      }));
      toast.success("File encrypted and uploaded.", { id: tid });
    } catch (err) {
      toast.error(
        `Upload failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        { id: tid }
      );
    } finally {
      setUploading(false);
    }
  };

  if (invoices.length === 0) {
    return (
      <div className="card text-center py-12">
        <p className="text-text-muted">
          No invoices yet. Use the form above to protect your first invoice.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {invoices.map((invoice) => {
        const status = statusLabels[invoice.status] || statusLabels.draft;
        const isExpanded = expandedId === invoice.id;
        const explorerUrl =
          invoice.protectedDataAddress && getExplorerUrl
            ? getExplorerUrl(invoice.protectedDataAddress)
            : null;

        return (
          <div key={invoice.id} className="card">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-medium truncate">{invoice.name}</h3>
                  <span className={`text-xs font-medium ${status.color}`}>
                    {status.text}
                  </span>
                </div>
                {invoice.protectedDataAddress && (
                  <p className="text-xs text-text-muted font-mono truncate">
                    {invoice.protectedDataAddress}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {invoice.riskTier && (
                  <RiskBadge tier={invoice.riskTier} size="sm" />
                )}

                {invoice.protectedDataAddress && (
                  <button
                    onClick={() =>
                      setExpandedId(isExpanded ? null : invoice.id)
                    }
                    className="ghost text-xs"
                  >
                    {isExpanded ? "Hide" : "Verify"}
                  </button>
                )}

                {invoice.status === "protected" && (
                  <button
                    onClick={() => onScore(invoice)}
                    disabled={isBusy}
                    className="secondary h-8 text-xs px-3"
                  >
                    Score
                  </button>
                )}

                {invoice.status === "scored" && (
                  <button
                    onClick={() => {
                      if (isRegistered === false) {
                        toast.error("Please register as a seller first.");
                        return;
                      }
                      if (onActivate) {
                        onActivate(invoice);
                      }
                    }}
                    disabled={isBusy}
                    className="primary h-8 text-xs px-3"
                  >
                    List on Marketplace
                  </button>
                )}
              </div>
            </div>

            {/* Verification Panel */}
            {isExpanded && invoice.protectedDataAddress && (
              <div className="mt-4 pt-4 border-t border-border">
                <h4 className="text-xs font-semibold text-primary mb-3">
                  Encryption Verification
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-text-muted block mb-0.5">
                      Protected Data (On-Chain NFT)
                    </span>
                    <span className="font-mono text-text break-all">
                      {invoice.protectedDataAddress}
                    </span>
                  </div>
                  {invoice.owner && (
                    <div>
                      <span className="text-text-muted block mb-0.5">
                        Owner
                      </span>
                      <span className="font-mono text-text break-all">
                        {invoice.owner}
                      </span>
                    </div>
                  )}
                  {invoice.txHash && (
                    <div>
                      <span className="text-text-muted block mb-0.5">
                        Transaction Hash
                      </span>
                      <span className="font-mono text-text break-all">
                        {invoice.txHash}
                      </span>
                    </div>
                  )}
                  {invoice.schema && (
                    <div>
                      <span className="text-text-muted block mb-0.5">
                        Encrypted Schema (field names only)
                      </span>
                      <span className="font-mono text-text">
                        {Object.keys(invoice.schema).join(", ")}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-3 p-3 rounded-lg bg-surface-overlay text-xs">
                  <p className="text-risk-a font-medium mb-1">
                    Data is encrypted
                  </p>
                  <p className="text-text-muted">
                    Your invoice data (client name, amount, terms) was encrypted
                    client-side with AES-256 before leaving your browser. The
                    encrypted blob is stored on IPFS. Only authorized iApps running
                    inside a TEE can decrypt and process it. The on-chain NFT above
                    proves ownership without revealing contents.
                  </p>
                </div>

                <div className="mt-3 flex gap-2">
                  {explorerUrl && (
                    <a
                      href={explorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="secondary h-8 text-xs px-3"
                    >
                      View on iExec Explorer
                    </a>
                  )}
                </div>

                {/* Grant Access */}
                {dataProtectorCore && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <GrantAccessPanel
                      protectedDataAddress={invoice.protectedDataAddress}
                      dataProtectorCore={dataProtectorCore}
                    />
                  </div>
                )}

                {/* File Upload */}
                <div className="mt-4 pt-4 border-t border-border">
                  <h4 className="text-xs font-semibold text-primary mb-3">
                    Encrypted Files
                  </h4>

                  {(filesMap[invoice.id] ?? []).length > 0 && (
                    <div className="space-y-1.5 mb-3">
                      {filesMap[invoice.id].map((f) => (
                        <div
                          key={f._id}
                          className="flex items-center justify-between text-xs p-2 rounded bg-surface-overlay"
                        >
                          <span className="truncate">{f.filename}</span>
                          <span className="text-text-muted shrink-0 ml-2">
                            {(f.size / 1024).toFixed(1)} KB
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => handleUploadClick(invoice.id)}
                    disabled={uploading}
                    className="secondary h-8 text-xs px-3"
                  >
                    {uploading && uploadTargetRef.current === invoice.id
                      ? "Uploading..."
                      : "Upload File"}
                  </button>

                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Hidden file input shared across all invoices */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileSelected}
      />
    </div>
  );
}
