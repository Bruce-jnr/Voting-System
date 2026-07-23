import argon2 from 'argon2'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import { db, transaction } from '../db.js'

const indexNumber = process.env.TEST_VOTER_INDEX || 'TEST/VOTER/001'
const password = process.env.TEST_VOTER_PASSWORD
if (!password || password.length < 8) {
  throw new Error('Set TEST_VOTER_PASSWORD to at least 8 characters')
}

const result = await transaction(async connection => {
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id })
  await connection.execute(
    `INSERT INTO users
      (index_number, full_name, phone_number, email, password_hash, role, account_status, password_setup_completed)
     VALUES (?, 'Test Voter', '233999999991', 'test.voter@college.edu', ?, 'VOTER', 'ACTIVE', TRUE)
     ON DUPLICATE KEY UPDATE
       full_name=VALUES(full_name), password_hash=VALUES(password_hash),
       role='VOTER', account_status='ACTIVE', password_setup_completed=TRUE,
       failed_login_attempts=0, locked_until=NULL`,
    [indexNumber, passwordHash]
  )
  const [users] = await connection.query<RowDataPacket[]>(
    `SELECT id FROM users WHERE index_number=?`, [indexNumber]
  )
  const voterId = Number(users[0].id)

  const [admins] = await connection.query<RowDataPacket[]>(
    `SELECT id FROM users WHERE role='SUPER_ADMIN' ORDER BY id LIMIT 1`
  )
  if (!admins[0]) throw new Error('Seed ADMIN001 before creating the voter fixture')

  const suffix = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
  const [election] = await connection.execute<ResultSetHeader>(
    `INSERT INTO elections
      (title, description, academic_year, start_at, close_at, timezone, status, created_by)
     VALUES (?, 'Automated end-to-end voter test fixture', '2026/2027',
       DATE_SUB(UTC_TIMESTAMP(), INTERVAL 5 MINUTE),
       DATE_ADD(UTC_TIMESTAMP(), INTERVAL 2 HOUR),
       'Africa/Accra', 'OPEN', ?)`,
    [`Voter Flow Test ${suffix}`, admins[0].id]
  )
  const electionId = election.insertId

  const [category] = await connection.execute<ResultSetHeader>(
    `INSERT INTO categories
      (election_id, name, description, display_order, minimum_selections, maximum_selections, abstention_allowed)
     VALUES (?, 'Test President', 'Choose one test candidate', 1, 1, 1, TRUE)`,
    [electionId]
  )
  const categoryId = category.insertId
  const [candidate] = await connection.execute<ResultSetHeader>(
    `INSERT INTO candidates
      (category_id, full_name, ballot_number, programme, level, slogan, display_order)
     VALUES (?, 'Test Candidate', 1, 'System Verification', 'Test', 'A verified ballot', 1)`,
    [categoryId]
  )
  await connection.execute(
    `INSERT INTO election_participation (election_id, voter_id, eligible)
     VALUES (?, ?, TRUE)`,
    [electionId, voterId]
  )
  return { voterId, electionId, categoryId, candidateId: candidate.insertId }
})

console.log(JSON.stringify({ indexNumber, ...result }))
await db.end()
