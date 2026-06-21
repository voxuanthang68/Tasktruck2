import mongoose from 'mongoose';

const AuditLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  hoatDong: {
    type: String,
    required: true
  },
  chiBiet: {
    type: String
  },
  loaiHoatDong: {
    type: String,
    enum: ['create', 'update', 'delete', 'view', 'login', 'logout'],
    default: 'view'
  },
  diaChiIP: {
    type: String
  },
  ngayTao: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

export default mongoose.model('AuditLog', AuditLogSchema);
