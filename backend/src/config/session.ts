import jwt from 'jsonwebtoken';
import type { RequestHandler } from 'express';
import { config } from './environment.js';

export function verifySession(token: string) {
  const claims = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  if (typeof claims === 'string' || !claims.id || !claims.exp || !claims.email) {
    throw new Error('Invalid session');
  }
  return claims;
}

export const requireSession: RequestHandler = (req, res, next) => {
  try {
    const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    const claims = verifySession(token || '');
    if (claims.role === 'viewer' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      res.status(403).json({ detail: 'Read-only account' });
      return;
    }
    res.locals.session = claims;
  } catch {
    res.status(401).json({ detail: 'Please sign in again.' });
    return;
  }
  next();
};
