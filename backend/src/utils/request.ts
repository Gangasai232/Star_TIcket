import type { Request } from 'express';
import { BadRequestError } from './errors';

export function getParam(req: Request, key: string): string {
  const value = req.params[key];
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`Missing route parameter: ${key}`);
  }
  return value;
}
