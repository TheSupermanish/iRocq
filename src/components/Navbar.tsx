"use client";

import Link from "next/link";
import { useAppKit } from "@reown/appkit/react";
import { useAccount, useDisconnect, useChainId, useSwitchChain } from "wagmi";
import wagmiNetworks from "@/config/wagmiNetworks";

export default function Navbar() {
  const { open } = useAppKit();
  const { disconnectAsync } = useDisconnect();
  const { isConnected, address } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  const networks = Object.values(wagmiNetworks);

  const login = () => open({ view: "Connect" });
  const logout = async () => {
    try {
      await disconnectAsync();
    } catch (err) {
      console.error("Failed to logout:", err);
    }
  };

  const handleChainChange = async (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const selectedChainId = parseInt(event.target.value);
    if (selectedChainId && selectedChainId !== chainId && switchChain) {
      try {
        await switchChain({ chainId: selectedChainId });
      } catch (error) {
        console.error("Failed to switch chain:", error);
      }
    }
  };

  const truncateAddress = (addr: string) =>
    `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  return (
    <nav className="border-b border-border bg-surface/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-8">
            <Link href="/" className="text-xl font-bold text-text">
              rocq<span className="text-primary">.xyz</span>
            </Link>
            <div className="hidden sm:flex items-center gap-1">
              <Link href="/dashboard" className="ghost">
                Dashboard
              </Link>
              <Link href="/marketplace" className="ghost">
                Marketplace
              </Link>
              <Link href="/verify" className="ghost">
                Verify
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isConnected && (
              <select
                value={chainId}
                onChange={handleChainChange}
                className="chain-selector h-9 text-xs"
              >
                {networks.map((network) => (
                  <option key={network.id} value={network.id}>
                    {network.name}
                  </option>
                ))}
              </select>
            )}

            {!isConnected ? (
              <button onClick={login} className="primary h-9 text-xs px-4">
                Connect Wallet
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-text-muted font-mono bg-surface-overlay px-3 py-1.5 rounded-lg border border-border">
                  {address ? truncateAddress(address) : ""}
                </span>
                <button onClick={logout} className="ghost text-xs">
                  Disconnect
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
