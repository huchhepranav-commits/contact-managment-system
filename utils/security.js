import crypto from 'crypto';

const ALGO = 'aes-256-gcm';

function deriveKeyFromSecret(secret) {
  // Derive a 32-byte key from arbitrary-length secret
  return crypto.createHash('sha256').update(String(secret)).digest();
}

export function encryptString(plainText, secret = process.env.ENCRYPTION_KEY) {
  if (!plainText) return '';
  if (!secret) throw new Error('ENCRYPTION_KEY is not set');
  const key = deriveKeyFromSecret(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const payload = {
    v: 1,
    i: iv.toString('base64'),
    t: authTag.toString('base64'),
    c: ciphertext.toString('base64'),
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}

export function decryptString(encodedPayload, secret = process.env.ENCRYPTION_KEY) {
  if (!encodedPayload) return '';
  if (!secret) throw new Error('ENCRYPTION_KEY is not set');
  try {
    const key = deriveKeyFromSecret(secret);
    const json = JSON.parse(Buffer.from(String(encodedPayload), 'base64').toString('utf8'));
    const iv = Buffer.from(json.i, 'base64');
    const authTag = Buffer.from(json.t, 'base64');
    const ciphertext = Buffer.from(json.c, 'base64');
    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    decipher.setAuthTag(authTag);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    return plain;
  } catch (err) {
    // Return empty string on failure to avoid breaking views
    return '';
  }
}

export function maskSensitive(value, visibleCount = 2) {
  if (!value) return '';
  const str = String(value);
  if (str.length <= visibleCount) return '*'.repeat(str.length);
  const tail = str.slice(-visibleCount);
  return `${'*'.repeat(Math.max(0, str.length - visibleCount))}${tail}`;
}
