import mongoose from 'mongoose';

const DepartmentSchema = new mongoose.Schema({
  tenPhongBan: {
    type: String,
    required: [true, 'Vui lòng nhập tên phòng ban'],
    trim: true
  },
  moTa: {
    type: String,
    default: ''
  },
  truongPhong: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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

export default mongoose.model('Department', DepartmentSchema);
