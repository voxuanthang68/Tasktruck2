import User from '../models/User.js';
import { generateToken } from '../config/jwt.js';
import AuditLog from '../models/AuditLog.js';

export const login = async (req, res, next) => {
  try {
    const { tenDangNhap, matKhau } = req.body;

    if (!tenDangNhap || !matKhau) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên đăng nhập và mật khẩu'
      });
    }

    const user = await User.findOne({ tenDangNhap }).select('+matKhau');
    
    if (!user || !(await user.comparePassword(matKhau))) {
      return res.status(401).json({
        success: false,
        message: 'Tên đăng nhập hoặc mật khẩu không chính xác'
      });
    }

    // Record login in audit log
    await AuditLog.create({
      userId: user._id,
      hoatDong: `${user.hoTen} đã đăng nhập`,
      loaiHoatDong: 'login',
      diaChiIP: req.ip
    });

    const token = generateToken(user._id, user.vaiTro);
    
    user.matKhau = undefined;
    res.json({
      success: true,
      message: 'Đăng nhập thành công',
      token,
      user: {
        _id: user._id,
        hoTen: user.hoTen,
        tenDangNhap: user.tenDangNhap,
        email: user.email,
        vaiTro: user.vaiTro,
        phongBanId: user.phongBanId
      }
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res) => {
  try {
    await AuditLog.create({
      userId: req.user.userId,
      hoatDong: 'Người dùng đã đăng xuất',
      loaiHoatDong: 'logout',
      diaChiIP: req.ip
    });

    res.json({
      success: true,
      message: 'Đăng xuất thành công'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi đăng xuất'
    });
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate('phongBanId', 'tenPhongBan');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Người dùng không tồn tại'
      });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};
