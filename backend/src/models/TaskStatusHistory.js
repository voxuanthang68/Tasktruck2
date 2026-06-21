import mongoose from 'mongoose';

const TaskStatusHistorySchema = new mongoose.Schema({
  congViecId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true
  },
  trangThaiCu: String,
  trangThaiMoi: String,
  nguoiCapNhat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lyDo: {
    type: String,
    default: ''
  },
  ngayCapNhat: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

export default mongoose.model('TaskStatusHistory', TaskStatusHistorySchema);
