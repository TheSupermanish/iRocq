import { useChainId, useSwitchChain } from "wagmi";
import { arbitrumSepolia } from "@/config/wagmiNetworks";

export const ARBITRUM_SEPOLIA_CHAIN_ID = 421614;

export function useChainSwitch() {
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();

  const isOnArbitrumSepolia = chainId === arbitrumSepolia.id;

  const ensureArbitrumSepolia = async () => {
    if (chainId !== arbitrumSepolia.id) {
      await switchChainAsync({ chainId: arbitrumSepolia.id as number });
    }
  };

  return {
    chainId,
    isOnArbitrumSepolia,
    ensureArbitrumSepolia,
  };
}
