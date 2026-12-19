
import type { Request, Response, NextFunction } from 'express';
import lusca from 'lusca';

export const csrfErrorHandler = async(err: any, req: Request, res: Response, next: NextFunction) => {
  if (err && /csrf/i.test(err.message)) return res.sendStatus(403);
  next(err);
};

export const csrfProtection =  lusca.csrf({ header: 'x-csrf-token' })

