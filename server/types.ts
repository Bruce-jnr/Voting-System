import type { Request } from 'express'

export type Role = 'VOTER' | 'OFFICER' | 'ADMIN' | 'SUPER_ADMIN'
export type AuthUser = { id: number; indexNumber: string; fullName: string; role: Role; electionId?: number; electionTitle?: string }
export type AuthRequest = Request & { user?: AuthUser }

declare global {
  namespace Express {
    interface Request { user?: AuthUser }
  }
}
