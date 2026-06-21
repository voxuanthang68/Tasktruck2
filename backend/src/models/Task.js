import mongoose from 'mongoose';

const TaskSchema = new mongoose.Schema({
  tenCongViec: {
    type: String,
    required: [true, 'Vui lòng nhập tên công việc'],
    trim: true
  },
  moTa: {
    type: String,
    default: ''
  },
  trangThai: {
    type: String,
    enum: ['new', 'assigned', 'doing', 'confirm', 'done', 'overdue', 'cancelled', 'pending'],
    default: 'new'
  },
  uuTien: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  dienTichTienDo: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  hanHoanThanh: {
    type: Date
  },
  nguoiGiao: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  nguoiThucHien: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  phongBan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department'
  },
  ghiChu: {
    type: String,
    default: ''
  },
  filesDinh: [{
    url: String,
    tenFile: String
  }],
  ngayTao: {
    type: Date,
    default: Date.now
  },
  ngayCapNhat: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

export default mongoose.model('Task', TaskSchema);
