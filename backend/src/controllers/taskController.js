import Task from '../models/Task.js';
import TaskStatusHistory from '../models/TaskStatusHistory.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';

export const getAllTasks = async (req, res, next) => {
  try {
    const { trangThai, uuTien, phongBanId, nguoiThucHien } = req.query;
    let filter = {};

    if (trangThai) filter.trangThai = trangThai;
    if (uuTien) filter.uuTien = uuTien;
    if (phongBanId) filter.phongBan = phongBanId;
    if (nguoiThucHien) filter.nguoiThucHien = nguoiThucHien;

    const tasks = await Task.find(filter)
      .populate('nguoiGiao', 'hoTen email')
      .populate('nguoiThucHien', 'hoTen email')
      .populate('phongBan', 'tenPhongBan')
      .sort({ ngayTao: -1 });

    res.json({
      success: true,
      tasks
    });
  } catch (error) {
    next(error);
  }
};

export const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('nguoiGiao', 'hoTen email')
      .populate('nguoiThucHien', 'hoTen email')
      .populate('phongBan', 'tenPhongBan');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Công việc không tồn tại'
      });
    }

    res.json({
      success: true,
      task
    });
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const { tenCongViec, moTa, uuTien, hanHoanThanh, phongBan } = req.body;

    if (!tenCongViec) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên công việc'
      });
    }

    const task = await Task.create({
      tenCongViec,
      moTa,
      uuTien,
      hanHoanThanh,
      phongBan,
      nguoiGiao: req.user.userId,
      trangThai: 'new'
    });

    // Record in audit log
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: `Tạo công việc: ${tenCongViec}`,
      loaiHoatDong: 'create',
      diaChiIP: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Tạo công việc thành công',
      task
    });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const task = await Task.findByIdAndUpdate(
      id,
      { ...updates, ngayCapNhat: new Date() },
      { new: true, runValidators: true }
    ).populate('nguoiGiao nguoiThucHien phongBan');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Công việc không tồn tại'
      });
    }

    // Record in audit log
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: `Cập nhật công việc: ${task.tenCongViec}`,
      loaiHoatDong: 'update',
      diaChiIP: req.ip
    });

    res.json({
      success: true,
      message: 'Cập nhật công việc thành công',
      task
    });
  } catch (error) {
    next(error);
  }
};

export const updateTaskStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { trangThaiMoi, lyDo } = req.body;

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Công việc không tồn tại'
      });
    }

    const trangThaiCu = task.trangThai;
    task.trangThai = trangThaiMoi;
    task.ngayCapNhat = new Date();
    await task.save();

    // Record status change history
    await TaskStatusHistory.create({
      congViecId: task._id,
      trangThaiCu,
      trangThaiMoi,
      nguoiCapNhat: req.user.userId,
      lyDo
    });

    // Send notification
    if (task.nguoiThucHien) {
      await Notification.create({
        nguoiNhan: task.nguoiThucHien,
        tieu_de: 'Cập nhật trạng thái công việc',
        noi_dung: `Công việc "${task.tenCongViec}" đã được cập nhật thành "${trangThaiMoi}"`,
        loai: 'task',
        liQuanTu: task._id
      });
    }

    res.json({
      success: true,
      message: 'Cập nhật trạng thái thành công',
      task
    });
  } catch (error) {
    next(error);
  }
};

export const assignTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nguoiThucHien } = req.body;

    const task = await Task.findByIdAndUpdate(
      id,
      {
        nguoiThucHien,
        trangThai: 'assigned',
        ngayCapNhat: new Date()
      },
      { new: true }
    ).populate('nguoiGiao nguoiThucHien phongBan');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Công việc không tồn tại'
      });
    }

    // Send notification
    await Notification.create({
      nguoiNhan: nguoiThucHien,
      tieu_de: 'Công việc mới được giao',
      noi_dung: `Bạn được giao công việc: "${task.tenCongViec}"`,
      loai: 'task',
      liQuanTu: task._id
    });

    res.json({
      success: true,
      message: 'Phân công công việc thành công',
      task
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const task = await Task.findByIdAndDelete(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Công việc không tồn tại'
      });
    }

    // Record in audit log
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: `Xóa công việc: ${task.tenCongViec}`,
      loaiHoatDong: 'delete',
      diaChiIP: req.ip
    });

    res.json({
      success: true,
      message: 'Xóa công việc thành công'
    });
  } catch (error) {
    next(error);
  }
};
