import express from 'express';
import {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  assignTask,
  deleteTask
} from '../controllers/taskController.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authMiddleware, getAllTasks);
router.get('/:id', authMiddleware, getTaskById);
router.post('/', authMiddleware, adminOnly, createTask);
router.put('/:id', authMiddleware, updateTask);
router.patch('/:id/status', authMiddleware, updateTaskStatus);
router.patch('/:id/assign', authMiddleware, adminOnly, assignTask);
router.delete('/:id', authMiddleware, adminOnly, deleteTask);

export default router;
