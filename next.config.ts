import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Next.js 16 uses Turbopack by default; keep webpack config for fallback
  turbopack: {},
  webpack: (config) => {
    // Fix: @reown/appkit-adapter-wagmi resolves @base-org/account from the wrong nested path
    config.resolve.alias = {
      ...config.resolve.alias,
      "@base-org/account": path.resolve("node_modules/@base-org/account"),
    };

    // Stub out packages that MetaMask SDK and WalletConnect import
    // but don't actually need in a browser/Next.js context
    config.resolve.fallback = {
      ...config.resolve.fallback,
      "@react-native-async-storage/async-storage": false,
      "pino-pretty": false,
    };

    return config;
  },
};

export default nextConfig;
