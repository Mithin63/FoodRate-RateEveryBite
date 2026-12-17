import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: 'Invalid resource ID format' });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    res.status(409).json({ error: 'Duplicate record already exists' });
    return;
  }

  const message =
    err instanceof Error ? err.message : 'An unexpected error occurred';

  const status =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status?: number }).status === 'number'
      ? (err as { status: number }).status
      : 500;

  if (status >= 500) {
    console.error('[API Error]', err);
  }

  res.status(status).json({ error: message });
}
