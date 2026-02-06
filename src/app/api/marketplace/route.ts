import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import InvoiceModel from "@/models/Invoice";
import StripeConnectionModel from "@/models/StripeConnection";

export async function GET() {
  await dbConnect();

  const listings = await InvoiceModel.find({
    status: { $in: ["listed", "funded", "settled"] },
    "listing.status": { $in: ["open", "funded", "settled"] },
  })
    .select(
      "invoiceId riskTier amountBracket maturityBucket discountBps owner listing createdAt protectedDataAddress stripeVerified scoring askAmount verifiedAmount"
    )
    .sort({ "listing.listedAt": -1 })
    .lean();

  // Look up seller business names from StripeConnection
  const ownerAddresses = [...new Set(listings.map((l) => l.owner.toLowerCase()))];
  const connections = await StripeConnectionModel.find({
    walletAddress: { $in: ownerAddresses },
  })
    .select("walletAddress businessName")
    .lean();

  const businessNameMap = new Map(
    connections.map((c) => [c.walletAddress.toLowerCase(), c.businessName])
  );

  // Attach business name to each listing
  const enriched = listings.map((l) => ({
    ...l,
    sellerBusinessName: businessNameMap.get(l.owner.toLowerCase()) || null,
  }));

  return NextResponse.json(enriched);
}
