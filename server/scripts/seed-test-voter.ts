import argon2 from "argon2";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { db, transaction } from "../db.js";
import { randomVoterKey, sha256 } from "../utils.js";

const indexNumber = process.env.TEST_VOTER_INDEX || "TEST/VOTER/001";
const password = process.env.TEST_VOTER_PASSWORD;
if (!password || password.length < 8)
  throw new Error("Set TEST_VOTER_PASSWORD to at least 8 characters");

const result = await transaction(async (connection) => {
  const [admins] = await connection.query<RowDataPacket[]>(
    `SELECT id FROM users WHERE role='SUPER_ADMIN' ORDER BY id LIMIT 1`,
  );
  if (!admins[0]) throw new Error("Seed ADMIN001 first");
  const suffix = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const [election] = await connection.execute<ResultSetHeader>(
    `INSERT INTO elections(title,description,academic_year,start_at,close_at,timezone,status,created_by) VALUES (?,'Election-scoped voter test','2026/2027',DATE_SUB(UTC_TIMESTAMP(),INTERVAL 5 MINUTE),DATE_ADD(UTC_TIMESTAMP(),INTERVAL 2 HOUR),'Africa/Accra','OPEN',?)`,
    [`Voter Key Test ${suffix}`, admins[0].id],
  );
  const electionId = election.insertId;
  const voterKey = randomVoterKey();
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const [voter] = await connection.execute<ResultSetHeader>(
    `INSERT INTO voters(election_id,index_number,voter_key_hash,voter_key_hint,full_name,phone_number,email,password_hash,account_status,password_setup_completed) VALUES (?,?,?,?,?,'233999999991','test.voter@college.edu',?,'ACTIVE',TRUE)`,
    [
      electionId,
      indexNumber,
      sha256(voterKey),
      voterKey.slice(-6),
      "Test Voter",
      passwordHash,
    ],
  );
  const [category] = await connection.execute<ResultSetHeader>(
    `INSERT INTO categories(election_id,name,description,display_order,minimum_selections,maximum_selections,abstention_allowed) VALUES (?,'Test President','Choose one test candidate',1,1,1,TRUE)`,
    [electionId],
  );
  const [candidate] = await connection.execute<ResultSetHeader>(
    `INSERT INTO candidates(category_id,full_name,ballot_number,programme,level,slogan,display_order) VALUES (?,'Test Candidate',1,'System Verification','Test','A verified ballot',1)`,
    [category.insertId],
  );
  await connection.execute(
    `INSERT INTO voter_participation(voter_id) VALUES (?)`,
    [voter.insertId],
  );
  return {
    voterKey,
    voterId: voter.insertId,
    electionId,
    categoryId: category.insertId,
    candidateId: candidate.insertId,
  };
});
console.log(JSON.stringify({ indexNumber, ...result }));
await db.end();
