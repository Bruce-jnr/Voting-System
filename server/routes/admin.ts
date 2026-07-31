import { Router } from "express";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import argon2 from "argon2";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import ExcelJS from "exceljs";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import { config } from "../config.js";
import { db, transaction } from "../db.js";
import { ApiError, auth, roles } from "../middleware.js";
import {
  audit,
  normalizePhone,
  randomOtp,
  randomToken,
  randomVoterKey,
  sha256,
} from "../utils.js";
import { sendSms } from "../services/sms.js";
import { evaluateElectionReadiness } from "../services/electionReadiness.js";

const router = Router();
router.use(auth, roles("ADMIN", "SUPER_ADMIN", "OFFICER"));
fs.mkdirSync(config.uploadDir, { recursive: true });
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: Math.max(config.MAX_FILE_SIZE, 10 * 1024 * 1024) },
});
const imageUpload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (_r, file, cb) =>
      cb(
        null,
        `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`,
      ),
  }),
  limits: { fileSize: config.MAX_FILE_SIZE },
  fileFilter: (_r, file, cb) =>
    cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)),
});

const electionSchema = z.object({
  title: z.string().min(3).max(190),
  description: z.string().max(5000).optional(),
  academicYear: z.string().min(4).max(32),
  startAt: z.coerce.date(),
  closeAt: z.coerce.date(),
  timezone: z.string().default("Africa/Accra"),
});
router.get("/dashboard", async (_req, res) => {
  const [elections] = await db.query<RowDataPacket[]>(
    `SELECT id,title,status,start_at startAt,close_at closeAt FROM elections ORDER BY FIELD(status,'OPEN','PAUSED','SCHEDULED','DRAFT','CLOSED','RESULTS_PUBLISHED','CANCELLED'),start_at DESC LIMIT 1`,
  );
  const election = elections[0] ?? null;
  const [voterRows] = await db.query<RowDataPacket[]>(
    `SELECT COUNT(*) total,COALESCE(SUM(account_status='ACTIVE'),0) active,COALESCE(SUM(password_setup_completed=TRUE),0) activated FROM voters`,
  );
  let votesCast = 0,
    eligible = 0;
  if (election) {
    const [participation] = await db.query<RowDataPacket[]>(
      `SELECT COUNT(v.id) eligible,COALESCE(SUM(vp.completed=TRUE),0) votesCast FROM voters v LEFT JOIN voter_participation vp ON vp.voter_id=v.id WHERE v.election_id=?`,
      [election.id],
    );
    votesCast = Number(participation[0]?.votesCast ?? 0);
    eligible = Number(participation[0]?.eligible ?? 0);
  }
  const [sms] = await db.query<RowDataPacket[]>(
    `SELECT COUNT(*) total,COALESCE(SUM(delivery_status IN ('SENT','DELIVERED')),0) delivered,COALESCE(SUM(delivery_status='PENDING'),0) pending,COALESCE(SUM(delivery_status IN ('FAILED','REJECTED')),0) failed FROM sms_logs`,
  );
  const [activity] = await db.query<RowDataPacket[]>(
    `SELECT a.id,a.action,a.entity_type entityType,a.created_at createdAt,u.full_name actor FROM audit_logs a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 8`,
  );
  res.json({
    election,
    voters: { ...voterRows[0], eligible },
    votesCast,
    turnout: eligible ? Number(((votesCast / eligible) * 100).toFixed(2)) : 0,
    sms: sms[0],
    activity,
  });
});
router.post("/elections", roles("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const v = electionSchema.parse(req.body);
  if (v.closeAt <= v.startAt)
    throw new ApiError(400, "Closing time must be after opening time");
  const [r] = await db.execute<ResultSetHeader>(
    `INSERT INTO elections(title,description,academic_year,start_at,close_at,timezone,created_by) VALUES (?,?,?,?,?,?,?)`,
    [
      v.title,
      v.description ?? null,
      v.academicYear,
      v.startAt,
      v.closeAt,
      v.timezone,
      req.user!.id,
    ],
  );
  await audit(req, "ELECTION_CREATED", "ELECTION", r.insertId, v);
  res.status(201).json({ id: r.insertId });
});
router.get("/elections", async (_req, res) => {
  const [r] = await db.query<RowDataPacket[]>(
    `SELECT id,title,description,academic_year academicYear,start_at startAt,close_at closeAt,timezone,status,results_published_at resultsPublishedAt FROM elections ORDER BY created_at DESC`,
  );
  res.json({ elections: r });
});
router.patch(
  "/elections/:id",
  roles("ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    const v = electionSchema.partial().parse(req.body);
    const allowed: Record<string, string> = {
      title: "title",
      description: "description",
      academicYear: "academic_year",
      startAt: "start_at",
      closeAt: "close_at",
      timezone: "timezone",
    };
    const entries = Object.entries(v);
    if (!entries.length) return res.status(204).end();
    await db.execute(
      `UPDATE elections SET ${entries.map(([k]) => `${allowed[k]}=?`).join(",")} WHERE id=?`,
      [...entries.map(([, x]) => x), req.params.id],
    );
    await audit(req, "ELECTION_UPDATED", "ELECTION", String(req.params.id), v);
    res.status(204).end();
  },
);
router.delete(
  "/elections/:id",
  roles("ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    const [e] = await db.query<RowDataPacket[]>(
      `SELECT status,(SELECT COUNT(*) FROM ballots WHERE election_id=elections.id) ballots FROM elections WHERE id=?`,
      [req.params.id],
    );
    if (!e[0]) throw new ApiError(404, "Election not found");
    if (!["DRAFT", "SCHEDULED", "CANCELLED", "CLOSED"].includes(e[0].status))
      throw new ApiError(
        409,
        "Open, paused, and published elections cannot be deleted",
      );
    if (e[0].status !== "CANCELLED" && Number(e[0].ballots) > 0)
      throw new ApiError(
        409,
        "Only a cancelled election may be deleted after ballots have been submitted",
      );
    await transaction(async (c) => {
      if (e[0].status === "CANCELLED") {
        await c.execute(
          `DELETE s FROM vote_selections s
           JOIN ballots b ON b.id=s.ballot_id
           WHERE b.election_id=?`,
          [req.params.id],
        );
        await c.execute(`DELETE FROM ballots WHERE election_id=?`, [
          req.params.id,
        ]);
      }
      await c.execute(
        `DELETE c FROM candidates c JOIN categories g ON g.id=c.category_id WHERE g.election_id=?`,
        [req.params.id],
      );
      const [legacyTables] = await c.query<RowDataPacket[]>(
        `SELECT COUNT(*) count FROM information_schema.TABLES
         WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='election_participation'`,
      );
      if (Number(legacyTables[0].count) > 0)
        await c.execute(
          `DELETE FROM election_participation WHERE election_id=?`,
          [req.params.id],
        );
      await c.execute(`DELETE FROM elections WHERE id=?`, [req.params.id]);
    });
    await audit(req, "ELECTION_DELETED", "ELECTION", String(req.params.id));
    res.status(204).end();
  },
);
router.get("/elections/:id/readiness", async (req, res) => {
  const report = await evaluateElectionReadiness(Number(req.params.id));
  await audit(req, "ELECTION_READINESS_TESTED", "ELECTION", req.params.id, {
    ready: report.ready,
    summary: report.summary,
  });
  res.json(report);
});

for (const [action, status] of Object.entries({
  schedule: "SCHEDULED",
  open: "OPEN",
  pause: "PAUSED",
  resume: "OPEN",
  close: "CLOSED",
  cancel: "CANCELLED",
  "publish-results": "RESULTS_PUBLISHED",
}))
  router.post(
    `/elections/:id/${action}`,
    roles("ADMIN", "SUPER_ADMIN"),
    async (req, res) => {
      if (action === "cancel") {
        z.object({ confirmation: z.literal("CANCEL") }).parse(req.body);
        const [current] = await db.query<RowDataPacket[]>(
          `SELECT status FROM elections WHERE id=? LIMIT 1`,
          [req.params.id],
        );
        if (!current[0]) throw new ApiError(404, "Election not found");
        if (
          !["DRAFT", "SCHEDULED", "OPEN", "PAUSED"].includes(
            current[0].status,
          )
        )
          throw new ApiError(
            409,
            "Only draft, scheduled, open, or paused elections may be cancelled",
          );
      }
      if (action === "open" || action === "resume") {
        const report = await evaluateElectionReadiness(Number(req.params.id));
        if (!report.ready) {
          const failures = report.checks
            .filter((check) => check.status === "FAIL")
            .map((check) => check.label)
            .join(", ");
          throw new ApiError(
            409,
            `Election readiness failed: ${failures}. Run the readiness test for details.`,
            "ELECTION_NOT_READY",
          );
        }
      }
      if (action === "publish-results")
        await db.execute(
          `UPDATE elections SET status=?,results_published_at=UTC_TIMESTAMP() WHERE id=?`,
          [status, req.params.id],
        );
      else
        await db.execute(`UPDATE elections SET status=? WHERE id=?`, [
          status,
          req.params.id,
        ]);
      await audit(
        req,
        `ELECTION_${action.toUpperCase().replace("-", "_")}`,
        "ELECTION",
        String(req.params.id),
      );
      res.json({ status });
    },
  );

router.post(
  "/elections/:electionId/categories",
  roles("ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    const v = z
      .object({
        name: z.string().min(2),
        description: z.string().optional(),
        displayOrder: z.number().int().min(0).default(0),
        minimumSelections: z.number().int().min(0).default(1),
        maximumSelections: z.number().int().min(1).default(1),
        abstentionAllowed: z.boolean().default(true),
      })
      .parse(req.body);
    const [r] = await db.execute<ResultSetHeader>(
      `INSERT INTO categories(election_id,name,description,display_order,minimum_selections,maximum_selections,abstention_allowed) VALUES (?,?,?,?,?,?,?)`,
      [
        req.params.electionId,
        v.name,
        v.description ?? null,
        v.displayOrder,
        v.minimumSelections,
        v.maximumSelections,
        v.abstentionAllowed,
      ],
    );
    await audit(req, "CATEGORY_CREATED", "CATEGORY", r.insertId, v);
    res.status(201).json({ id: r.insertId });
  },
);
router.get("/elections/:electionId/categories", async (req, res) => {
  const [r] = await db.query<RowDataPacket[]>(
    `SELECT * FROM categories WHERE election_id=? ORDER BY display_order,id`,
    [req.params.electionId],
  );
  res.json({ categories: r });
});
router.patch(
  "/categories/:id",
  roles("ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    const v = z
      .object({
        name: z.string().min(2).optional(),
        description: z.string().optional(),
        displayOrder: z.coerce.number().int().min(0).optional(),
        minimumSelections: z.coerce.number().int().min(0).optional(),
        maximumSelections: z.coerce.number().int().min(1).optional(),
        abstentionAllowed: z.coerce.boolean().optional(),
      })
      .parse(req.body);
    const [state] = await db.query<RowDataPacket[]>(
      `SELECT e.status,(SELECT COUNT(*) FROM ballots WHERE election_id=e.id) ballots FROM categories g JOIN elections e ON e.id=g.election_id WHERE g.id=?`,
      [req.params.id],
    );
    if (!state[0]) throw new ApiError(404, "Category not found");
    if (
      !["DRAFT", "SCHEDULED"].includes(state[0].status) ||
      Number(state[0].ballots) > 0
    )
      throw new ApiError(
        409,
        "Category changes are locked after voting begins",
      );
    const map: Record<string, string> = {
      name: "name",
      description: "description",
      displayOrder: "display_order",
      minimumSelections: "minimum_selections",
      maximumSelections: "maximum_selections",
      abstentionAllowed: "abstention_allowed",
    };
    const entries = Object.entries(v);
    if (entries.length)
      await db.execute(
        `UPDATE categories SET ${entries.map(([k]) => `${map[k]}=?`).join(",")} WHERE id=?`,
        [...entries.map(([, x]) => x), req.params.id],
      );
    await audit(req, "CATEGORY_UPDATED", "CATEGORY", String(req.params.id), v);
    res.status(204).end();
  },
);
router.delete(
  "/categories/:id",
  roles("ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    const [state] = await db.query<RowDataPacket[]>(
      `SELECT e.status,(SELECT COUNT(*) FROM ballots WHERE election_id=e.id) ballots FROM categories g JOIN elections e ON e.id=g.election_id WHERE g.id=?`,
      [req.params.id],
    );
    if (!state[0]) throw new ApiError(404, "Category not found");
    if (
      !["DRAFT", "SCHEDULED"].includes(state[0].status) ||
      Number(state[0].ballots) > 0
    )
      throw new ApiError(
        409,
        "Category deletion is locked after voting begins",
      );
    await transaction(async (c) => {
      await c.execute(`DELETE FROM candidates WHERE category_id=?`, [
        req.params.id,
      ]);
      await c.execute(`DELETE FROM categories WHERE id=?`, [req.params.id]);
    });
    await audit(req, "CATEGORY_DELETED", "CATEGORY", String(req.params.id));
    res.status(204).end();
  },
);

router.post(
  "/categories/:categoryId/candidates",
  roles("ADMIN", "SUPER_ADMIN"),
  imageUpload.single("photo"),
  async (req, res) => {
    const v = z
      .object({
        fullName: z.string().min(2),
        ballotNumber: z.coerce.number().int().positive(),
        programme: z.string().optional(),
        department: z.string().optional(),
        level: z.string().optional(),
        hall: z.string().optional(),
        biography: z.string().optional(),
        manifesto: z.string().optional(),
        slogan: z.string().optional(),
      })
      .parse(req.body);
    const photo = req.file ? `/uploads/${req.file.filename}` : null;
    const [r] = await db.execute<ResultSetHeader>(
      `INSERT INTO candidates(category_id,full_name,photo_url,ballot_number,programme,department,level,hall,biography,manifesto,slogan) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        req.params.categoryId,
        v.fullName,
        photo,
        v.ballotNumber,
        v.programme ?? null,
        v.department ?? null,
        v.level ?? null,
        v.hall ?? null,
        v.biography ?? null,
        v.manifesto ?? null,
        v.slogan ?? null,
      ],
    );
    await audit(req, "CANDIDATE_CREATED", "CANDIDATE", r.insertId);
    res.status(201).json({ id: r.insertId, photoUrl: photo });
  },
);
router.get("/categories/:categoryId/candidates", async (req, res) => {
  const [r] = await db.query<RowDataPacket[]>(
    `SELECT * FROM candidates WHERE category_id=? ORDER BY display_order,ballot_number`,
    [req.params.categoryId],
  );
  res.json({ candidates: r });
});
router.patch(
  "/candidates/:id",
  roles("ADMIN", "SUPER_ADMIN"),
  imageUpload.single("photo"),
  async (req, res) => {
    const v = z
      .object({
        fullName: z.string().min(2).optional(),
        ballotNumber: z.coerce.number().int().positive().optional(),
        programme: z.string().optional(),
        department: z.string().optional(),
        level: z.string().optional(),
        hall: z.string().optional(),
        biography: z.string().optional(),
        manifesto: z.string().optional(),
        slogan: z.string().optional(),
        status: z
          .enum(["ACTIVE", "INACTIVE", "WITHDRAWN", "DISQUALIFIED"])
          .optional(),
      })
      .parse(req.body);
    const [state] = await db.query<RowDataPacket[]>(
      `SELECT e.status,(SELECT COUNT(*) FROM ballots WHERE election_id=e.id) ballots FROM candidates c JOIN categories g ON g.id=c.category_id JOIN elections e ON e.id=g.election_id WHERE c.id=?`,
      [req.params.id],
    );
    if (!state[0]) throw new ApiError(404, "Candidate not found");
    if (
      !["DRAFT", "SCHEDULED"].includes(state[0].status) ||
      Number(state[0].ballots) > 0
    )
      throw new ApiError(
        409,
        "Candidate changes are locked after voting begins",
      );
    const map: Record<string, string> = {
      fullName: "full_name",
      ballotNumber: "ballot_number",
      programme: "programme",
      department: "department",
      level: "level",
      hall: "hall",
      biography: "biography",
      manifesto: "manifesto",
      slogan: "slogan",
      status: "status",
    };
    const entries = Object.entries(v);
    if (req.file) entries.push(["photoUrl", `/uploads/${req.file.filename}`]);
    map.photoUrl = "photo_url";
    if (entries.length)
      await db.execute(
        `UPDATE candidates SET ${entries.map(([k]) => `${map[k]}=?`).join(",")} WHERE id=?`,
        [...entries.map(([, x]) => x), req.params.id],
      );
    await audit(
      req,
      "CANDIDATE_UPDATED",
      "CANDIDATE",
      String(req.params.id),
      v,
    );
    res.status(204).end();
  },
);
router.delete(
  "/candidates/:id",
  roles("ADMIN", "SUPER_ADMIN"),
  async (req, res) => {
    const [state] = await db.query<RowDataPacket[]>(
      `SELECT e.status,(SELECT COUNT(*) FROM ballots WHERE election_id=e.id) ballots FROM candidates c JOIN categories g ON g.id=c.category_id JOIN elections e ON e.id=g.election_id WHERE c.id=?`,
      [req.params.id],
    );
    if (!state[0]) throw new ApiError(404, "Candidate not found");
    if (
      !["DRAFT", "SCHEDULED"].includes(state[0].status) ||
      Number(state[0].ballots) > 0
    )
      throw new ApiError(
        409,
        "Candidate deletion is locked after voting begins",
      );
    await db.execute(`DELETE FROM candidates WHERE id=?`, [req.params.id]);
    await audit(req, "CANDIDATE_DELETED", "CANDIDATE", String(req.params.id));
    res.status(204).end();
  },
);
for (const action of ["withdraw", "disqualify"] as const)
  router.post(
    `/candidates/:id/${action}`,
    roles("ADMIN", "SUPER_ADMIN"),
    async (req, res) => {
      const status = action === "withdraw" ? "WITHDRAWN" : "DISQUALIFIED";
      await db.execute(`UPDATE candidates SET status=? WHERE id=?`, [
        status,
        req.params.id,
      ]);
      await audit(
        req,
        `CANDIDATE_${status}`,
        "CANDIDATE",
        String(req.params.id),
        req.body,
      );
      res.json({ status });
    },
  );

router.post("/voters", async (req, res) => {
  const v = z
    .object({
      electionId: z.coerce.number().int().positive(),
      indexNumber: z.string().min(3),
      fullName: z.string().min(2),
      phoneNumber: z.string(),
    })
    .parse(req.body);
  const phone = normalizePhone(v.phoneNumber),
    voterKey = randomVoterKey(),
    token = randomToken(),
    otp = randomOtp();
  const [r] = await transaction(async (c) => {
    const [u] = await c.execute<ResultSetHeader>(
      `INSERT INTO voters(election_id,index_number,voter_key_hash,voter_key_hint,full_name,phone_number) VALUES (?,?,?,?,?,?)`,
      [
        v.electionId,
        v.indexNumber,
        sha256(voterKey),
        voterKey.slice(-6),
        v.fullName,
        phone,
      ],
    );
    await c.execute(
      `INSERT INTO voter_password_tokens(voter_id,purpose,token_hash,otp_hash,expires_at) VALUES (?,'SETUP',?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE))`,
      [u.insertId, sha256(token), await argon2.hash(otp)],
    );
    return [u] as const;
  });
  const sms = await sendSms(
    null,
    phone,
    `College Election Portal: ${v.fullName}, voter key ${voterKey}. Set your password at ${config.FRONTEND_URL}/setup-password/${token}. OTP: ${otp}.`,
    "PASSWORD_SETUP",
  );
  await audit(req, "VOTER_CREATED", "VOTER", r.insertId, {
    electionId: v.electionId,
    smsStatus: sms.status,
  });
  res.status(201).json({ id: r.insertId, voterKey, sms });
});
router.get("/voters", async (req, res) => {
  const q = z
    .object({
      electionId: z.coerce.number().int().positive(),
      search: z.string().optional(),
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().min(1).max(100).default(25),
    })
    .parse(req.query);
  const search = `%${q.search ?? ""}%`;
  const [count] = await db.query<RowDataPacket[]>(
    `SELECT COUNT(*) total FROM voters WHERE election_id=? AND (index_number LIKE ? OR full_name LIKE ?)`,
    [q.electionId, search, search],
  );
  const total = Number(count[0].total);
  const [items] = await db.query<RowDataPacket[]>(
    `SELECT id,index_number indexNumber,voter_key_hint voterKeyHint,full_name fullName,CONCAT('******',RIGHT(phone_number,4)) phoneNumber,account_status accountStatus,password_setup_completed passwordSetupCompleted,last_login_at lastLoginAt,created_at createdAt FROM voters WHERE election_id=? AND (index_number LIKE ? OR full_name LIKE ?) ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [q.electionId, search, search, q.limit, (q.page - 1) * q.limit],
  );
  res.json({
    voters: items,
    pagination: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    },
  });
});
router.patch("/voters/:id", roles("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const v = z
    .object({
      fullName: z.string().min(2).optional(),
      phoneNumber: z.string().optional(),
      accountStatus: z.enum(["PENDING", "ACTIVE", "DISABLED"]).optional(),
    })
    .parse(req.body);
  const fields: string[] = [],
    values: Array<string | number | boolean | Date | null> = [];
  if (v.fullName) {
    fields.push("full_name=?");
    values.push(v.fullName);
  }
  if (v.phoneNumber) {
    fields.push("phone_number=?");
    values.push(normalizePhone(v.phoneNumber));
  }
  if (v.accountStatus) {
    fields.push("account_status=?");
    values.push(v.accountStatus);
  }
  if (!fields.length) return res.status(204).end();
  values.push(String(req.params.id));
  await db.execute(`UPDATE voters SET ${fields.join(",")} WHERE id=?`, values);
  await audit(req, "VOTER_UPDATED", "VOTER", String(req.params.id), v);
  res.status(204).end();
});

router.post("/voters/import", upload.single("file"), async (req, res) => {
  if (!req.file) throw new ApiError(400, "A CSV or Excel file is required");
  const electionId = z.coerce
    .number()
    .int()
    .positive()
    .parse(req.body.electionId);
  const ext = path.extname(req.file.originalname).toLowerCase();
  let records: Record<string, unknown>[] = [];
  if (ext === ".csv")
    records = parse(req.file.buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  else if (ext === ".xlsx") {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(req.file.buffer as unknown as ArrayBuffer);
    const sheet = book.worksheets[0];
    if (sheet) {
      const headers: string[] = [];
      sheet.getRow(1).eachCell((cell, column) => {
        headers[column] = String(cell.text).trim();
      });
      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const record: Record<string, unknown> = {};
        headers.forEach((header, column) => {
          if (header) record[header] = row.getCell(column).text;
        });
        records.push(record);
      });
    }
  } else throw new ApiError(400, "Unsupported file format. Use CSV or XLSX.");
  if (!records.length) throw new ApiError(400, "The uploaded file is empty");
  const results = {
    total: records.length,
    successful: 0,
    rejected: 0,
    smsFailed: 0,
    errors: [] as { row: number; reason: string }[],
  };
  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    try {
      const indexNumber = String(
          row["Index Number"] ?? row.index_number ?? "",
        ).trim(),
        fullName = String(row["Full Name"] ?? row.full_name ?? "").trim(),
        phone = normalizePhone(
          String(row["Phone Number"] ?? row.phone_number ?? ""),
        );
      if (!indexNumber || !fullName)
        throw new Error("Missing index number or full name");
      const voterKey = randomVoterKey(),
        token = randomToken(),
        otp = randomOtp();
      const [u] = await db.execute<ResultSetHeader>(
        `INSERT INTO voters(election_id,index_number,voter_key_hash,voter_key_hint,full_name,phone_number) VALUES (?,?,?,?,?,?)`,
        [
          electionId,
          indexNumber,
          sha256(voterKey),
          voterKey.slice(-6),
          fullName,
          phone,
        ],
      );
      await db.execute(
        `INSERT INTO voter_password_tokens(voter_id,purpose,token_hash,otp_hash,expires_at) VALUES (?,'SETUP',?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE))`,
        [u.insertId, sha256(token), await argon2.hash(otp)],
      );
      const sms = await sendSms(
        null,
        phone,
        `College Election Portal: ${fullName}, voter key ${voterKey}. Set your password at ${config.FRONTEND_URL}/setup-password/${token}. OTP: ${otp}.`,
        "PASSWORD_SETUP",
      );
      if (sms.status === "FAILED") {
        results.smsFailed++;
        results.errors.push({
          row: i + 2,
          reason: `Voter imported but SMS failed: ${sms.reason}`,
        });
      }
      results.successful++;
    } catch (error) {
      results.rejected++;
      results.errors.push({
        row: i + 2,
        reason: error instanceof Error ? error.message : "Invalid record",
      });
    }
  }
  await audit(req, "VOTERS_IMPORTED", "VOTER", undefined, {
    file: req.file.originalname,
    ...results,
    errors: undefined,
  });
  res.status(201).json(results);
});

router.post("/voters/:id/resend-setup-sms", async (req, res) => {
  const [users] = await db.query<RowDataPacket[]>(
    `SELECT id,full_name,phone_number FROM voters WHERE id=?`,
    [req.params.id],
  );
  if (!users[0]) throw new ApiError(404, "Voter not found");
  const voterKey = randomVoterKey(),
    token = randomToken(),
    otp = randomOtp(),
    otpHash = await argon2.hash(otp);
  await transaction(async (c) => {
    await c.execute(
      `UPDATE voters SET voter_key_hash=?,voter_key_hint=? WHERE id=?`,
      [sha256(voterKey), voterKey.slice(-6), req.params.id],
    );
    await c.execute(
      `UPDATE voter_password_tokens SET used_at=UTC_TIMESTAMP() WHERE voter_id=? AND purpose='SETUP' AND used_at IS NULL`,
      [req.params.id],
    );
    await c.execute(
      `INSERT INTO voter_password_tokens(voter_id,purpose,token_hash,otp_hash,expires_at) VALUES (?,'SETUP',?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE))`,
      [req.params.id, sha256(token), otpHash],
    );
  });
  const result = await sendSms(
    null,
    users[0].phone_number,
    `College Election Portal: ${users[0].full_name}. Voter key: ${voterKey}. Setup OTP: ${otp}. Link: ${config.FRONTEND_URL}/setup-password/${token}. Expires in 15 minutes.`,
    "PASSWORD_SETUP",
  );
  await audit(req, "PASSWORD_SETUP_SMS_RESENT", "VOTER", req.params.id, {
    smsStatus: result.status,
    voterKeyRotated: true,
  });
  res.json({ ...result, voterKey });
});

router.get("/elections/:id/statistics", async (req, res) => {
  const [e] = await db.query<RowDataPacket[]>(
    `SELECT e.id,e.title,e.status,e.start_at startAt,e.close_at closeAt,(SELECT COUNT(*) FROM voters WHERE election_id=e.id AND account_status='ACTIVE') registeredVoters,(SELECT COUNT(*) FROM voters WHERE election_id=e.id) eligibleVoters,(SELECT COUNT(*) FROM voter_participation vp JOIN voters vv ON vv.id=vp.voter_id WHERE vv.election_id=e.id AND vp.completed=TRUE) votesCast FROM elections e WHERE e.id=?`,
    [req.params.id],
  );
  if (!e[0]) throw new ApiError(404, "Election not found");
  const stats = e[0];
  stats.turnout = stats.eligibleVoters
    ? Number(((stats.votesCast / stats.eligibleVoters) * 100).toFixed(2))
    : 0;
  res.json({ statistics: stats });
});
router.get("/elections/:id/results", async (req, res) => {
  const [e] = await db.query<RowDataPacket[]>(
    `SELECT status FROM elections WHERE id=?`,
    [req.params.id],
  );
  if (!e[0]) throw new ApiError(404, "Election not found");
  const [r] = await db.query<RowDataPacket[]>(
    `SELECT g.id categoryId,g.name category,c.id candidateId,c.full_name candidate,COUNT(b.id) votes FROM categories g JOIN candidates c ON c.category_id=g.id LEFT JOIN vote_selections v ON v.candidate_id=c.id LEFT JOIN ballots b ON b.id=v.ballot_id AND b.status='VALID' WHERE g.election_id=? GROUP BY g.id,g.name,c.id,c.full_name ORDER BY g.display_order,votes DESC`,
    [req.params.id],
  );
  res.json({ results: r });
});
router.get("/audit-logs", roles("ADMIN", "SUPER_ADMIN"), async (req, res) => {
  const q = z
    .object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().min(1).max(100).default(25),
    })
    .parse(req.query);
  const [count] = await db.query<RowDataPacket[]>(
    `SELECT COUNT(*) total FROM audit_logs`,
  );
  const total = Number(count[0].total);
  const [r] = await db.query<RowDataPacket[]>(
    `SELECT a.id,a.action,a.entity_type entityType,a.entity_id entityId,a.ip_address ipAddress,a.created_at createdAt,u.full_name actor FROM audit_logs a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
    [q.limit, (q.page - 1) * q.limit],
  );
  res.json({
    logs: r,
    pagination: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    },
  });
});
router.get("/sms-logs", async (req, res) => {
  const q = z
    .object({
      status: z
        .enum(["PENDING", "SENT", "DELIVERED", "FAILED", "REJECTED"])
        .optional(),
    })
    .parse(req.query);
  const params: unknown[] = [];
  let where = "";
  if (q.status) {
    where = "WHERE s.delivery_status=?";
    params.push(q.status);
  }
  const [r] = await db.query<RowDataPacket[]>(
    `SELECT s.id,s.message_type messageType,s.delivery_status status,s.provider_message_id providerMessageId,s.failure_reason failureReason,s.sent_at sentAt,s.created_at createdAt,CONCAT('******',RIGHT(s.phone_number,4)) phoneNumber,u.index_number indexNumber,u.full_name voterName FROM sms_logs s LEFT JOIN users u ON u.id=s.user_id ${where} ORDER BY s.created_at DESC LIMIT 300`,
    params,
  );
  res.json({ logs: r });
});

export default router;
