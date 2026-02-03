import mongoose from "mongoose";
import { GridFSBucket, type ObjectId } from "mongodb";
import dbConnect from "./mongodb";

let bucket: GridFSBucket | null = null;

async function getBucket(): Promise<GridFSBucket> {
  if (bucket) return bucket;
  await dbConnect();
  const db = mongoose.connection.db;
  if (!db) throw new Error("MongoDB not connected");
  bucket = new GridFSBucket(db, { bucketName: "invoiceFiles" });
  return bucket;
}

/** Upload an encrypted file buffer to GridFS. Returns the file's ObjectId as a string. */
export async function uploadToGridFS(
  buffer: Buffer,
  filename: string
): Promise<string> {
  const b = await getBucket();

  return new Promise((resolve, reject) => {
    const stream = b.openUploadStream(filename);
    stream.on("error", reject);
    stream.on("finish", () => resolve(stream.id.toString()));
    stream.end(buffer);
  });
}

/** Download a file from GridFS by its ObjectId string. Returns the full buffer. */
export async function downloadFromGridFS(
  fileId: string
): Promise<Buffer> {
  const b = await getBucket();
  const oid = new mongoose.Types.ObjectId(fileId);

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const stream = b.openDownloadStream(oid as unknown as ObjectId);
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

/** Delete a file from GridFS by its ObjectId string. */
export async function deleteFromGridFS(fileId: string): Promise<void> {
  const b = await getBucket();
  const oid = new mongoose.Types.ObjectId(fileId);
  await b.delete(oid as unknown as ObjectId);
}
