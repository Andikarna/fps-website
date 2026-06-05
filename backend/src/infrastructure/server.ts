import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { AuthService, GameService } from '../application/services.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secure-jwt-secret-key-12345';

export interface AuthenticatedRequest extends Request {
  player?: {
    id: string;
    username: string;
  };
}

// Auth middleware
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization token required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; username: string };
    req.player = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function createServer() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'UP' });
  });

  // Auth routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { username, password } = req.body;
      const result = await AuthService.register(username, password);
      res.status(201).json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      const result = await AuthService.login(username, password);
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // Leaderboard
  app.get('/api/leaderboard', async (_req, res) => {
    try {
      const leaderboard = await GameService.getLeaderboard();
      res.json(leaderboard);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Profile
  app.get('/api/player/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const profile = await GameService.getProfile(req.player!.id);
      res.json(profile);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Submit match stats
  app.post('/api/player/match', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { kills, headshots, accuracy, won } = req.body;
      const newStats = await GameService.submitMatch(req.player!.id, { kills, headshots, accuracy, won });
      res.json(newStats);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // Update loadout
  app.put('/api/player/loadout', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { primaryWeaponId, secondaryWeaponId, primaryAttachments, secondaryAttachments } = req.body;
      const newLoadout = await GameService.updateLoadout(req.player!.id, {
        primaryWeaponId,
        secondaryWeaponId,
        primaryAttachments,
        secondaryAttachments
      });
      res.json(newLoadout);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // Error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong on the server' });
  });

  return app;
}
