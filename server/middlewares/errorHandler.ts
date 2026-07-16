import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('[Error Centralized Handler]:', err);
  
  const statusCode = err.status || 500;
  const message = err.message || 'Ocorreu um erro interno no servidor.';
  
  res.status(statusCode).json({
    error: message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
}
