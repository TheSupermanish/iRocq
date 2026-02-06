import { NextRequest, NextResponse } from "next/server";
import { createWalletClient, createPublicClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { arbitrumSepolia } from "viem/chains";
import { MARKETPLACE_ABI } from "@/config/marketplaceAbi";

const MARKETPLACE_ADDRESS = process.env
  .NEXT_PUBLIC_MARKETPLACE_ADDRESS as `0x${string}`;
const ADMIN_PRIVATE_KEY = process.env.ADMIN_PRIVATE_KEY as `0x${string}`;

export async function POST(req: NextRequest) {
  if (!ADMIN_PRIVATE_KEY) {
    return NextResponse.json(
      { error: "Admin key not configured" },
      { status: 500 }
    );
  }

  if (!MARKETPLACE_ADDRESS) {
    return NextResponse.json(
      { error: "Marketplace address not configured" },
      { status: 500 }
    );
  }

  const { sellerAddress } = (await req.json()) as { sellerAddress: string };
  if (!sellerAddress) {
    return NextResponse.json(
      { error: "sellerAddress is required" },
      { status: 400 }
    );
  }

  try {
    const account = privateKeyToAccount(ADMIN_PRIVATE_KEY);

    const publicClient = createPublicClient({
      chain: arbitrumSepolia,
      transport: http(),
    });

    const walletClient = createWalletClient({
      account,
      chain: arbitrumSepolia,
      transport: http(),
    });

    // Call verifySeller (admin-only function)
    const hash = await walletClient.writeContract({
      address: MARKETPLACE_ADDRESS,
      abi: MARKETPLACE_ABI,
      functionName: "verifySeller",
      args: [sellerAddress as `0x${string}`],
    });

    // Wait for confirmation
    const receipt = await publicClient.waitForTransactionReceipt({ hash });

    return NextResponse.json({
      success: true,
      txHash: hash,
      blockNumber: Number(receipt.blockNumber),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("verifySeller failed:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
