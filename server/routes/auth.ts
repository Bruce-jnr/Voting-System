import { Router } from 'express';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { config } from '../config.js';
import { db } from '../db.js';
import { ApiError, auth } from '../middleware.js';
import {
  audit,
  normalizePhone,
  randomOtp,
  randomToken,
  sha256,
} from '../utils.js';
import { sendSms } from '../services/sms.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});
type UserRow = RowDataPacket & {
  id: number;
  index_number: string;
  full_name: string;
  phone_number: string;
  password_hash: string | null;
  role: 'VOTER' | 'OFFICER' | 'ADMIN' | 'SUPER_ADMIN';
  account_status: string;
  password_setup_completed: number;
  failed_login_attempts: number;
  locked_until: Date | null;
};

router.post('/login', limiter, async (req, res) => {
  const input = z
    .object({
      indexNumber: z.string().trim().min(3).max(64),
      password: z.string().min(1).max(200),
    })
    .parse(req.body);
  const [found] = await db.query<UserRow[]>(
    `SELECT * FROM users WHERE index_number=? LIMIT 1`,
    [input.indexNumber],
  );
  const user = found[0];
  const generic = () => {
    throw new ApiError(
      401,
      'Invalid index number or password',
      'INVALID_CREDENTIALS',
    );
  };
  if (!user || !user.password_hash) return generic();
  if (user.locked_until && new Date(user.locked_until) > new Date())
    throw new ApiError(
      423,
      'Account temporarily locked. Try again later.',
      'ACCOUNT_LOCKED',
    );
  if (user.account_status !== 'ACTIVE' || !user.password_setup_completed)
    throw new ApiError(403, 'Account is not active', 'ACCOUNT_INACTIVE');
  if (!(await argon2.verify(user.password_hash, input.password))) {
    const attempts = user.failed_login_attempts + 1;
    await db.execute(
      `UPDATE users SET failed_login_attempts=?, locked_until=IF(? >= 5, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE), NULL) WHERE id=?`,
      [attempts, attempts, user.id],
    );
    await audit(req, 'LOGIN_FAILED', 'USER', user.id);
    return generic();
  }
  await db.execute(
    `UPDATE users SET failed_login_attempts=0, locked_until=NULL, last_login_at=UTC_TIMESTAMP() WHERE id=?`,
    [user.id],
  );
  const claims = {
    id: user.id,
    indexNumber: user.index_number,
    fullName: user.full_name,
    role: user.role,
  };
  const token = jwt.sign(claims, config.JWT_SECRET, {
    expiresIn: '2h',
    issuer: 'college-election-api',
    audience: 'college-election-web',
  });
  res.cookie(config.COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'strict',
    maxAge: 2 * 60 * 60_000,
    path: '/',
  });
  await audit(
    Object.assign(req, { user: claims }),
    'LOGIN_SUCCESS',
    'USER',
    user.id,
  );
  res.json({ user: claims });
});

router.post('/logout', auth, async (req, res) => {
  res.clearCookie(config.COOKIE_NAME, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'strict',
    path: '/',
  });
  res.status(204).end();
});

router.get('/me', auth, (req, res) => res.json({ user: req.user }));

router.post('/forgot-password', limiter, async (req, res) => {
  const input = z
    .object({
      indexNumber: z.string().min(3),
      phoneLastFour: z.string().regex(/^\d{4}$/),
    })
    .parse(req.body);
  const [users] = await db.query<UserRow[]>(
    `SELECT * FROM users WHERE index_number=? AND RIGHT(phone_number,4)=? LIMIT 1`,
    [input.indexNumber, input.phoneLastFour],
  );
  if (users[0]) {
    const token = randomToken(),
      otp = randomOtp(),
      otpHash = await argon2.hash(otp);
    await db.execute(
      `UPDATE password_tokens SET used_at=UTC_TIMESTAMP() WHERE user_id=? AND purpose='RESET' AND used_at IS NULL`,
      [users[0].id],
    );
    await db.execute(
      `INSERT INTO password_tokens (user_id,purpose,token_hash,otp_hash,expires_at) VALUES (?,'RESET',?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE))`,
      [users[0].id, sha256(token), otpHash],
    );
    void sendSms(
      users[0].id,
      users[0].phone_number,
      `College Election Portal password reset OTP: ${otp}. It expires in 15 minutes.`,
      'PASSWORD_RESET',
    );
  }
  res.json({
    message:
      'If the information matches an eligible account, reset instructions will be sent.',
  });
});

router.post('/set-password', limiter, async (req, res) => {
  const input = z
    .object({
      token: z.string().min(32),
      otp: z.string().regex(/^\d{6}$/),
      password: z
        .string()
        .min(8)
        .regex(/[A-Z]/)
        .regex(/[a-z]/)
        .regex(/\d/)
        .regex(/[^A-Za-z0-9]/),
    })
    .parse(req.body);
  const [tokens] = await db.query<
    (RowDataPacket & {
      id: number;
      user_id: number;
      otp_hash: string;
      attempt_count: number;
    })[]
  >(
    `SELECT id,user_id,otp_hash,attempt_count FROM password_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>UTC_TIMESTAMP() LIMIT 1`,
    [sha256(input.token)],
  );
  const record = tokens[0];
  if (!record || record.attempt_count >= 5)
    throw new ApiError(
      400,
      'Invalid or expired setup request',
      'INVALID_TOKEN',
    );
  if (!(await argon2.verify(record.otp_hash, input.otp))) {
    await db.execute(
      `UPDATE password_tokens SET attempt_count=attempt_count+1 WHERE id=?`,
      [record.id],
    );
    throw new ApiError(400, 'Invalid verification code', 'INVALID_OTP');
  }
  const passwordHash = await argon2.hash(input.password, {
    type: argon2.argon2id,
  });
  await db.execute(
    `UPDATE users SET password_hash=?,password_setup_completed=TRUE,account_status='ACTIVE' WHERE id=?`,
    [passwordHash, record.user_id],
  );
  await db.execute(
    `UPDATE password_tokens SET used_at=UTC_TIMESTAMP() WHERE id=?`,
    [record.id],
  );
  res.json({ message: 'Password set successfully' });
});

export default router;
