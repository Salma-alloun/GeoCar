import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;

    // Si pas de token, on laisse passer (pour les routes publiques)
    if (!authHeader) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next();
    }

    try {
      // On décode le token avec la même clé secrète que dans UsersModule
      const decoded = jwt.verify(token, 'GEOCAR_SECRET_KEY_2026');
      req['user'] = decoded; // On met les infos dans req.user
      next();
    } catch (error) {
      // Token invalide, on ne bloque pas ici (les Guards s'en occuperont)
      next();
    }
  }
}