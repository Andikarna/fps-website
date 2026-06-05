import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MatchStatsValidator } from '../domain/entities.js';
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secure-jwt-secret-key-12345';
export class AuthService {
    static async register(username, passwordPlain) {
        if (username.length < 3 || passwordPlain.length < 6) {
            throw new Error('Invalid username (min 3 chars) or password (min 6 chars)');
        }
        const existing = await prisma.player.findUnique({ where: { username } });
        if (existing) {
            throw new Error('Username already exists');
        }
        const passwordHash = await bcrypt.hash(passwordPlain, 10);
        const player = await prisma.player.create({
            data: {
                username,
                passwordHash,
                statistics: { create: {} },
                loadout: { create: {} }
            }
        });
        const token = jwt.sign({ id: player.id, username: player.username }, JWT_SECRET, { expiresIn: '7d' });
        return { token, player: { id: player.id, username: player.username } };
    }
    static async login(username, passwordPlain) {
        const player = await prisma.player.findUnique({
            where: { username },
            include: { statistics: true, loadout: true }
        });
        if (!player) {
            throw new Error('Invalid credentials');
        }
        const matches = await bcrypt.compare(passwordPlain, player.passwordHash);
        if (!matches) {
            throw new Error('Invalid credentials');
        }
        const token = jwt.sign({ id: player.id, username: player.username }, JWT_SECRET, { expiresIn: '7d' });
        return {
            token,
            player: {
                id: player.id,
                username: player.username,
                statistics: player.statistics,
                loadout: player.loadout
            }
        };
    }
}
export class GameService {
    static async submitMatch(playerId, stats) {
        if (!MatchStatsValidator.validate(stats.kills, stats.headshots, stats.accuracy)) {
            throw new Error('Security alert: Suspicious stats detected');
        }
        const currentStats = await prisma.statistics.findUnique({ where: { playerId } });
        if (!currentStats)
            throw new Error('Player statistics profile not found');
        const totalMatches = currentStats.totalMatches + 1;
        const newKills = currentStats.kills + stats.kills;
        const newDeaths = currentStats.deaths + (stats.won ? 0 : 1);
        const newHeadshots = currentStats.headshots + stats.headshots;
        // Weighted average accuracy
        const avgAccuracy = Math.round(((currentStats.accuracyPercentage * currentStats.totalMatches) + stats.accuracy) / totalMatches);
        return prisma.statistics.update({
            where: { playerId },
            data: {
                totalMatches,
                kills: newKills,
                deaths: newDeaths,
                headshots: newHeadshots,
                accuracyPercentage: avgAccuracy
            }
        });
    }
    static async updateLoadout(playerId, loadout) {
        return prisma.loadout.update({
            where: { playerId },
            data: {
                primaryWeaponId: loadout.primaryWeaponId,
                secondaryWeaponId: loadout.secondaryWeaponId,
                primaryAttachments: JSON.stringify(loadout.primaryAttachments || []),
                secondaryAttachments: JSON.stringify(loadout.secondaryAttachments || [])
            }
        });
    }
    static async getLeaderboard() {
        return prisma.statistics.findMany({
            take: 10,
            orderBy: { kills: 'desc' },
            include: {
                player: {
                    select: { username: true }
                }
            }
        });
    }
    static async getProfile(playerId) {
        return prisma.player.findUnique({
            where: { id: playerId },
            select: {
                id: true,
                username: true,
                statistics: true,
                loadout: true
            }
        });
    }
}
