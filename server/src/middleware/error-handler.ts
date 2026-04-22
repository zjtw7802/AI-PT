import type { Request, Response, NextFunction } from 'express'
import { wrapErr } from '../shared/types.js'

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(wrapErr(err.code, err.message, err.details))
    return
  }

  // Multer file size error
  if (err.message?.includes('File too large')) {
    res.status(413).json(wrapErr('FILE_TOO_LARGE', '文件大小超出限制'))
    return
  }

  console.error('[UnhandledError]', err)
  res.status(500).json(wrapErr('INTERNAL_ERROR', '服务器内部错误'))
}
