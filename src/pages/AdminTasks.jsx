import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { taskService } from '../services/index.js';
import { Trash2, Edit2, Plus } from 'lucide-react';

export default function TaskManagement() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    tenCongViec: '',
    moTa: '',
    uuTien: 'medium',
    hanHoanThanh: ''
  });

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const response = await taskService.getAll();
      setTasks(response.data.tasks || []);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await taskService.create(formData);
      setFormData({ tenCongViec: '', moTa: '', uuTien: 'medium', hanHoanThanh: '' });
      setShowForm(false);
      loadTasks();
    } catch (error) {
      console.error('Failed to create task:', error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa công việc này?')) {
      try {
        await taskService.delete(id);
        loadTasks();
      } catch (error) {
        console.error('Failed to delete task:', error);
      }
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Đang tải...</div>;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white shadow-lg">
        <div className="p-6 border-b border-gray-800">
          <h1 className="text-2xl font-bold">TaskTruck</h1>
        </div>
        <nav className="p-4 space-y-2">
          <a href="/admin" className="block px-4 py-2 hover:bg-gray-800 rounded-lg">
            📊 Trang chủ
          </a>
          <a href="/admin/employees" className="block px-4 py-2 hover:bg-gray-800 rounded-lg">
            👥 Quản lý nhân viên
          </a>
          <a href="/admin/tasks" className="block px-4 py-2 bg-blue-600 rounded-lg">
            📋 Quản lý công việc
          </a>
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-800">
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm"
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl font-bold text-gray-800">Quản lý Công việc</h2>
            <button
              onClick={() => setShowForm(!showForm)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus size={20} /> Thêm công việc
            </button>
          </div>

          {showForm && (
            <div className="card mb-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="text"
                  placeholder="Tên công việc"
                  value={formData.tenCongViec}
                  onChange={(e) => setFormData({ ...formData, tenCongViec: e.target.value })}
                  className="input-field"
                  required
                />
                <textarea
                  placeholder="Mô tả"
                  value={formData.moTa}
                  onChange={(e) => setFormData({ ...formData, moTa: e.target.value })}
                  className="input-field"
                  rows="3"
                />
                <div className="grid grid-cols-2 gap-4">
                  <select
                    value={formData.uuTien}
                    onChange={(e) => setFormData({ ...formData, uuTien: e.target.value })}
                    className="input-field"
                  >
                    <option value="low">Thấp</option>
                    <option value="medium">Trung bình</option>
                    <option value="high">Cao</option>
                    <option value="critical">Cấp bách</option>
                  </select>
                  <input
                    type="date"
                    value={formData.hanHoanThanh}
                    onChange={(e) => setFormData({ ...formData, hanHoanThanh: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary">
                    Thêm mới
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="btn-secondary"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tasks List */}
          <div className="space-y-4">
            {tasks.map(task => (
              <div key={task._id} className="card">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-lg text-gray-800">{task.tenCongViec}</h3>
                    <p className="text-sm text-gray-600 mt-1">{task.moTa}</p>
                  </div>
                  <div className="flex gap-2">
                    <button className="text-blue-600 hover:text-blue-800">
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(task._id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm text-gray-600 mt-3">
                  <span>Ưu tiên: {task.uuTien}</span>
                  <span>Trạng thái: {task.trangThai}</span>
                  <span>Tiến độ: {task.dienTichTienDo}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
