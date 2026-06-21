import Department from '../models/Department.js';
import AuditLog from '../models/AuditLog.js';

export const getAllDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find()
      .populate('truongPhong', 'hoTen email');
    
    res.json({
      success: true,
      departments
    });
  } catch (error) {
    next(error);
  }
};

export const createDepartment = async (req, res, next) => {
  try {
    const { tenPhongBan, moTa, truongPhong } = req.body;

    if (!tenPhongBan) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên phòng ban'
      });
    }

    const department = await Department.create({
      tenPhongBan,
      moTa,
      truongPhong
    });

    // Record in audit log
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: `Tạo phòng ban: ${tenPhongBan}`,
      loaiHoatDong: 'create',
      diaChiIP: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Tạo phòng ban thành công',
      department
    });
  } catch (error) {
    next(error);
  }
};

export const updateDepartment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const department = await Department.findByIdAndUpdate(
      id,
      { ...updates, ngayCapNhat: new Date() },
      { new: true, runValidators: true }
    ).populate('truongPhong', 'hoTen email');

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Phòng ban không tồn tại'
      });
    }

    // Record in audit log
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: `Cập nhật phòng ban: ${department.tenPhongBan}`,
      loaiHoatDong: 'update',
      diaChiIP: req.ip
    });

    res.json({
      success: true,
      message: 'Cập nhật phòng ban thành công',
      department
    });
  } catch (error) {
    next(error);
  }
};

export const deleteDepartment = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const department = await Department.findByIdAndDelete(id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Phòng ban không tồn tại'
      });
    }

    // Record in audit log
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: `Xóa phòng ban: ${department.tenPhongBan}`,
      loaiHoatDong: 'delete',
      diaChiIP: req.ip
    });

    res.json({
      success: true,
      message: 'Xóa phòng ban thành công'
    });
  } catch (error) {
    next(error);
  }
};
