import AuditLog from '../models/AuditLog.js';
import Task from '../models/Task.js';
import User from '../models/User.js';

export const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .populate('userId', 'hoTen email')
      .sort({ ngayTao: -1 })
      .limit(100);

    res.json({
      success: true,
      logs
    });
  } catch (error) {
    next(error);
  }
};

export const getStatistics = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments({ vaiTro: 'user' });
    const totalTasks = await Task.countDocuments();
    const completedTasks = await Task.countDocuments({ trangThai: 'done' });
    const overdueTasks = await Task.countDocuments({ trangThai: 'overdue' });
    
    // Tasks by status
    const tasksByStatus = await Task.aggregate([
      { $group: { _id: '$trangThai', count: { $sum: 1 } } }
    ]);

    // Tasks by priority
    const tasksByPriority = await Task.aggregate([
      { $group: { _id: '$uuTien', count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      statistics: {
        totalUsers,
        totalTasks,
        completedTasks,
        overdueTasks,
        tasksByStatus,
        tasksByPriority,
        completionRate: totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(2) : 0
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getUserStatistics = async (req, res, next) => {
  try {
    const { userId } = req.params;
    
    const assignedTasks = await Task.countDocuments({ nguoiThucHien: userId });
    const completedTasks = await Task.countDocuments({ 
      nguoiThucHien: userId, 
      trangThai: 'done' 
    });
    const inProgressTasks = await Task.countDocuments({ 
      nguoiThucHien: userId, 
      trangThai: 'doing' 
    });

    res.json({
      success: true,
      statistics: {
        assignedTasks,
        completedTasks,
        inProgressTasks,
        completionRate: assignedTasks > 0 ? ((completedTasks / assignedTasks) * 100).toFixed(2) : 0
      }
    });
  } catch (error) {
    next(error);
  }
};
