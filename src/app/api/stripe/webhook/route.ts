import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import InvoiceModel from "@/models/Invoice";

/** POST — mock Stripe webhook for invoice events */
export async function POST(req: NextRequest) {
  await dbConnect();
  const { stripeInvoiceId, event } = await req.json();

  if (!stripeInvoiceId || !event) {
    return NextResponse.json(
      { error: "stripeInvoiceId and event are required" },
      { status: 400 }
    );
  }

  if (event === "invoice.paid") {
    const doc = await InvoiceModel.findOneAndUpdate(
      { stripeInvoiceId },
      { $set: { stripeVerified: true, stripeVerifiedAt: Date.now() } },
      { new: true }
    ).lean();

    if (!doc) {
      return NextResponse.json(
        { error: "Invoice not found for stripeInvoiceId" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      processed: true,
      event,
      invoiceId: doc.invoiceId,
    });
  }

  // Return 200 for unhandled events so Stripe doesn't retry
  return NextResponse.json({ processed: false, event, message: "Event not handled" });
}
