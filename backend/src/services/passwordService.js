import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

// Stored format: scrypt$<salt hex>$<derived key hex>
export const hashPassword = async (password) => {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, KEY_LENGTH);

  return `scrypt$${salt}$${derived.toString("hex")}`;
};

export const verifyPassword = async (password, storedHash) => {
  if (typeof storedHash !== "string") {
    return false;
  }

  const [scheme, salt, hash] = storedHash.split("$");

  if (scheme !== "scrypt" || !salt || !hash) {
    return false;
  }

  const expected = Buffer.from(hash, "hex");
  const derived = await scryptAsync(password, salt, expected.length);

  return (
    expected.length === derived.length &&
    timingSafeEqual(expected, derived)
  );
};
