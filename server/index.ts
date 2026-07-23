import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'
import { db } from './db.js'
import { errorHandler } from './middleware.js'
import authRoutes from './routes/auth.js'
import voterRoutes from './routes/voter.js'
import adminRoutes from './routes/admin.js'

const app=express()
app.set('trust proxy',1)
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}))
app.use(cors({origin:config.FRONTEND_URL,credentials:true,methods:['GET','POST','PATCH','DELETE']}))
app.use(express.json({limit:'1mb'}))
app.use(express.urlencoded({extended:false,limit:'1mb'}))
app.use(cookieParser())
app.use('/api',rateLimit({windowMs:60_000,limit:240,standardHeaders:true,legacyHeaders:false}))
app.use('/uploads',express.static(config.uploadDir,{fallthrough:false,maxAge:'7d',immutable:true}))
app.get('/api/health',async(_req,res)=>{await db.query('SELECT 1');res.json({status:'ok',time:new Date().toISOString()})})
app.use('/api/auth',authRoutes)
app.use('/api/voter',voterRoutes)
app.use('/api/admin',adminRoutes)

const currentDir=path.dirname(fileURLToPath(import.meta.url))
const distDir=path.resolve(currentDir,'../dist')
if(config.isProduction){
  app.use(express.static(distDir))
  app.get('*',(_req,res)=>res.sendFile(path.join(distDir,'index.html')))
}
app.use(errorHandler)

app.listen(config.PORT,()=>console.log(`Election API listening on port ${config.PORT}`))
