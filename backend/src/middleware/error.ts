import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { MulterError } from 'multer';
import { ApiError } from '../utils/ApiError';
import { logger } from '../config/logger';

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `No route for ${req.method} ${req.path}`));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  let error: ApiError;
  if (err instanceof ApiError) error = err;
  else if (err instanceof MulterError) {
    error = new ApiError(400, 'UPLOAD_ERROR', err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller' : err.message);
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    error = ApiError.conflict('That value is already taken');
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    error = ApiError.notFound();
  } else if (err instanceof SyntaxError && 'body' in err) {
    error = ApiError.badRequest('Malformed JSON body');
  } else {
    logger.error({ err, path: req.path }, 'Unhandled error');
    error = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  }
  res.status(error.status).json({
    success: false,
    error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) },
  });
}
