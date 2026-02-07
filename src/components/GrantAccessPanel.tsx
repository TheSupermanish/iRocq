"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import type { IExecDataProtectorCore } from "@iexec/dataprotector";

const DEFAULT_IAPP_ADDRESS =
  process.env.NEXT_PUBLIC_SCORING_IAPP_ADDRESS || "";

interface GrantAccessPanelProps {
  protectedDataAddress: string;
  dataProtectorCore: IExecDataProtectorCore;
}

interface AccessRecord {
  user: string;
  app: string;
  volume: string;
  price: string;
}

export default function GrantAccessPanel({
  protectedDataAddress,
  dataProtectorCore,
}: GrantAccessPanelProps) {
  const [userAddress, setUserAddress] = useState("");
  const [appAddress, setAppAddress] = useState(DEFAULT_IAPP_ADDRESS);
  const [numberOfAccess, setNumberOfAccess] = useState(1);
  const [isGranting, setIsGranting] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [accessList, setAccessList] = useState<AccessRecord[]>([]);

  const isZeroAddr = (addr: string) =>
    addr === "0x0000000000000000000000000000000000000000";

  // Auto-fetch grants from chain on mount
  useEffect(() => {
    fetchAccessList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [protectedDataAddress]);

  const handleGrant = async () => {
    if (!userAddress) {
      toast.error("Enter the wallet address of the user you want to grant access to.");
      return;
    }

    if (!appAddress || isZeroAddr(appAddress)) {
      toast.error(
        "An authorized iApp address is required. Set NEXT_PUBLIC_SCORING_IAPP_ADDRESS in .env.local or enter one manually."
      );
      return;
    }

    setIsGranting(true);

    try {
      const result = await dataProtectorCore.grantAccess({
        protectedData: protectedDataAddress,
        authorizedApp: appAddress,
        authorizedUser: userAddress,
        pricePerAccess: 0,
        numberOfAccess,
      });

      setUserAddress("");
      toast.success(`Access granted. Volume: ${result.volume}`);
      // Refresh access list
      fetchAccessList();
    } catch (err) {
      console.error("Grant access error:", err);
      toast.error(err instanceof Error ? err.message : "Failed to grant access");
    } finally {
      setIsGranting(false);
    }
  };

  const fetchAccessList = async () => {
    setIsFetching(true);
    try {
      const response = await dataProtectorCore.getGrantedAccess({
        protectedData: protectedDataAddress,
      });

      const records: AccessRecord[] = response.grantedAccess.map((g) => {
        const grant = g as unknown as Record<string, string | number>;
        return {
          user: String(grant.requesterrestrict ?? ""),
          app: String(grant.apprestrict ?? ""),
          volume: String(grant.volume ?? "0"),
          price: String(grant.datasetprice ?? "0"),
        };
      });

      setAccessList(records);
    } catch (err) {
      console.error("Fetch access error:", err);
      toast.error("Failed to fetch access grants");
    } finally {
      setIsFetching(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Grant new access */}
      <div>
        <h4 className="text-xs font-semibold text-text mb-3">
          Grant Access to a User
        </h4>
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-text-muted mb-1">
              User Wallet Address
            </label>
            <input
              type="text"
              placeholder="0x..."
              value={userAddress}
              onChange={(e) => setUserAddress(e.target.value)}
              className="w-full h-9 text-xs"
              maxLength={42}
            />
          </div>
          <div>
            <label className="block text-xs text-text-muted mb-1">
              Authorized iApp Address
            </label>
            <input
              type="text"
              placeholder="0x..."
              value={appAddress}
              onChange={(e) => setAppAddress(e.target.value)}
              className="w-full h-9 text-xs"
              maxLength={42}
            />
            {!appAddress && (
              <p className="text-xs text-risk-b mt-1">
                Set NEXT_PUBLIC_SCORING_IAPP_ADDRESS in .env.local to
                auto-fill.
              </p>
            )}
          </div>
          <div className="flex items-end gap-3">
            <div className="w-24">
              <label className="block text-xs text-text-muted mb-1">
                Accesses
              </label>
              <input
                type="number"
                value={numberOfAccess}
                onChange={(e) =>
                  setNumberOfAccess(parseInt(e.target.value) || 1)
                }
                min={1}
                max={100}
                className="w-full h-9 text-xs text-center"
              />
            </div>
            <button
              onClick={handleGrant}
              disabled={isGranting}
              className="primary h-9 text-xs px-4"
            >
              {isGranting ? "Granting..." : "Grant Access"}
            </button>
          </div>
        </div>
        <p className="text-xs text-text-muted/50 mt-2">
          Authorize a wallet to access this invoice through a specific TEE
          iApp. The user can only process the data via that app inside a secure
          enclave -- raw data is never exposed.
        </p>
      </div>

      {/* View existing grants */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-semibold text-text">
            Current Access Grants
          </h4>
          <button
            onClick={fetchAccessList}
            disabled={isFetching}
            className="ghost text-xs"
          >
            {isFetching ? "Loading..." : "Refresh"}
          </button>
        </div>

        {accessList.length === 0 && !isFetching ? (
          <p className="text-xs text-text-muted">
            No access grants found for this protected data.
          </p>
        ) : (
          <div className="space-y-1.5">
            {accessList.map((grant, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-2 rounded bg-surface-overlay text-xs"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-text truncate block">
                    {isZeroAddr(grant.user) ? "Any user" : grant.user}
                  </span>
                  <span className="text-text-muted">
                    App:{" "}
                    {isZeroAddr(grant.app) ? "Any app" : `${grant.app.slice(0, 10)}...`}
                  </span>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <span className="block text-text">
                    {grant.volume}x access
                  </span>
                  <span className="text-text-muted">
                    {grant.price === "0" ? "Free" : `${grant.price} nRLC`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
