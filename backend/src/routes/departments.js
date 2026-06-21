import express from 'express';
import {
  getAllDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment
} from '../controllers/departmentController.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authMiddleware, getAllDepartments);
router.post('/', authMiddleware, adminOnly, createDepartment);
router.put('/:id', authMiddleware, adminOnly, updateDepartment);
router.delete('/:id', authMiddleware, adminOnly, deleteDepartment);

export default router;
