import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getAdminCredential, setAdminCredential } from './store.ts';

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  role: 'admin';
  iat: number;
  exp: number;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAuthSetupState(): {
  requiresSetup: boolean;
  configuredViaEnv: boolean;
} {
  const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
  if (envPass.length > 0) {
    return { requiresSetup: false, configuredViaEnv: true };
  }
  const stored = getAdminCredential();
  return { requiresSetup: !stored, configuredViaEnv: false };
}

export function claimAdminPasscode(password: string): { ok: boolean; error?: string } {
  const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
  if (envPass.length > 0) {
    return { ok: false, error: 'Admin passcode is managed by environment secrets.' };
  }
  const existing = getAdminCredential();
  if (existing) {
    return { ok: false, error: 'Admin password has already been claimed.' };
  }
  if (typeof password !== 'string' || password.trim().length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }
  const { salt, hash } = hashPassword(password.trim());
  const saved = setAdminCredential({
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  });
  if (!saved) {
    return { ok: false, error: 'Admin password has already been claimed.' };
  }
  return { ok: true };
}

export function verifyAdminPasscode(password: string): boolean {
  if (typeof password !== 'string') {
    return false;
  }
  const candidate = password.trim();
  if (candidate.length === 0) {
    return false;
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
  if (envPass.length > 0) {
    const candidateHash = crypto.createHash('sha256').update(candidate).digest('hex');
    const envHash = crypto.createHash('sha256').update(envPass).digest('hex');
    return timingSafeMatch(candidateHash, envHash);
  }
  const stored = getAdminCredential();
  if (!stored) {
    return false;
  }
  const { hash } = hashPassword(candidate, stored.salt);
  return timingSafeMatch(hash, stored.hash);
}

export function issueAdminToken(): { token: string; expiresAt: number } {
  const now = Date.now();
  const payload: TokenPayload = {
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', SESSION_SECRET).update(encodedPayload).digest(),
  );
  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt: payload.exp,
  };
}

export function verifyAdminToken(token: string): boolean {
  if (typeof token !== 'string' || !token.includes('.')) {
    return false;
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }
  const [encodedPayload, signature] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', SESSION_SECRET).update(encodedPayload).digest(),
  );
  if (!timingSafeMatch(signature, expectedSig)) {
    return false;
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(encodedPayload)) as TokenPayload;
    if (parsed.role !== 'admin' || typeof parsed.exp !== 'number') {
      return false;
    }
    return Date.now() < parsed.exp;
  } catch {
    return false;
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  next();
}
