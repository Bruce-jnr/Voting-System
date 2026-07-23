import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { config } from './config.js'
import type { AuthUser, Role } from './types.js'

export class ApiError extends Error {
  constructor(public status: number, message: string, public code = 'REQUEST_FAILED') { super(message) }
}

export function auth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[config.COOKIE_NAME]
  if (!token) return next(new ApiError(401, 'Authentication required', 'UNAUTHENTICATED'))
  try {
    req.user = jwt.verify(token, config.JWT_SECRET) as AuthUser
    next()
  } catch {
    next(new ApiError(401, 'Session expired', 'SESSION_EXPIRED'))
  }
}

export const roles = (...allowed: Role[]) => (req: Request, _res: Response, next: NextFunction) =>
  req.user && allowed.includes(req.user.role) ? next() : next(new ApiError(403, 'Insufficient permissions', 'FORBIDDEN'))

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ApiError) return res.status(error.status).json({ error: error.message, code: error.code })
  if (error instanceof Error && error.name === 'ZodError') return res.status(400).json({ error: 'Invalid request data', code: 'VALIDATION_ERROR' })
  console.error(error)
  res.status(500).json({ error: 'An unexpected server error occurred', code: 'INTERNAL_ERROR' })
}
