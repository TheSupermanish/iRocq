import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import InvoiceModel from "@/models/Invoice";

export async function GET() {
  await dbConnect();

  const listings = await InvoiceModel.find({
    status: "listed",
    "listing.status": "open",
  })
    .select(
      "invoiceId name riskTier amountBracket maturityBucket discountBps owner listing createdAt protectedDataAddress"
    )
    .sort({ "listing.listedAt": -1 })
    .lean();

  return NextResponse.json(listings);
}
