import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
  nguoiNhan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tieu_de: {
    type: String,
    required: true
  },
  noi_dung: {
    type: String,
    required: true
  },
  loai: {
    type: String,
    enum: ['task', 'message', 'system'],
    default: 'task'
  },
  liQuanTu: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  },
  daDoc: {
    type: Boolean,
    default: false
  },
  ngayTao: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

export default mongoose.model('Notification', NotificationSchema);
