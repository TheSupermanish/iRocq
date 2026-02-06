import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import StripeConnectionModel from "@/models/StripeConnection";

/** POST — mock invoice verification via Stripe */
export async function POST(req: NextRequest) {
  await dbConnect();
  const { walletAddress, invoiceId, amount, customerName } = await req.json();

  if (!walletAddress) {
    return NextResponse.json(
      { error: "walletAddress is required" },
      { status: 400 }
    );
  }

  const connection = await StripeConnectionModel.findOne({
    walletAddress: walletAddress.toLowerCase(),
  }).lean();

  if (!connection) {
    return NextResponse.json({
      verified: false,
      reason: "No Stripe account connected",
    });
  }

  // Mock verification: if invoiceId provided, instant match
  if (invoiceId) {
    const mockStripeInvoiceId = `in_mock_${invoiceId.slice(0, 8)}`;
    return NextResponse.json({
      verified: true,
      stripeInvoiceId: mockStripeInvoiceId,
      matchType: "exact",
      amount: amount || null,
      customerName: customerName || null,
      businessName: connection.businessName,
      verifiedAt: Date.now(),
    });
  }

  // Fuzzy match: if amount + customerName provided
  if (amount && customerName) {
    const mockStripeInvoiceId = `in_mock_${Date.now().toString(36)}`;
    return NextResponse.json({
      verified: true,
      stripeInvoiceId: mockStripeInvoiceId,
      matchType: "fuzzy",
      amount,
      customerName,
      businessName: connection.businessName,
      verifiedAt: Date.now(),
    });
  }

  return NextResponse.json({
    verified: false,
    reason: "Provide invoiceId or amount+customerName for verification",
  });
}
