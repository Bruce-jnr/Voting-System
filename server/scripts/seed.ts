import argon2 from 'argon2'
import { db } from '../db.js'

const password=process.env.SEED_ADMIN_PASSWORD
if(!password || password.length<12) throw new Error('Set SEED_ADMIN_PASSWORD to at least 12 characters')
const hash=await argon2.hash(password,{type:argon2.argon2id})
await db.execute(`INSERT INTO users(index_number,full_name,phone_number,email,password_hash,role,account_status,password_setup_completed)
VALUES ('ADMIN001','System Administrator','233000000000','admin@college.edu',?,'SUPER_ADMIN','ACTIVE',TRUE)
ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash),role='SUPER_ADMIN',account_status='ACTIVE',password_setup_completed=TRUE`,[hash])
console.log('Seed administrator ready: ADMIN001')
await db.end()
