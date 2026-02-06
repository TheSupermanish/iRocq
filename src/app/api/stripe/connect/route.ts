import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import StripeConnectionModel from "@/models/StripeConnection";

/** POST — create mock Stripe connection */
export async function POST(req: NextRequest) {
  await dbConnect();
  const { walletAddress, businessName } = await req.json();

  if (!walletAddress || !businessName) {
    return NextResponse.json(
      { error: "walletAddress and businessName are required" },
      { status: 400 }
    );
  }

  const existing = await StripeConnectionModel.findOne({ walletAddress }).lean();
  if (existing) {
    return NextResponse.json(
      { error: "Already connected", connection: existing },
      { status: 409 }
    );
  }

  // Generate mock Stripe data
  const stripeAccountId = `acct_mock_${Date.now().toString(36)}`;
  const accountAge = Math.floor(Math.random() * 730 + 180) * 86400000; // 180-910 days in ms
  const invoiceCount = Math.floor(Math.random() * 200 + 10);
  const totalVolume = String(Math.floor(Math.random() * 500000 + 10000));

  const connection = await StripeConnectionModel.create({
    walletAddress: walletAddress.toLowerCase(),
    stripeAccountId,
    businessName,
    accountAge,
    totalVolume,
    invoiceCount,
  });

  return NextResponse.json({ connected: true, connection });
}

/** GET — check connection status */
export async function GET(req: NextRequest) {
  await dbConnect();
  const wallet = req.nextUrl.searchParams.get("wallet");

  if (!wallet) {
    return NextResponse.json(
      { error: "wallet query param required" },
      { status: 400 }
    );
  }

  const connection = await StripeConnectionModel.findOne({
    walletAddress: wallet.toLowerCase(),
  }).lean();

  if (!connection) {
    return NextResponse.json({ connected: false });
  }

  return NextResponse.json({ connected: true, connection });
}

/** DELETE — disconnect mock Stripe */
export async function DELETE(req: NextRequest) {
  await dbConnect();
  const { walletAddress } = await req.json();

  if (!walletAddress) {
    return NextResponse.json(
      { error: "walletAddress is required" },
      { status: 400 }
    );
  }

  await StripeConnectionModel.deleteOne({
    walletAddress: walletAddress.toLowerCase(),
  });

  return NextResponse.json({ disconnected: true });
}
