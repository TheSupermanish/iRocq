import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import InvoiceModel from "@/models/Invoice";
import { uploadToGridFS, downloadFromGridFS } from "@/lib/gridfs";

type Context = { params: Promise<{ id: string }> };

/** POST — upload an encrypted file for an invoice */
export async function POST(req: NextRequest, ctx: Context) {
  const { id } = await ctx.params;
  await dbConnect();

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const iv = formData.get("iv") as string | null;
  const originalName = formData.get("filename") as string | null;
  const mimeType = formData.get("mimeType") as string | null;
  const caller = formData.get("caller") as string | null;

  if (!file || !iv) {
    return NextResponse.json(
      { error: "file and iv are required" },
      { status: 400 }
    );
  }

  // Permission check: only invoice owner can upload files
  if (caller) {
    const existing = await InvoiceModel.findOne({ invoiceId: id }).select("owner").lean();
    if (existing && existing.owner?.toLowerCase() !== caller.toLowerCase()) {
      return NextResponse.json({ error: "Only the invoice owner can upload files" }, { status: 403 });
    }
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const storageKey = await uploadToGridFS(buffer, `${id}/${originalName ?? file.name}`);

  const fileRef = {
    filename: originalName ?? file.name,
    mimeType: mimeType ?? file.type ?? "application/octet-stream",
    size: buffer.length,
    storageKey,
    iv,
  };

  const invoice = await InvoiceModel.findOneAndUpdate(
    { invoiceId: id },
    { $push: { files: fileRef } },
    { new: true }
  );

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const added = invoice.files[invoice.files.length - 1];
  return NextResponse.json(added, { status: 201 });
}

/** GET — list file refs or download a specific file */
export async function GET(req: NextRequest, ctx: Context) {
  const { id } = await ctx.params;
  await dbConnect();

  const fileId = req.nextUrl.searchParams.get("fileId");

  const caller = req.nextUrl.searchParams.get("caller")?.toLowerCase();

  if (fileId) {
    // Download a specific encrypted file
    const invoice = await InvoiceModel.findOne({ invoiceId: id }).lean();
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const fileRef = invoice.files.find(
      (f) => f._id.toString() === fileId
    );
    if (!fileRef) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const buffer = await downloadFromGridFS(fileRef.storageKey);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${fileRef.filename}.enc"`,
        "X-IV": fileRef.iv,
      },
    });
  }

  // List file refs
  const invoice = await InvoiceModel.findOne({ invoiceId: id })
    .select("files")
    .lean();

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  return NextResponse.json(invoice.files ?? []);
}
