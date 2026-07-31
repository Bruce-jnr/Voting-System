import { RowDataPacket } from 'mysql2';
import { db } from '../db.js';
import { ApiError } from '../middleware.js';

export type ReadinessCheck = {
  key: string;
  label: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  message: string;
};

export async function evaluateElectionReadiness(electionId: number) {
  const [elections] = await db.query<RowDataPacket[]>(
    `SELECT id,title,status,start_at startAt,close_at closeAt
     FROM elections WHERE id=? LIMIT 1`,
    [electionId],
  );
  const election = elections[0];
  if (!election) throw new ApiError(404, 'Election not found');

  const [[categoryTotals], [categoryRows], [voterRows], [smsRows], [duplicateRows]] =
    await Promise.all([
      db.query<RowDataPacket[]>(
        `SELECT COUNT(*) total,
          COALESCE(SUM(status='ACTIVE'),0) active
         FROM categories WHERE election_id=?`,
        [electionId],
      ),
      db.query<RowDataPacket[]>(
        `SELECT g.id,g.name,g.minimum_selections minimumSelections,
          g.maximum_selections maximumSelections,
          COUNT(c.id) activeCandidates
         FROM categories g
         LEFT JOIN candidates c ON c.category_id=g.id AND c.status='ACTIVE'
         WHERE g.election_id=? AND g.status='ACTIVE'
         GROUP BY g.id,g.name,g.minimum_selections,g.maximum_selections
         ORDER BY g.display_order,g.id`,
        [electionId],
      ),
      db.query<RowDataPacket[]>(
        `SELECT COUNT(*) total,
          COALESCE(SUM(account_status='ACTIVE'),0) active,
          COALESCE(SUM(password_setup_completed=TRUE),0) activated
         FROM voters WHERE election_id=?`,
        [electionId],
      ),
      db.query<RowDataPacket[]>(
        `SELECT COUNT(*) total,
          COALESCE(SUM(s.delivery_status IN ('SENT','DELIVERED')),0) successful,
          COALESCE(SUM(s.delivery_status IN ('FAILED','REJECTED')),0) failed,
          COALESCE(SUM(s.id IS NULL OR s.delivery_status='PENDING'),0) pending
         FROM voters v
         LEFT JOIN sms_logs s ON s.id=(
           SELECT MAX(sl.id) FROM sms_logs sl
           WHERE sl.phone_number=v.phone_number
             AND sl.message_type IN ('PASSWORD_SETUP','PASSWORD_RESET')
         )
         WHERE v.election_id=?`,
        [electionId],
      ),
      db.query<RowDataPacket[]>(
        `SELECT COUNT(*) duplicateGroups FROM (
           SELECT c.category_id,c.ballot_number
           FROM candidates c
           JOIN categories g ON g.id=c.category_id
           WHERE g.election_id=? AND c.status='ACTIVE'
           GROUP BY c.category_id,c.ballot_number HAVING COUNT(*)>1
         ) duplicates`,
        [electionId],
      ),
    ]);

  const now = new Date();
  const startAt = new Date(election.startAt);
  const closeAt = new Date(election.closeAt);
  const categories = categoryRows as RowDataPacket[];
  const invalidCategories = categories.filter(
    (category) =>
      Number(category.activeCandidates) <
      Math.max(1, Number(category.maximumSelections)),
  );
  const voters = voterRows[0];
  const sms = smsRows[0];
  const checks: ReadinessCheck[] = [
    {
      key: 'election_window',
      label: 'Election dates',
      status:
        startAt < closeAt && closeAt > now && !Number.isNaN(startAt.getTime())
          ? 'PASS'
          : 'FAIL',
      message:
        startAt < closeAt && closeAt > now
          ? `Voting closes ${closeAt.toLocaleString()}.`
          : 'The closing time must be later than the opening time and still in the future.',
    },
    {
      key: 'categories',
      label: 'Active ballot categories',
      status: Number(categoryTotals[0].active) > 0 ? 'PASS' : 'FAIL',
      message: `${Number(categoryTotals[0].active)} active of ${Number(categoryTotals[0].total)} configured categories.`,
    },
    {
      key: 'candidates',
      label: 'Candidate coverage',
      status:
        categories.length > 0 && invalidCategories.length === 0
          ? 'PASS'
          : 'FAIL',
      message: invalidCategories.length
        ? `Insufficient active candidates in: ${invalidCategories.map((category) => category.name).join(', ')}.`
        : `${categories.reduce((sum, category) => sum + Number(category.activeCandidates), 0)} active candidates satisfy category limits.`,
    },
    {
      key: 'ballot_numbers',
      label: 'Unique ballot numbers',
      status: Number(duplicateRows[0].duplicateGroups) === 0 ? 'PASS' : 'FAIL',
      message:
        Number(duplicateRows[0].duplicateGroups) === 0
          ? 'No duplicate active ballot numbers were found within a category.'
          : 'Duplicate ballot numbers exist within one or more categories.',
    },
    {
      key: 'voters',
      label: 'Eligible voters',
      status: Number(voters.total) > 0 ? 'PASS' : 'FAIL',
      message: `${Number(voters.total)} voters are assigned to this election.`,
    },
    {
      key: 'activation',
      label: 'Voter account activation',
      status:
        Number(voters.total) > 0 && Number(voters.activated) === Number(voters.total)
          ? 'PASS'
          : 'WARN',
      message: `${Number(voters.activated)} of ${Number(voters.total)} voters have completed password setup.`,
    },
    {
      key: 'sms',
      label: 'Latest setup SMS delivery',
      status:
        Number(sms.total) === 0 || Number(sms.successful) === 0
          ? 'FAIL'
          : Number(sms.failed) > 0 || Number(sms.pending) > 0
            ? 'WARN'
            : 'PASS',
      message: `${Number(sms.successful)} successful, ${Number(sms.failed)} failed, ${Number(sms.pending)} pending or not sent.`,
    },
  ];

  return {
    election: {
      id: Number(election.id),
      title: String(election.title),
      status: String(election.status),
    },
    ready: !checks.some((check) => check.status === 'FAIL'),
    checkedAt: new Date().toISOString(),
    summary: {
      passed: checks.filter((check) => check.status === 'PASS').length,
      warnings: checks.filter((check) => check.status === 'WARN').length,
      failed: checks.filter((check) => check.status === 'FAIL').length,
    },
    checks,
  };
}
