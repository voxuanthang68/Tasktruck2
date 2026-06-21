import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './src/models/User.js';
import Department from './src/models/Department.js';
import Task from './src/models/Task.js';

dotenv.config();

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Department.deleteMany({});
    await Task.deleteMany({});
    console.log('Cleared existing data');

    // Create Departments
    const departments = await Department.insertMany([
      { tenPhongBan: 'Phòng Nhân Sự', moTa: 'Quản lý nhân sự' },
      { tenPhongBan: 'Phòng IT', moTa: 'Phát triển công nghệ' },
      { tenPhongBan: 'Phòng Kinh Doanh', moTa: 'Quản lý kinh doanh' },
      { tenPhongBan: 'Phòng Kế Toán', moTa: 'Quản lý tài chính' }
    ]);
    console.log('Created departments');

    // Create Users
    const adminPassword = await bcrypt.hash('admin123', 10);
    const userPassword = await bcrypt.hash('user123', 10);

    const users = await User.insertMany([
      {
        hoTen: 'Nguyễn Admin',
        tenDangNhap: 'admin',
        matKhau: adminPassword,
        email: 'admin@unikom.vn',
        sdt: '0912345678',
        vaiTro: 'admin',
        phongBanId: departments[0]._id
      },
      {
        hoTen: 'Trần Văn A',
        tenDangNhap: 'user1',
        matKhau: userPassword,
        email: 'user1@unikom.vn',
        sdt: '0912345679',
        vaiTro: 'user',
        phongBanId: departments[1]._id
      },
      {
        hoTen: 'Phạm Văn B',
        tenDangNhap: 'user2',
        matKhau: userPassword,
        email: 'user2@unikom.vn',
        sdt: '0912345680',
        vaiTro: 'user',
        phongBanId: departments[1]._id
      },
      {
        hoTen: 'Lê Văn C',
        tenDangNhap: 'user3',
        matKhau: userPassword,
        email: 'user3@unikom.vn',
        sdt: '0912345681',
        vaiTro: 'user',
        phongBanId: departments[2]._id
      }
    ]);
    console.log('Created users');

    // Create Tasks
    const tasks = await Task.insertMany([
      {
        tenCongViec: 'Phát triển API quản lý công việc',
        moTa: 'Xây dựng các endpoint REST API cho hệ thống quản lý công việc',
        trangThai: 'doing',
        uuTien: 'high',
        dienTichTienDo: 60,
        hanHoanThanh: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        nguoiGiao: users[0]._id,
        nguoiThucHien: users[1]._id,
        phongBan: departments[1]._id
      },
      {
        tenCongViec: 'Thiết kế giao diện người dùng',
        moTa: 'Thiết kế UI/UX cho frontend React',
        trangThai: 'doing',
        uuTien: 'high',
        dienTichTienDo: 45,
        hanHoanThanh: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        nguoiGiao: users[0]._id,
        nguoiThucHien: users[2]._id,
        phongBan: departments[1]._id
      },
      {
        tenCongViec: 'Kiểm thử hệ thống',
        moTa: 'Kiểm thử toàn bộ chức năng của hệ thống',
        trangThai: 'new',
        uuTien: 'medium',
        dienTichTienDo: 0,
        hanHoanThanh: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        nguoiGiao: users[0]._id,
        phongBan: departments[1]._id
      },
      {
        tenCongViec: 'Cập nhật thông tin khách hàng',
        moTa: 'Cập nhật danh sách khách hàng mới trong hệ thống',
        trangThai: 'assigned',
        uuTien: 'medium',
        dienTichTienDo: 20,
        hanHoanThanh: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        nguoiGiao: users[0]._id,
        nguoiThucHien: users[3]._id,
        phongBan: departments[2]._id
      },
      {
        tenCongViec: 'Hoàn thành dự án X',
        moTa: 'Hoàn thành tất cả các tính năng của dự án X',
        trangThai: 'done',
        uuTien: 'critical',
        dienTichTienDo: 100,
        hanHoanThanh: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        nguoiGiao: users[0]._id,
        nguoiThucHien: users[1]._id,
        phongBan: departments[1]._id
      }
    ]);
    console.log('Created tasks');

    console.log('✅ Database seeding completed successfully!');
    console.log('\n📝 Demo Credentials:');
    console.log('Admin: admin / admin123');
    console.log('User1: user1 / user123');
    console.log('User2: user2 / user123');
    console.log('User3: user3 / user123');

    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedDB();
