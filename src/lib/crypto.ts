/**
 * AES-256-GCM encryption/decryption using Web Crypto API.
 * Key is derived from a wallet signature via PBKDF2.
 */

const SALT = new TextEncoder().encode("rocq-invoice-file-encryption-v1");
const ITERATIONS = 100_000;

/** Derive a 256-bit AES-GCM key from a wallet signature. */
export async function deriveKey(signature: string): Promise<CryptoKey> {
  const raw = new TextEncoder().encode(signature);

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    raw,
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: SALT, iterations: ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/** Encrypt a file buffer. Returns { ciphertext, iv } where iv is hex-encoded. */
export async function encryptFile(
  key: CryptoKey,
  plaintext: ArrayBuffer
): Promise<{ ciphertext: ArrayBuffer; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plaintext
  );

  return {
    ciphertext,
    iv: Array.from(iv)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(""),
  };
}

/** Decrypt a file buffer. iv should be hex-encoded. */
export async function decryptFile(
  key: CryptoKey,
  ciphertext: ArrayBuffer,
  ivHex: string
): Promise<ArrayBuffer> {
  const iv = new Uint8Array(
    ivHex.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16))
  );

  return crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
}

/** The message the user signs to derive their encryption key. */
export const SIGN_MESSAGE =
  "Sign this message to encrypt/decrypt your Rocq invoice files.\n\nThis does not cost any gas.";
