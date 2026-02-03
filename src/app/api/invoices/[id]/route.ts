import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import InvoiceModel from "@/models/Invoice";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// Fields safe for anyone (funders) to see
const PUBLIC_FIELDS = [
  "invoiceId",
  "protectedDataAddress",
  "status",
  "riskTier",
  "amountBracket",
  "maturityBucket",
  "discountBps",
  "owner",
  "txHash",
  "createdAt",
  "listingId",
  "askAmount",
  "verifiedAmount",
  "stripeVerified",
  "listing",
  "scoring",
  "grantLog",
] as const;

export async function GET(req: NextRequest, ctx: RouteContext) {
  await dbConnect();
  const { id } = await ctx.params;

  const doc = await InvoiceModel.findOne({ invoiceId: id }).lean();
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Check if caller is the owner (passed via query param from frontend)
  const caller = req.nextUrl.searchParams.get("caller")?.toLowerCase();
  const isOwner = caller && doc.owner?.toLowerCase() === caller;

  if (isOwner) {
    // Owner sees everything
    return NextResponse.json(doc);
  }

  // Non-owner (funder): strip sensitive fields
  const raw = doc as unknown as Record<string, unknown>;
  const safe: Record<string, unknown> = {};
  for (const key of PUBLIC_FIELDS) {
    if (raw[key] !== undefined) {
      safe[key] = raw[key];
    }
  }
  return NextResponse.json(safe);
}

export async function PATCH(req: NextRequest, ctx: RouteContext) {
  await dbConnect();
  const { id } = await ctx.params;
  const body = await req.json();

  const update: Record<string, unknown> = {};
  const allowed = [
    "status",
    "protectedDataAddress",
    "txHash",
    "schema",
    "multiaddr",
    "riskTier",
    "amountBracket",
    "maturityBucket",
    "discountBps",
    "owner",
    "listingId",
    "askAmount",
    "verifiedAmount",
    "stripeInvoiceId",
    "stripeVerified",
    "stripeVerifiedAt",
  ];

  for (const key of allowed) {
    if (body[key] !== undefined) update[key] = body[key];
  }

  if (body.listing) {
    for (const [k, v] of Object.entries(body.listing)) {
      update[`listing.${k}`] = v;
    }
  }

  if (body.scoring) {
    for (const [k, v] of Object.entries(body.scoring)) {
      update[`scoring.${k}`] = v;
    }
  }

  if (body.grant) {
    const doc = await InvoiceModel.findOneAndUpdate(
      { invoiceId: id },
      { $set: update, $push: { grantLog: body.grant } },
      { new: true }
    ).lean();
    if (!doc)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(doc);
  }

  const doc = await InvoiceModel.findOneAndUpdate(
    { invoiceId: id },
    { $set: update },
    { new: true }
  ).lean();

  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(doc);
}
