import api from './api.js';

export const authService = {
  login: (tenDangNhap, matKhau) =>
    api.post('/auth/login', { tenDangNhap, matKhau }),

  logout: () =>
    api.post('/auth/logout'),

  getProfile: () =>
    api.get('/auth/profile')
};

export const employeeService = {
  getAll: () =>
    api.get('/employees'),

  create: (data) =>
    api.post('/employees', data),

  update: (id, data) =>
    api.put(`/employees/${id}`, data),

  delete: (id) =>
    api.delete(`/employees/${id}`)
};

export const taskService = {
  getAll: (filters = {}) =>
    api.get('/tasks', { params: filters }),

  getById: (id) =>
    api.get(`/tasks/${id}`),

  create: (data) =>
    api.post('/tasks', data),

  update: (id, data) =>
    api.put(`/tasks/${id}`, data),

  updateStatus: (id, data) =>
    api.patch(`/tasks/${id}/status`, data),

  assign: (id, nguoiThucHien) =>
    api.patch(`/tasks/${id}/assign`, { nguoiThucHien }),

  delete: (id) =>
    api.delete(`/tasks/${id}`)
};

export const departmentService = {
  getAll: () =>
    api.get('/departments'),

  create: (data) =>
    api.post('/departments', data),

  update: (id, data) =>
    api.put(`/departments/${id}`, data),

  delete: (id) =>
    api.delete(`/departments/${id}`)
};

export const notificationService = {
  getAll: (filters = {}) =>
    api.get('/notifications', { params: filters }),

  markAsRead: (id) =>
    api.patch(`/notifications/${id}/read`),

  markAllAsRead: () =>
    api.patch('/notifications/read-all'),

  delete: (id) =>
    api.delete(`/notifications/${id}`)
};

export const reportService = {
  getAuditLogs: () =>
    api.get('/reports/audit-logs'),

  getStatistics: () =>
    api.get('/reports/statistics'),

  getUserStatistics: (userId) =>
    api.get(`/reports/user-statistics/${userId}`)
};
