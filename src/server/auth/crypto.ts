import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

function derive(pin: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(pin, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashPin(pin: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(pin, salt)).toString('hex')}`;
}

export async function checkPin(pin: string, hash?: string) {
  const [salt, expected] = hash?.split(':') ?? ['0'.repeat(32), '0'.repeat(128)];
  const result = timingSafeEqual(await derive(pin, salt), Buffer.from(expected, 'hex'));
  return !!hash && result;
}

export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
