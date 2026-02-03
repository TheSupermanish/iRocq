import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import InvoiceModel from "@/models/Invoice";

export async function POST(req: NextRequest) {
  await dbConnect();

  const body = await req.json();
  const {
    invoiceId,
    name,
    owner,
    protectedDataAddress,
    txHash,
    schema,
    multiaddr,
    amountBracket,
    maturityBucket,
    verifiedAmount,
    stripeVerified,
    stripeInvoiceId,
    status,
  } = body;

  if (!invoiceId || !name || !owner) {
    return NextResponse.json(
      { error: "invoiceId, name, and owner are required" },
      { status: 400 }
    );
  }

  const doc = await InvoiceModel.create({
    invoiceId,
    name,
    owner: owner.toLowerCase(),
    protectedDataAddress,
    txHash,
    schema,
    multiaddr,
    amountBracket,
    maturityBucket,
    verifiedAmount,
    stripeVerified,
    stripeInvoiceId,
    status: status || "draft",
    createdAt: Date.now(),
  });

  return NextResponse.json(doc, { status: 201 });
}

export async function GET(req: NextRequest) {
  await dbConnect();

  const owner = req.nextUrl.searchParams.get("owner");
  const filter = owner ? { owner: owner.toLowerCase() } : {};

  const invoices = await InvoiceModel.find(filter)
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json(invoices);
}
