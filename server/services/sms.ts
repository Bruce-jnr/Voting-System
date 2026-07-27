import { ResultSetHeader } from 'mysql2';
import { config } from '../config.js';
import { db } from '../db.js';

type SmsType =
  | 'PASSWORD_SETUP'
  | 'PASSWORD_RESET'
  | 'VOTE_CONFIRMATION'
  | 'ELECTION_NOTICE';

type ProviderPayload = {
  id?: unknown;
  message_id?: unknown;
  message?: unknown;
  data?: Array<{ id?: unknown }>;
};

function describeSmsError(error: unknown) {
  if (!(error instanceof Error)) return 'Unknown SMS error';
  const cause = error.cause as
    | { code?: string; message?: string; address?: string; port?: number }
    | undefined;
  const networkDetails = [
    cause?.code,
    cause?.message,
    cause?.address
      ? `${cause.address}${cause.port ? `:${cause.port}` : ''}`
      : undefined,
  ].filter(Boolean);
  return [error.message, ...networkDetails].join(' | ').slice(0, 500);
}

export async function sendSms(
  userId: number | null,
  phoneNumber: string,
  message: string,
  type: SmsType,
) {
  const [insert] = await db.execute<ResultSetHeader>(
    `INSERT INTO sms_logs (user_id, phone_number, message_type) VALUES (?, ?, ?)`,
    [userId, phoneNumber, type],
  );
  try {
    if (!config.ARKSEL_APIKEY)
      throw new Error('Arkesel API key is not configured');
    const response = await fetch(config.ARKESEL_BASE_URL, {
      method: 'POST',
      headers: {
        'api-key': config.ARKSEL_APIKEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: config.ARKSEL_SENDER_ID,
        message,
        recipients: [phoneNumber],
      }),
      signal: AbortSignal.timeout(12000),
    });
    const payload = (await response.json().catch(() => ({}))) as ProviderPayload;
    if (!response.ok) {
      const providerMessage =
        typeof payload.message === 'string'
          ? payload.message
          : JSON.stringify(payload).slice(0, 300);
      throw new Error(
        `Arkesel HTTP ${response.status}: ${providerMessage || response.statusText}`,
      );
    }
    const providerId = String(
      payload.data?.[0]?.id ?? payload.id ?? payload.message_id ?? '',
    );
    await db.execute(
      `UPDATE sms_logs SET delivery_status='SENT', provider_message_id=?, sent_at=UTC_TIMESTAMP() WHERE id=?`,
      [providerId || null, insert.insertId],
    );
    return { id: insert.insertId, status: 'SENT' };
  } catch (error) {
    const reason = describeSmsError(error);
    await db.execute(
      `UPDATE sms_logs SET delivery_status='FAILED', failure_reason=? WHERE id=?`,
      [reason, insert.insertId],
    );
    return { id: insert.insertId, status: 'FAILED', reason };
  }
}
