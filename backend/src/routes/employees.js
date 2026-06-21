import express from 'express';
import {
  getAllEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee
} from '../controllers/employeeController.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authMiddleware, getAllEmployees);
router.post('/', authMiddleware, adminOnly, createEmployee);
router.put('/:id', authMiddleware, adminOnly, updateEmployee);
router.delete('/:id', authMiddleware, adminOnly, deleteEmployee);

export default router;
