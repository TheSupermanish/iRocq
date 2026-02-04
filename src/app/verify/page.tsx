"use client";

import { useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { useAppKit } from "@reown/appkit/react";
import { useDataProtector } from "@/hooks/useDataProtector";
import { explorerSlugs } from "@/config/wagmiNetworks";

const SCORING_IAPP_ADDRESS =
  process.env.NEXT_PUBLIC_SCORING_IAPP_ADDRESS || "";

interface ProtectedDataInfo {
  name: string;
  address: string;
  owner: string;
  schema: Record<string, string>;
  creationTimestamp: number;
}

interface AccessGrant {
  user: string;
  app: string;
  volume: string;
  price: string;
}

interface ScoringResult {
  risk_tier: string;
  amount_bracket: string;
  maturity_bucket: string;
  score: {
    amount_risk: string;
    maturity_risk: string;
  };
  timestamp: string;
}

export default function VerifyPage() {
  const { isConnected, address } = useAccount();
  const { open } = useAppKit();
  const { dataProtectorCore } = useDataProtector();
  const chainId = useChainId();

  const [protectedDataAddr, setProtectedDataAddr] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStatus, setProcessStatus] = useState("");
  const [dataInfo, setDataInfo] = useState<ProtectedDataInfo | null>(null);
  const [accessGrants, setAccessGrants] = useState<AccessGrant[]>([]);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [scoringResult, setScoringResult] = useState<ScoringResult | null>(
    null
  );
  const [error, setError] = useState("");

  const getExplorerUrl = (addr: string) => {
    const slug = explorerSlugs[chainId];
    return slug ? `https://explorer.iex.ec/${slug}/dataset/${addr}` : null;
  };

  const isZeroAddr = (addr: string) =>
    addr === "0x0000000000000000000000000000000000000000";

  const handleLookup = async () => {
    if (!dataProtectorCore || !protectedDataAddr) return;

    setIsLoading(true);
    setError("");
    setDataInfo(null);
    setAccessGrants([]);
    setHasAccess(null);
    setScoringResult(null);

    try {
      // 1. Fetch protected data info
      const results = await dataProtectorCore.getProtectedData({
        protectedDataAddress: protectedDataAddr,
      });

      if (!results || (Array.isArray(results) && results.length === 0)) {
        setError(
          "No protected data found at this address. Check the address and make sure you're on the correct chain."
        );
        setIsLoading(false);
        return;
      }

      const data = Array.isArray(results) ? results[0] : results;
      setDataInfo({
        name: data.name,
        address: data.address,
        owner: data.owner,
        schema: data.schema as Record<string, string>,
        creationTimestamp: data.creationTimestamp,
      });

      // 2. Fetch access grants
      try {
        const grants = await dataProtectorCore.getGrantedAccess({
          protectedData: protectedDataAddr,
        });

        const records: AccessGrant[] = (
          grants as unknown as Array<{
            requesterrestrict: string;
            apprestrict: string;
            volume: string;
            datasetprice: string;
          }>
        ).map((g) => ({
          user: g.requesterrestrict,
          app: g.apprestrict,
          volume: g.volume,
          price: g.datasetprice,
        }));

        setAccessGrants(records);

        // 3. Check if current user has access
        if (address) {
          const userHasAccess = records.some(
            (g) =>
              isZeroAddr(g.user) ||
              g.user.toLowerCase() === address.toLowerCase()
          );
          setHasAccess(userHasAccess);
        }
      } catch {
        setAccessGrants([]);
        setHasAccess(false);
      }
    } catch (err) {
      console.error("Lookup error:", err);
      setError(err instanceof Error ? err.message : "Failed to look up data");
    } finally {
      setIsLoading(false);
    }
  };

  // Process the protected data through the TEE iApp
  const handleProcess = async () => {
    if (!dataProtectorCore || !protectedDataAddr || !SCORING_IAPP_ADDRESS)
      return;

    setIsProcessing(true);
    setProcessStatus("Submitting task to TEE worker...");
    setError("");
    setScoringResult(null);

    try {
      setProcessStatus("Processing in TEE enclave...");
      const taskResult = await dataProtectorCore.processProtectedData({
        protectedData: protectedDataAddr,
        app: SCORING_IAPP_ADDRESS,
        maxPrice: 0,
        onStatusUpdate: ({
          title,
          isDone,
        }: {
          title: string;
          isDone: boolean;
        }) => {
          setProcessStatus(isDone ? `Done: ${title}` : title);
        },
      });

      setProcessStatus("Fetching result from completed task...");
      const result = await dataProtectorCore.getResultFromCompletedTask({
        taskId: taskResult.taskId,
      });

      // Parse the result
      let scoreData: ScoringResult;
      if (result instanceof ArrayBuffer || ArrayBuffer.isView(result)) {
        const decoder = new TextDecoder();
        const resultText = decoder.decode(result as ArrayBuffer);
        scoreData = JSON.parse(resultText);
      } else if (typeof result === "string") {
        scoreData = JSON.parse(result);
      } else {
        scoreData = result as unknown as ScoringResult;
      }

      setScoringResult(scoreData);
      setProcessStatus("");
    } catch (err) {
      console.error("Process error:", err);
      setError(
        err instanceof Error ? err.message : "Failed to process data in TEE"
      );
      setProcessStatus("");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4">Verify Invoice</h1>
          <p className="text-text-muted mb-6">
            Connect your wallet to verify a protected invoice and check your
            access.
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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-2">Verify Invoice</h1>
      <p className="text-text-muted text-sm mb-8">
        Enter a protected data address to verify an invoice exists on-chain,
        check your access, and process it through a TEE to see the risk score.
      </p>

      {/* Lookup form */}
      <div className="card mb-6">
        <label className="block text-sm font-medium text-text-muted mb-2">
          Protected Data Address
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="0x..."
            value={protectedDataAddr}
            onChange={(e) => setProtectedDataAddr(e.target.value)}
            maxLength={42}
            className="flex-1"
          />
          <button
            onClick={handleLookup}
            disabled={!protectedDataAddr || isLoading}
            className="primary"
          >
            {isLoading ? "Looking up..." : "Verify"}
          </button>
        </div>
      </div>

      {error && (
        <div className="card border-risk-c/30 mb-6">
          <p className="text-sm text-risk-c">{error}</p>
        </div>
      )}

      {dataInfo && (
        <div className="space-y-4">
          {/* Data exists confirmation */}
          <div className="card border-risk-a/30">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-full bg-risk-a/10 flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-risk-a"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h2 className="text-lg font-semibold">
                Protected Data Verified
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-text-muted block text-xs mb-0.5">
                  Name
                </span>
                <span className="text-text font-medium">{dataInfo.name}</span>
              </div>
              <div>
                <span className="text-text-muted block text-xs mb-0.5">
                  Owner
                </span>
                <span className="text-text font-mono text-xs break-all">
                  {dataInfo.owner}
                </span>
              </div>
              <div>
                <span className="text-text-muted block text-xs mb-0.5">
                  Created
                </span>
                <span className="text-text">
                  {new Date(
                    dataInfo.creationTimestamp * 1000
                  ).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-text-muted block text-xs mb-0.5">
                  Address
                </span>
                <span className="text-text font-mono text-xs break-all">
                  {dataInfo.address}
                </span>
              </div>
            </div>

            {getExplorerUrl(dataInfo.address) && (
              <a
                href={getExplorerUrl(dataInfo.address)!}
                target="_blank"
                rel="noopener noreferrer"
                className="secondary h-8 text-xs px-3 mt-4 inline-block"
              >
                View on iExec Explorer
              </a>
            )}
          </div>

          {/* Schema */}
          <div className="card">
            <h3 className="text-sm font-semibold mb-3">
              Encrypted Data Schema
            </h3>
            <p className="text-xs text-text-muted mb-3">
              Field names are public. Values are encrypted and only readable
              inside a TEE.
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.keys(dataInfo.schema).map((field) => (
                <span
                  key={field}
                  className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-mono border border-primary/20"
                >
                  {field}
                </span>
              ))}
            </div>
          </div>

          {/* Access status + Process button */}
          <div className="card">
            <h3 className="text-sm font-semibold mb-3">Your Access Status</h3>
            {hasAccess === true ? (
              <>
                <div className="p-3 rounded-lg bg-risk-a/10 border border-risk-a/20 mb-3">
                  <p className="text-sm text-risk-a font-medium">
                    You have access to this protected data
                  </p>
                  <p className="text-xs text-text-muted mt-1">
                    You can trigger the scoring iApp to process this invoice
                    inside a TEE. The raw data is never exposed to you -- only
                    the anonymized risk score leaves the enclave.
                  </p>
                </div>

                {SCORING_IAPP_ADDRESS ? (
                  <div>
                    <button
                      onClick={handleProcess}
                      disabled={isProcessing}
                      className="primary"
                    >
                      {isProcessing
                        ? "Processing in TEE..."
                        : "Process via TEE iApp"}
                    </button>
                    <p className="text-xs text-text-muted mt-2">
                      iApp:{" "}
                      <span className="font-mono">
                        {SCORING_IAPP_ADDRESS.slice(0, 10)}...
                        {SCORING_IAPP_ADDRESS.slice(-6)}
                      </span>
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-risk-b/10 border border-risk-b/20">
                    <p className="text-xs text-risk-b">
                      No iApp deployed yet. Set
                      NEXT_PUBLIC_SCORING_IAPP_ADDRESS in .env.local after
                      running{" "}
                      <span className="font-mono">iapp deploy</span> from the
                      iapp/ directory.
                    </p>
                  </div>
                )}

                {processStatus && (
                  <div className="mt-3 p-2 rounded bg-surface-overlay">
                    <p className="text-xs text-text-muted">{processStatus}</p>
                  </div>
                )}
              </>
            ) : hasAccess === false ? (
              <div className="p-3 rounded-lg bg-risk-b/10 border border-risk-b/20 mb-3">
                <p className="text-sm text-risk-b font-medium">
                  You do not have access
                </p>
                <p className="text-xs text-text-muted mt-1">
                  The data owner has not granted your wallet ({address}) access
                  to this invoice. Contact the seller to request access.
                </p>
              </div>
            ) : null}
          </div>

          {/* Scoring result */}
          {scoringResult && (
            <div className="card border-primary/30">
              <h3 className="text-sm font-semibold mb-4">
                TEE Scoring Result
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="text-center p-3 rounded-lg bg-surface-overlay">
                  <span className="text-xs text-text-muted block mb-1">
                    Risk Tier
                  </span>
                  <span
                    className={`text-2xl font-bold ${
                      scoringResult.risk_tier === "A"
                        ? "text-risk-a"
                        : scoringResult.risk_tier === "B"
                        ? "text-risk-b"
                        : "text-risk-c"
                    }`}
                  >
                    {scoringResult.risk_tier}
                  </span>
                </div>
                <div className="text-center p-3 rounded-lg bg-surface-overlay">
                  <span className="text-xs text-text-muted block mb-1">
                    Amount Bracket
                  </span>
                  <span className="text-lg font-semibold text-text">
                    {scoringResult.amount_bracket}
                  </span>
                </div>
                <div className="text-center p-3 rounded-lg bg-surface-overlay">
                  <span className="text-xs text-text-muted block mb-1">
                    Maturity
                  </span>
                  <span className="text-lg font-semibold text-text">
                    {scoringResult.maturity_bucket}
                  </span>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="p-2 rounded bg-surface-overlay">
                  <span className="text-xs text-text-muted block">
                    Amount Risk
                  </span>
                  <span className="text-sm font-medium text-text capitalize">
                    {scoringResult.score.amount_risk}
                  </span>
                </div>
                <div className="p-2 rounded bg-surface-overlay">
                  <span className="text-xs text-text-muted block">
                    Maturity Risk
                  </span>
                  <span className="text-sm font-medium text-text capitalize">
                    {scoringResult.score.maturity_risk}
                  </span>
                </div>
              </div>
              <p className="text-xs text-text-muted mt-3">
                Computed at {scoringResult.timestamp} inside an Intel SGX
                enclave. The raw invoice data (client name, exact amount, dates)
                never left the TEE.
              </p>
            </div>
          )}

          {/* Access grants list */}
          <div className="card">
            <h3 className="text-sm font-semibold mb-3">
              All Access Grants ({accessGrants.length})
            </h3>
            {accessGrants.length === 0 ? (
              <p className="text-xs text-text-muted">
                No access grants found for this protected data.
              </p>
            ) : (
              <div className="space-y-2">
                {accessGrants.map((grant, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 rounded-lg bg-surface-overlay"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-text">
                          {isZeroAddr(grant.user)
                            ? "Any User"
                            : grant.user.toLowerCase() ===
                              address?.toLowerCase()
                            ? "You"
                            : "Specific User"}
                        </span>
                        {!isZeroAddr(grant.user) &&
                          grant.user.toLowerCase() ===
                            address?.toLowerCase() && (
                            <span className="text-xs px-1.5 py-0.5 rounded bg-risk-a/10 text-risk-a border border-risk-a/20">
                              Your wallet
                            </span>
                          )}
                      </div>
                      <span className="text-xs font-mono text-text-muted block truncate">
                        {isZeroAddr(grant.user)
                          ? "0x000...000 (anyone)"
                          : grant.user}
                      </span>
                      <span className="text-xs text-text-muted">
                        App:{" "}
                        {isZeroAddr(grant.app)
                          ? "Any app"
                          : `${grant.app.slice(0, 10)}...${grant.app.slice(-4)}`}
                      </span>
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <span className="block text-xs text-text font-medium">
                        {grant.volume}x access
                      </span>
                      <span className="text-xs text-text-muted">
                        {grant.price === "0" ? "Free" : `${grant.price} nRLC`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* How it works */}
          <div className="card border-primary/20">
            <h3 className="text-sm font-semibold mb-2">
              How Verification Works
            </h3>
            <div className="space-y-2 text-xs text-text-muted">
              <p>
                <strong className="text-text">1. Data is encrypted:</strong>{" "}
                The invoice was encrypted client-side (AES-256) before being
                stored on IPFS. The on-chain NFT above proves ownership.
              </p>
              <p>
                <strong className="text-text">2. Access is on-chain:</strong>{" "}
                The owner grants access via a signed dataset order on the iExec
                marketplace, scoped to a specific iApp and user.
              </p>
              <p>
                <strong className="text-text">
                  3. Processing in a TEE:
                </strong>{" "}
                When you click &quot;Process via TEE iApp&quot;, the scoring app
                runs inside an Intel SGX enclave. It decrypts the data, computes
                the risk tier, and returns only the anonymized score.
              </p>
              <p>
                <strong className="text-text">
                  4. You never see raw data:
                </strong>{" "}
                The exact client name, amount, and dates stay inside the
                enclave. You only receive the risk tier, amount bracket, and
                maturity bucket.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
