/**
 * Creates a mock protectedData file in the format iapp test expects:
 * a zip file with borsh-serialized entries (same as DataProtector).
 *
 * Usage: node create-mock.mjs
 */
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { serialize } from "borsh";
import JSZip from "jszip";

const mockData = {
  clientName: "Acme Corp",
  amount: "45000",
  currency: "USD",
  dueDate: "2025-04-15",
  description: "Q1 consulting services",
};

async function main() {
  const zip = new JSZip();

  for (const [key, value] of Object.entries(mockData)) {
    const content = serialize("string", value, true);
    zip.file(key, content);
  }

  const buf = await zip.generateAsync({ type: "uint8array" });

  const mockDir = join(import.meta.dirname, "mock", "protectedData");
  mkdirSync(mockDir, { recursive: true });
  writeFileSync(join(mockDir, "default"), buf);

  console.log(`Mock written to mock/protectedData/default (${buf.length} bytes)`);
}

main();
