import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';

export const getAllEmployees = async (req, res, next) => {
  try {
    const employees = await User.find({ vaiTro: 'user' })
      .populate('phongBanId', 'tenPhongBan')
      .select('-matKhau');
    
    res.json({
      success: true,
      employees
    });
  } catch (error) {
    next(error);
  }
};

export const createEmployee = async (req, res, next) => {
  try {
    const { hoTen, tenDangNhap, matKhau, email, sdt, phongBanId } = req.body;

    if (!hoTen || !tenDangNhap || !matKhau) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ thông tin bắt buộc'
      });
    }

    const employee = await User.create({
      hoTen,
      tenDangNhap,
      matKhau,
      email,
      sdt,
      phongBanId,
      vaiTro: 'user'
    });

    // Record in audit log
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: `Tạo tài khoản nhân viên: ${hoTen}`,
      loaiHoatDong: 'create',
      diaChiIP: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Tạo nhân viên thành công',
      employee: {
        _id: employee._id,
        hoTen: employee.hoTen,
        tenDangNhap: employee.tenDangNhap,
        email: employee.email,
        sdt: employee.sdt,
        phongBanId: employee.phongBanId
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Don't allow direct password updates via this endpoint
    if (updates.matKhau) {
      delete updates.matKhau;
    }

    const employee = await User.findByIdAndUpdate(
      id,
      { ...updates, ngayCapNhat: new Date() },
      { new: true, runValidators: true }
    ).populate('phongBanId', 'tenPhongBan');

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Nhân viên không tồn tại'
      });
    }

    // Record in audit log
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: `Cập nhật thông tin nhân viên: ${employee.hoTen}`,
      loaiHoatDong: 'update',
      diaChiIP: req.ip
    });

    res.json({
      success: true,
      message: 'Cập nhật nhân viên thành công',
      employee
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const employee = await User.findByIdAndDelete(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Nhân viên không tồn tại'
      });
    }

    // Record in audit log
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: `Xóa nhân viên: ${employee.hoTen}`,
      loaiHoatDong: 'delete',
      diaChiIP: req.ip
    });

    res.json({
      success: true,
      message: 'Xóa nhân viên thành công'
    });
  } catch (error) {
    next(error);
  }
};
