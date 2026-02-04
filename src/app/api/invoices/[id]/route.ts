import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import InvoiceModel from "@/models/Invoice";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, ctx: RouteContext) {
  await dbConnect();
  const { id } = await ctx.params;

  const doc = await InvoiceModel.findOne({ invoiceId: id }).lean();
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(doc);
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
