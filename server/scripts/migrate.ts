import fs from 'node:fs/promises'
import path from 'node:path'
import mysql from 'mysql2/promise'
import { config } from '../config.js'

const root=await mysql.createConnection({host:config.DB_HOST,port:config.DB_PORT,user:config.DB_USER,password:config.DB_PASSWORD,multipleStatements:true})
await root.query(`CREATE DATABASE IF NOT EXISTS \`${config.DB_NAME.replace(/`/g,'')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
await root.end()
const connection=await mysql.createConnection({host:config.DB_HOST,port:config.DB_PORT,user:config.DB_USER,password:config.DB_PASSWORD,database:config.DB_NAME,multipleStatements:true})
const [objects]=await connection.query<mysql.RowDataPacket[]>(`SELECT TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME='voters'`,[config.DB_NAME])
if(objects[0]?.TABLE_TYPE==='VIEW') await connection.query(`DROP VIEW voters`)
await connection.query(await fs.readFile(path.resolve(process.cwd(),'server/schema.sql'),'utf8'))
await connection.end()
console.log(`Database ${config.DB_NAME} migrated successfully`)
