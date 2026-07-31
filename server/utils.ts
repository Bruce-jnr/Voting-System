import crypto from 'node:crypto';
import type { Request } from 'express';
import { db } from './db.js';

export const sha256 = (value: string) =>
  crypto.createHash('sha256').update(value).digest('hex');
export const randomToken = () => crypto.randomBytes(32).toString('hex');
export const randomOtp = () => crypto.randomInt(100000, 1000000).toString();
export const randomVoterKey = () => {
  const letters = Array.from({ length: 3 }, () =>
    String.fromCharCode(65 + crypto.randomInt(0, 26)),
  ).join('');
  const numbers = crypto.randomInt(0, 1000).toString().padStart(3, '0');
  return `${letters}${numbers}`;
};
export const uuid = () => crypto.randomUUID();
export const receiptCode = () =>
  `ELX-${new Date().getUTCFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
export const normalizePhone = (phone: string) => {
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (/^0\d{9}$/.test(cleaned)) return `233${cleaned.slice(1)}`;
  if (/^\+233\d{9}$/.test(cleaned)) return cleaned.slice(1);
  if (/^233\d{9}$/.test(cleaned)) return cleaned;
  throw new Error('Invalid Ghanaian phone number');
};

export async function audit(
  req: Request,
  action: string,
  entityType?: string,
  entityId?: string | number,
  details?: unknown,
) {
  await db.execute(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address, user_agent, details)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user?.id ?? null,
      action,
      entityType ?? null,
      entityId?.toString() ?? null,
      req.ip ?? null,
      req.get('user-agent')?.slice(0, 500) ?? null,
      details ? JSON.stringify(details) : null,
    ],
  );
}
