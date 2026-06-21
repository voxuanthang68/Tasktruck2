import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  hoTen: {
    type: String,
    required: [true, 'Vui lòng nhập họ và tên'],
    trim: true
  },
  tenDangNhap: {
    type: String,
    required: [true, 'Vui lòng nhập tên đăng nhập'],
    unique: true,
    trim: true,
    lowercase: true
  },
  matKhau: {
    type: String,
    required: [true, 'Vui lòng nhập mật khẩu'],
    minlength: 6,
    select: false // Don't return password by default
  },
  email: {
    type: String,
    lowercase: true,
    sparse: true
  },
  sdt: {
    type: String,
    default: ''
  },
  vaiTro: {
    type: String,
    enum: ['admin', 'user'],
    default: 'user'
  },
  phongBanId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department'
  },
  trangThai: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  ngayTao: {
    type: Date,
    default: Date.now
  },
  ngayCapNhat: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Hash password before saving
UserSchema.pre('save', async function(next) {
  if (!this.isModified('matKhau')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.matKhau = await bcrypt.hash(this.matKhau, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare passwords
UserSchema.methods.comparePassword = async function(inputPassword) {
  return await bcrypt.compare(inputPassword, this.matKhau);
};

export default mongoose.model('User', UserSchema);
