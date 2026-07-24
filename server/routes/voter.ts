import { Router } from 'express'
import { RowDataPacket } from 'mysql2'
import { z } from 'zod'
import { db, transaction } from '../db.js'
import { ApiError, auth, roles } from '../middleware.js'
import { receiptCode, uuid } from '../utils.js'

const router=Router()
router.use(auth,roles('VOTER'))

router.get('/elections/current',async(req,res)=>{
  const [items]=await db.query<RowDataPacket[]>(`SELECT e.id,e.title,e.description,e.academic_year academicYear,e.start_at startAt,e.close_at closeAt,e.timezone,e.status,
    vp.completed,vp.receipt_code receiptCode FROM voters v JOIN elections e ON e.id=v.election_id LEFT JOIN voter_participation vp ON vp.voter_id=v.id
    WHERE v.id=? AND e.id=? LIMIT 1`,[req.user!.id,req.user!.electionId])
  if(!items[0]) throw new ApiError(404,'No active election','NO_ELECTION')
  res.json({election:items[0]})
})

router.get('/elections/:electionId/ballot',async(req,res)=>{
  const electionId=z.coerce.number().int().positive().parse(req.params.electionId)
  if(electionId!==req.user!.electionId) throw new ApiError(403,'This voter key belongs to a different election')
  const [elections]=await db.query<RowDataPacket[]>(`SELECT id,title,description,start_at startAt,close_at closeAt,status FROM elections WHERE id=?`,[electionId])
  if(!elections[0]) throw new ApiError(404,'Election not found')
  const [categories]=await db.query<RowDataPacket[]>(`SELECT id,name title,description,display_order displayOrder,minimum_selections minimumSelections,maximum_selections maximumSelections,abstention_allowed abstentionAllowed FROM categories WHERE election_id=? AND status='ACTIVE' ORDER BY display_order,id`,[electionId])
  const [candidates]=await db.query<RowDataPacket[]>(`SELECT c.id,c.category_id categoryId,c.full_name name,c.photo_url photoUrl,c.ballot_number number,c.programme,c.department,c.level,c.slogan FROM candidates c JOIN categories g ON g.id=c.category_id WHERE g.election_id=? AND c.status='ACTIVE' ORDER BY g.display_order,c.display_order,c.ballot_number`,[electionId])
  res.json({election:elections[0],categories:categories.map(category=>({...category,candidates:candidates.filter(candidate=>candidate.categoryId===category.id)}))})
})

router.get('/elections/:electionId/participation',async(req,res)=>{
  if(Number(req.params.electionId)!==req.user!.electionId) throw new ApiError(403,'This voter key belongs to a different election')
  const [items]=await db.query<RowDataPacket[]>(`SELECT TRUE eligible,completed,completed_at completedAt,receipt_code receiptCode FROM voter_participation WHERE voter_id=?`,[req.user!.id])
  res.json({participation:items[0]??{eligible:true,completed:false}})
})

router.post('/elections/:electionId/vote',async(req,res)=>{
  const electionId=z.coerce.number().int().positive().parse(req.params.electionId)
  if(electionId!==req.user!.electionId) throw new ApiError(403,'This voter key belongs to a different election')
  const input=z.object({selections:z.array(z.object({categoryId:z.coerce.number().int().positive(),candidateIds:z.array(z.coerce.number().int().positive()).max(10),abstain:z.boolean().default(false)})).min(1).max(50)}).parse(req.body)
  const result=await transaction(async connection=>{
    const [elections]=await connection.query<RowDataPacket[]>(`SELECT * FROM elections WHERE id=? FOR UPDATE`,[electionId])
    const election=elections[0]
    if(!election) throw new ApiError(404,'Election not found')
    if(election.status!=='OPEN'||new Date(election.start_at)>new Date()||new Date(election.close_at)<=new Date()) throw new ApiError(409,'Election is not currently open','ELECTION_CLOSED')
    await connection.execute(`INSERT IGNORE INTO voter_participation(voter_id) VALUES (?)`,[req.user!.id])
    const [participations]=await connection.query<RowDataPacket[]>(`SELECT * FROM voter_participation WHERE voter_id=? FOR UPDATE`,[req.user!.id])
    const participation=participations[0]
    if(!participation) throw new ApiError(403,'Voter registration not found')
    if(participation.completed) throw new ApiError(409,'You have already voted in this election','ALREADY_VOTED')
    const [categories]=await connection.query<RowDataPacket[]>(`SELECT * FROM categories WHERE election_id=? AND status='ACTIVE' ORDER BY display_order`,[electionId])
    if(input.selections.length!==categories.length) throw new ApiError(400,'A selection is required for every category')
    for(const category of categories){
      const choice=input.selections.find(s=>s.categoryId===category.id)
      if(!choice) throw new ApiError(400,`Missing selection for ${category.name}`)
      if(choice.abstain){
        if(!category.abstention_allowed||choice.candidateIds.length) throw new ApiError(400,`Invalid abstention for ${category.name}`)
      }else{
        if(choice.candidateIds.length<category.minimum_selections||choice.candidateIds.length>category.maximum_selections) throw new ApiError(400,`Invalid number of selections for ${category.name}`)
        const [valid]=await connection.query<RowDataPacket[]>(`SELECT COUNT(*) count FROM candidates WHERE category_id=? AND status='ACTIVE' AND id IN (?)`,[category.id,choice.candidateIds])
        if(valid[0].count!==choice.candidateIds.length) throw new ApiError(400,`Invalid candidate in ${category.name}`)
      }
    }
    const ballotId=uuid(), anonymousCode=uuid(), receipt=receiptCode()
    await connection.execute(`INSERT INTO ballots(id,election_id,anonymous_ballot_code) VALUES (?,?,?)`,[ballotId,electionId,anonymousCode])
    for(const choice of input.selections){
      if(choice.abstain) await connection.execute(`INSERT INTO vote_selections(ballot_id,category_id,candidate_id,abstained) VALUES (?,?,NULL,TRUE)`,[ballotId,choice.categoryId])
      else for(const candidateId of choice.candidateIds) await connection.execute(`INSERT INTO vote_selections(ballot_id,category_id,candidate_id,abstained) VALUES (?,?,?,FALSE)`,[ballotId,choice.categoryId,candidateId])
    }
    await connection.execute(`UPDATE voter_participation SET completed=TRUE,completed_at=UTC_TIMESTAMP(),receipt_code=? WHERE id=?`,[receipt,participation.id])
    return {receiptCode:receipt,submittedAt:new Date().toISOString()}
  })
  res.status(201).json(result)
})

export default router
