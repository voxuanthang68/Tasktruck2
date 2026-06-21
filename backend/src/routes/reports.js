import express from 'express';
import {
  getAuditLogs,
  getStatistics,
  getUserStatistics
} from '../controllers/reportController.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/audit-logs', authMiddleware, adminOnly, getAuditLogs);
router.get('/statistics', authMiddleware, adminOnly, getStatistics);
router.get('/user-statistics/:userId', authMiddleware, getUserStatistics);

export default router;
