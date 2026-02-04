"use client";

import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import {
  IExecDataProtector,
  IExecDataProtectorCore,
} from "@iexec/dataprotector";

export function useDataProtector() {
  const { isConnected, connector } = useAccount();
  const [dataProtectorCore, setDataProtectorCore] =
    useState<IExecDataProtectorCore | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (isConnected && connector) {
        setIsInitializing(true);
        try {
          const provider =
            (await connector.getProvider()) as import("ethers").Eip1193Provider;
          const dataProtector = new IExecDataProtector(provider, {
            allowExperimentalNetworks: true,
          });
          setDataProtectorCore(dataProtector.core);
        } catch (error) {
          console.error("Failed to initialize DataProtector:", error);
        } finally {
          setIsInitializing(false);
        }
      } else {
        setDataProtectorCore(null);
      }
    };

    init();
  }, [isConnected, connector]);

  return { dataProtectorCore, isInitializing };
}
