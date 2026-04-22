import type { Request, Response, NextFunction } from 'express'
import type { ZodSchema, ZodError } from 'zod'
import { wrapErr } from '../shared/types.js'

/**
 * Express middleware factory: validates req.body against a Zod schema.
 * On failure, returns 400 with structured validation errors.
 */
export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      const details = (result.error as ZodError).issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }))
      res.status(400).json(wrapErr('VALIDATION_ERROR', '请求参数校验失败', details))
      return
    }
    // Replace body with parsed (coerced/defaulted) data
    req.body = result.data
    next()
  }
}
