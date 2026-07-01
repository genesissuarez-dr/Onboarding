import "server-only";
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import { env } from "@/lib/env";

const ALGO = "aes-256-gcm";

function getKey(): Buffer {
  if (!env.CREDENTIAL_ENCRYPTION_KEY) {
    throw new Error(
      "CREDENTIAL_ENCRYPTION_KEY is not set. Cannot encrypt or decrypt sensitive values.",
    );
  }
  return Buffer.from(env.CREDENTIAL_ENCRYPTION_KEY, "hex");
}

/** AES-256-GCM. Output format: base64(iv || authTag || ciphertext). */
export function encryptSensitive(plain: string): string {
  const key = getKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString("base64");
}

export function decryptSensitive(encoded: string): string {
  const key = getKey();
  const buf = Buffer.from(encoded, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const ciphertext = buf.subarray(28);
  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return plain.toString("utf8");
}
