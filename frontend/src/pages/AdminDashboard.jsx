import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Filter,
  History,
  LayoutDashboard,
  LineChart,
  LogOut,
  Mail,
  Moon,
  Percent,
  Plus,
  PlusCircle,
  RotateCcw,
  Save,
  Search,
  Settings,
  Shield,
  Timer,
  Trophy,
  UserCheck,
  UserCircle,
  Users,
  Edit2,
  Trash2,
  UserPlus,
  Download,
  FileSpreadsheet,
  Lock,
  X,
  Eye
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  departmentService,
  employeeService,
  notificationService,
  reportService,
  taskService
} from '../services/index.js';

/* ─── Constants ─── */
const PURPLE = '#7c3aed';

const DAY_LABELS = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

const MONTH_LABELS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];

const CHART_STATUSES = [
  ['done', 'Hoàn thành'],
  ['doing', 'Đang thực hiện'],
  ['overdue', 'Quá hạn'],
  ['new', 'Mới tạo'],
  ['assigned', 'Đã phân công'],
  ['pending', 'Chờ xác nhận'],
  ['cancelled', 'Đã hủy']
];

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Trang chủ', path: '/admin', icon: LayoutDashboard },
  { id: 'employees', label: 'Quản lý nhân viên', path: '/admin/employees', icon: Users },
  { id: 'departments', label: 'Quản lý phòng ban', path: '/admin/departments', icon: Building2 },
  { id: 'tasks', label: 'Quản lý công việc', path: '/admin/tasks', icon: ClipboardList },
  { id: 'calendar', label: 'Lịch làm việc', path: '/admin/calendar', icon: CalendarDays },
  { id: 'audit', label: 'Nhật ký hoạt động', path: '/admin/audit', icon: History },
  { id: 'create', label: 'Tạo công việc mới', path: '/admin/create-task', icon: PlusCircle },
  { id: 'assign', label: 'Phân công công việc', path: '/admin/assign', icon: UserCheck },
  { id: 'progress', label: 'Theo dõi tiến độ', path: '/admin/progress', icon: LineChart },
  { id: 'notifications', label: 'Thông báo', path: '/admin/notifications', icon: Bell },
  { id: 'reports', label: 'Báo cáo', path: '/admin/reports', icon: ClipboardList },
  { id: 'settings', label: 'Cài đặt', path: '/admin/settings', icon: Settings }
];

const STATUS_META = {
  new: { label: 'Mới tạo', color: '#94a3b8', bg: 'bg-slate-100', text: 'text-slate-700' },
  assigned: { label: 'Đã phân công', color: '#8b5cf6', bg: 'bg-purple-100', text: 'text-purple-700' },
  pending: { label: 'Chờ xác nhận', color: '#f59e0b', bg: 'bg-amber-100', text: 'text-amber-700' },
  confirm: { label: 'Chờ xác nhận', color: '#f59e0b', bg: 'bg-amber-100', text: 'text-amber-700' },
  doing: { label: 'Đang thực hiện', color: '#22c55e', bg: 'bg-emerald-100', text: 'text-emerald-700' },
  done: { label: 'Hoàn thành', color: '#16a34a', bg: 'bg-green-100', text: 'text-green-700' },
  overdue: { label: 'Quá hạn', color: '#ef4444', bg: 'bg-red-100', text: 'text-red-700' },
  cancelled: { label: 'Đã hủy', color: '#64748b', bg: 'bg-slate-100', text: 'text-slate-600' }
};

const PRIORITY_META = {
  low: { label: 'Thấp', dot: 'bg-blue-500' },
  medium: { label: 'Trung bình', dot: 'bg-orange-500' },
  high: { label: 'Cao', dot: 'bg-red-500' },
  critical: { label: 'Khẩn cấp', dot: 'bg-rose-600' }
};

const EMPTY_MESSAGES = {
  employees: 'Không thể tải nhân viên.',
  departments: 'Không tìm thấy phòng ban.',
  tasks: 'Không thể tải công việc.'
};

/* ─── Helpers ─── */
function getPageFromPath(pathname) {
  if (pathname.includes('/employees')) return 'employees';
  if (pathname.includes('/departments')) return 'departments';
  if (pathname.includes('/tasks')) return 'tasks';
  if (pathname.includes('/calendar')) return 'calendar';
  if (pathname.includes('/audit')) return 'audit';
  if (pathname.includes('/create-task')) return 'create';
  if (pathname.includes('/assign')) return 'assign';
  if (pathname.includes('/progress')) return 'progress';
  if (pathname.includes('/notifications')) return 'notifications';
  if (pathname.includes('/reports')) return 'reports';
  if (pathname.includes('/settings')) return 'settings';
  return 'dashboard';
}

function formatDate(value) {
  if (!value) return '---';
  return new Date(value).toLocaleDateString('vi-VN');
}

function normalizeStatus(task) {
  if (task.trangThai === 'done' || task.trangThai === 'cancelled' || task.trangThai === 'overdue') {
    return task.trangThai;
  }
  if (task.hanHoanThanh) {
    const dueDate = new Date(task.hanHoanThanh);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (dueDate < today) return 'overdue';
  }
  if (task.trangThai === 'doing') return 'doing';
  if (task.trangThai === 'assigned') return 'assigned';
  if (task.trangThai === 'confirm' || task.trangThai === 'pending') return 'pending';
  return 'new';
}

function getEmployeeName(task) {
  if (!task.nguoiThucHien) return 'Chưa phân công';
  return task.nguoiThucHien.hoTen || task.nguoiThucHien.email || 'Nhân viên';
}

function buildPieGradient(items) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return 'conic-gradient(#e2e8f0 0% 100%)';
  let current = 0;
  const segments = [];
  items.forEach(item => {
    if (item.value === 0) return;
    const pct = (item.value / total) * 100;
    segments.push(`${item.color} ${current}% ${current + pct}%`);
    current += pct;
  });
  return `conic-gradient(${segments.join(', ')})`;
}

/* ─── Main Component ─── */
export default function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const activePage = getPageFromPath(location.pathname);
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState('');

  // Modals & Form States
  const [showEmpModal, setShowEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({ hoTen: '', tenDangNhap: '', matKhau: '', email: '', sdt: '', phongBanId: '' });

  const [showDeptModal, setShowDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState({ tenPhongBan: '', moTa: '' });

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({ tenCongViec: '', moTa: '', hanHoanThanh: '', uuTien: 'medium', phongBan: '', nguoiThucHien: '', trangThai: 'new', dienTichTienDo: 0 });

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assigningTask, setAssigningTask] = useState(null);
  const [assigneeId, setAssigneeId] = useState('');

  // Task Detail modal
  const [detailTask, setDetailTask] = useState(null);

  useEffect(() => {
    loadAdminData();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAdminData = async () => {
    setLoading(true);
    const nextErrors = {};
    const [statsRes, employeesRes, departmentsRes, tasksRes, notificationsRes, auditLogsRes] = await Promise.allSettled([
      reportService.getStatistics(),
      employeeService.getAll(),
      departmentService.getAll(),
      taskService.getAll(),
      notificationService.getAll(),
      reportService.getAuditLogs()
    ]);

    if (statsRes.status === 'fulfilled') {
      setStats(statsRes.value.data.statistics);
    } else {
      nextErrors.stats = true;
      setStats(null);
    }
    if (employeesRes.status === 'fulfilled') {
      setEmployees(employeesRes.value.data.employees || []);
    } else {
      nextErrors.employees = true;
      setEmployees([]);
    }
    if (departmentsRes.status === 'fulfilled') {
      setDepartments(departmentsRes.value.data.departments || []);
    } else {
      nextErrors.departments = true;
      setDepartments([]);
    }
    if (tasksRes.status === 'fulfilled') {
      setTasks(tasksRes.value.data.tasks || []);
    } else {
      nextErrors.tasks = true;
      setTasks([]);
    }
    if (notificationsRes.status === 'fulfilled') {
      setNotifications(notificationsRes.value.data.notifications || []);
    } else {
      setNotifications([]);
    }
    if (auditLogsRes.status === 'fulfilled') {
      setAuditLogs(auditLogsRes.value.data.logs || []);
    } else {
      setAuditLogs([]);
    }
    setErrors(nextErrors);
    setLoading(false);
  };

  const computedStats = useMemo(() => {
    const totalTasks = stats?.totalTasks ?? tasks.length;
    const completedTasks = stats?.completedTasks ?? tasks.filter(task => normalizeStatus(task) === 'done').length;
    const overdueTasks = stats?.overdueTasks ?? tasks.filter(task => normalizeStatus(task) === 'overdue').length;
    const doingTasks = tasks.filter(task => normalizeStatus(task) === 'doing').length;
    const unstartedTasks = tasks.filter(task => ['new', 'assigned', 'pending'].includes(normalizeStatus(task))).length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : null;

    return {
      totalUsers: stats?.totalUsers ?? employees.length,
      totalTasks,
      completedTasks,
      overdueTasks,
      doingTasks,
      unstartedTasks,
      completionRate
    };
  }, [employees.length, stats, tasks]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Actions for Employees
  const handleOpenAddEmp = () => {
    setEditingEmp(null);
    setEmpForm({ hoTen: '', tenDangNhap: '', matKhau: '', email: '', sdt: '', phongBanId: '' });
    setShowEmpModal(true);
  };

  const handleOpenEditEmp = (emp) => {
    setEditingEmp(emp);
    setEmpForm({
      hoTen: emp.hoTen || '',
      tenDangNhap: emp.tenDangNhap || '',
      matKhau: '',
      email: emp.email || '',
      sdt: emp.sdt || '',
      phongBanId: emp.phongBanId?._id || emp.phongBanId || ''
    });
    setShowEmpModal(true);
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...empForm };
      if (!payload.matKhau) delete payload.matKhau;
      
      if (editingEmp) {
        await employeeService.update(editingEmp._id, payload);
        showToast('Cập nhật nhân viên thành công!');
      } else {
        if (!payload.matKhau) {
          showToast('Vui lòng nhập mật khẩu cho nhân viên mới');
          return;
        }
        await employeeService.create(payload);
        showToast('Tạo nhân viên thành công!');
      }
      setShowEmpModal(false);
      loadAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể lưu nhân viên');
    }
  };

  const handleDeleteEmployee = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa nhân viên này?')) {
      try {
        await employeeService.delete(id);
        showToast('Đã xóa nhân viên thành công!');
        loadAdminData();
      } catch (err) {
        showToast(err.response?.data?.message || 'Không thể xóa nhân viên');
      }
    }
  };

  // Actions for Departments
  const handleOpenAddDept = () => {
    setEditingDept(null);
    setDeptForm({ tenPhongBan: '', moTa: '' });
    setShowDeptModal(true);
  };

  const handleOpenEditDept = (dept) => {
    setEditingDept(dept);
    setDeptForm({
      tenPhongBan: dept.tenPhongBan || '',
      moTa: dept.moTa || ''
    });
    setShowDeptModal(true);
  };

  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    try {
      if (editingDept) {
        await departmentService.update(editingDept._id, deptForm);
        showToast('Cập nhật phòng ban thành công!');
      } else {
        await departmentService.create(deptForm);
        showToast('Tạo phòng ban thành công!');
      }
      setShowDeptModal(false);
      loadAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể lưu phòng ban');
    }
  };

  const handleDeleteDepartment = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa phòng ban này?')) {
      try {
        await departmentService.delete(id);
        showToast('Đã xóa phòng ban thành công!');
        loadAdminData();
      } catch (err) {
        showToast(err.response?.data?.message || 'Không thể xóa phòng ban');
      }
    }
  };

  // Actions for Tasks
  const handleOpenEditTask = (task) => {
    setEditingTask(task);
    setTaskForm({
      tenCongViec: task.tenCongViec || '',
      moTa: task.moTa || '',
      hanHoanThanh: task.hanHoanThanh ? new Date(task.hanHoanThanh).toISOString().slice(0, 10) : '',
      uuTien: task.uuTien || 'medium',
      phongBan: task.phongBan?._id || task.phongBan || '',
      nguoiThucHien: task.nguoiThucHien?._id || task.nguoiThucHien || '',
      trangThai: task.trangThai || 'new',
      dienTichTienDo: task.dienTichTienDo || 0
    });
    setShowTaskModal(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        tenCongViec: taskForm.tenCongViec,
        moTa: taskForm.moTa,
        hanHoanThanh: taskForm.hanHoanThanh,
        uuTien: taskForm.uuTien,
        phongBan: taskForm.phongBan || undefined,
        nguoiThucHien: taskForm.nguoiThucHien || undefined,
        trangThai: taskForm.trangThai,
        dienTichTienDo: Number(taskForm.dienTichTienDo)
      };

      if (editingTask) {
        await taskService.update(editingTask._id, payload);
        
        if (taskForm.nguoiThucHien !== (editingTask.nguoiThucHien?._id || editingTask.nguoiThucHien)) {
          if (taskForm.nguoiThucHien) {
            await taskService.assign(editingTask._id, taskForm.nguoiThucHien);
          }
        }
        showToast('Cập nhật công việc thành công!');
      }
      setShowTaskModal(false);
      loadAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể lưu công việc');
    }
  };

  const handleDeleteTask = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa công việc này?')) {
      try {
        await taskService.delete(id);
        showToast('Đã xóa công việc thành công!');
        loadAdminData();
      } catch (err) {
        showToast(err.response?.data?.message || 'Không thể xóa công việc');
      }
    }
  };

  // Quick Assign Action
  const handleOpenAssign = (task) => {
    setAssigningTask(task);
    setAssigneeId(task.nguoiThucHien?._id || task.nguoiThucHien || '');
    setShowAssignModal(true);
  };

  const handleSaveAssign = async (e) => {
    e.preventDefault();
    try {
      await taskService.assign(assigningTask._id, assigneeId || null);
      showToast('Phân công công việc thành công!');
      setShowAssignModal(false);
      loadAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể phân công công việc');
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-100">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
          <p className="text-sm font-semibold text-slate-500">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#eef1f5] text-[#071735]">
      <aside className="flex w-[220px] flex-shrink-0 flex-col bg-gradient-to-b from-[#34186d] to-[#1e0d47] text-white">
        <div className="flex h-[68px] items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/10">
            <Shield className="h-5 w-5" />
          </div>
          <span className="text-base font-extrabold tracking-wide">TaskTruck</span>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = activePage === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.path)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 mb-0.5 text-left text-[13px] font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-white/20 text-white shadow-sm'
                    : 'text-purple-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-[18px] w-[18px] flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-purple-200 hover:bg-white/10 hover:text-white transition-all"
          >
            <LogOut className="h-[18px] w-[18px]" />
            Đăng xuất
          </button>
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar user={user} notifications={notifications} navigate={navigate} />
        <main className="min-h-0 flex-1 overflow-auto">
          {activePage === 'dashboard' && (
            <DashboardView stats={computedStats} employees={employees} notifications={notifications} tasks={tasks} navigate={navigate} />
          )}
          {activePage === 'employees' && (
            <EmployeesView 
              employees={employees} 
              departments={departments}
              error={errors.employees} 
              onRefresh={loadAdminData} 
              onAdd={handleOpenAddEmp} 
              onEdit={handleOpenEditEmp} 
              onDelete={handleDeleteEmployee} 
            />
          )}
          {activePage === 'departments' && (
            <DepartmentsView 
              departments={departments} 
              employees={employees}
              error={errors.departments} 
              onRefresh={loadAdminData} 
              onAdd={handleOpenAddDept} 
              onEdit={handleOpenEditDept} 
              onDelete={handleDeleteDepartment} 
            />
          )}
          {activePage === 'tasks' && (
            <TasksView 
              departments={departments} 
              employees={employees} 
              error={errors.tasks} 
              onRefresh={loadAdminData} 
              tasks={tasks} 
              onEdit={handleOpenEditTask} 
              onDelete={handleDeleteTask}
              onViewDetail={setDetailTask}
            />
          )}
          {activePage === 'create' && (
            <CreateTaskView departments={departments} employees={employees} onCreated={loadAdminData} showToast={showToast} />
          )}
          {activePage === 'calendar' && (
            <CalendarView tasks={tasks} employees={employees} departments={departments} onEditTask={handleOpenEditTask} />
          )}
          {activePage === 'audit' && (
            <AuditView logs={auditLogs} />
          )}
          {activePage === 'assign' && (
            <AssignView tasks={tasks} employees={employees} onAssign={handleOpenAssign} />
          )}
          {activePage === 'progress' && (
            <ProgressView tasks={tasks} employees={employees} onEditTask={handleOpenEditTask} />
          )}
          {activePage === 'notifications' && (
            <NotificationsView notifications={notifications} onRefresh={loadAdminData} showToast={showToast} />
          )}
          {activePage === 'reports' && (
            <ReportsView stats={computedStats} tasks={tasks} employees={employees} />
          )}
          {activePage === 'settings' && (
            <SettingsView user={user} showToast={showToast} onRefresh={loadAdminData} />
          )}
          <Footer />
        </main>
      </section>

      {/* MODALS */}
      {showEmpModal && (
        <EmployeeModal 
          isOpen={showEmpModal} 
          onClose={() => setShowEmpModal(false)} 
          onSubmit={handleSaveEmployee} 
          formData={empForm} 
          setFormData={setEmpForm} 
          departments={departments} 
          isEdit={!!editingEmp} 
        />
      )}

      {showDeptModal && (
        <DepartmentModal 
          isOpen={showDeptModal} 
          onClose={() => setShowDeptModal(false)} 
          onSubmit={handleSaveDepartment} 
          formData={deptForm} 
          setFormData={setDeptForm} 
          isEdit={!!editingDept} 
        />
      )}

      {showTaskModal && (
        <TaskModal 
          isOpen={showTaskModal} 
          onClose={() => setShowTaskModal(false)} 
          onSubmit={handleSaveTask} 
          formData={taskForm} 
          setFormData={setTaskForm} 
          departments={departments} 
          employees={employees} 
        />
      )}

      {showAssignModal && (
        <AssignModal 
          isOpen={showAssignModal} 
          onClose={() => setShowAssignModal(false)} 
          onSubmit={handleSaveAssign} 
          task={assigningTask} 
          assigneeId={assigneeId} 
          setAssigneeId={setAssigneeId} 
          employees={employees} 
        />
      )}

      {detailTask && (
        <TaskDetailModal task={detailTask} onClose={() => setDetailTask(null)} />
      )}

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className="fixed bottom-6 right-7 z-[60] rounded-lg bg-[#34186d] px-5 py-3 text-sm font-bold text-white shadow-xl flex items-center gap-2 animate-pulse">
          <CheckCircle className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

/* ─── Topbar ─── */
function AdminTopbar({ user, notifications, navigate }) {
  const unread = notifications.filter(item => !item.daDoc).length;

  return (
    <header className="flex h-[60px] flex-shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div />
      <div className="flex items-center gap-3">
        <TopButton icon={Moon} />
        <TopButton icon={Mail} />
        <button
          type="button"
          onClick={() => navigate('/admin/notifications')}
          className="relative flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unread}
            </span>
          )}
        </button>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 text-purple-600">
          <UserCircle className="h-7 w-7" />
        </div>
        <button type="button" className="flex items-center gap-2 text-left">
          <span>
            <span className="block text-sm font-extrabold text-slate-950">{user?.hoTen || 'Admin Unikom'}</span>
            <span className="block text-xs text-slate-500">Quản trị viên</span>
          </span>
          <ChevronDown className="h-4 w-4 text-slate-500" />
        </button>
      </div>
    </header>
  );
}

function TopButton({ icon: Icon }) {
  return (
    <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition">
      <Icon className="h-5 w-5" />
    </button>
  );
}

/* ─── Dashboard ─── */
function DashboardView({ stats, employees, notifications, tasks, navigate }) {
  return (
    <div className="p-7">
      <h1 className="mb-6 text-2xl font-extrabold text-[#071735]">Dashboard</h1>

      <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Percent} iconBg="bg-indigo-100" iconColor="text-indigo-600" label="Tỉ lệ hoàn thành" value={stats.completionRate === null ? '—%' : `${stats.completionRate}%`} />
        <KpiCard icon={Clock} iconBg="bg-rose-100" iconColor="text-rose-500" label="Công việc trễ hạn" value={stats.overdueTasks || 0} />
        <KpiCard icon={Trophy} iconBg="bg-amber-100" iconColor="text-amber-500" label="Tổng nhân viên" value={stats.totalUsers || 0} />
        <KpiCard icon={Timer} iconBg="bg-cyan-100" iconColor="text-cyan-600" label="Tổng công việc" value={stats.totalTasks || 0} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard icon={Users} iconBg="bg-purple-100" iconColor="text-purple-600" label="Tổng nhân viên" value={stats.totalUsers || 0} suffix="Người" />
        <MetricCard icon={ClipboardList} iconBg="bg-blue-100" iconColor="text-blue-600" label="Tổng công việc" value={stats.totalTasks || 0} suffix="Công việc" />
        <MetricCard icon={Clock} iconBg="bg-emerald-100" iconColor="text-emerald-600" label="Đang thực hiện" value={stats.doingTasks || 0} suffix="Công việc" />
        <MetricCard icon={CheckCircle} iconBg="bg-green-100" iconColor="text-green-600" label="Hoàn thành" value={stats.completedTasks || 0} suffix="Công việc" />
        <MetricCard icon={AlertTriangle} iconBg="bg-red-100" iconColor="text-red-600" label="Quá hạn" value={stats.overdueTasks || 0} suffix="Công việc" />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1.5fr]">
        <Panel title="Biểu đồ tiến độ công việc">
          <ProgressLegend stats={stats} />
        </Panel>
        <Panel title="Công việc mới nhất" action="Xem tất cả" onAction={() => navigate('/admin/tasks')}>
          <TasksMiniTable tasks={tasks.slice(0, 5)} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="Nhân viên làm việc tích cực">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {employees.slice(0, 4).map(employee => (
              <div key={employee._id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 border border-slate-100">
                <div>
                  <p className="text-sm font-bold text-slate-900">{employee.hoTen}</p>
                  <p className="text-xs text-slate-500">{employee.phongBanId?.tenPhongBan || 'Chưa có phòng ban'}</p>
                </div>
                <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-700">Tích cực</span>
              </div>
            ))}
            {employees.length === 0 && (
              <p className="col-span-2 text-center text-sm text-slate-400 py-4">Chưa có nhân viên</p>
            )}
          </div>
        </Panel>
        <Panel title="Thông báo hệ thống" action="Xem tất cả" onAction={() => navigate('/admin/notifications')}>
          <div className="space-y-2">
            {notifications.slice(0, 3).map(notification => (
              <div key={notification._id} className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600 border border-slate-100">
                <p className="font-semibold text-slate-800">{notification.tieu_de || 'Thông báo'}</p>
                <p className="text-xs text-slate-500 mt-1">{notification.noi_dung}</p>
              </div>
            ))}
            {notifications.length === 0 && (
              <p className="text-center text-sm text-slate-400 py-4">Chưa có thông báo</p>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function KpiCard({ icon: Icon, iconBg, iconColor, label, value }) {
  return (
    <div className="rounded-xl bg-white px-5 py-4 shadow-[0_2px_12px_rgba(15,31,61,0.08)] border border-slate-100 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-4">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-2xl font-extrabold text-slate-950">{value}</p>
          <p className="text-xs text-slate-500">{label}</p>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, iconBg, iconColor, label, value, suffix }) {
  return (
    <div className="rounded-xl bg-white px-5 py-6 shadow-[0_2px_12px_rgba(15,31,61,0.08)] border border-slate-100 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-4">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-3xl font-extrabold leading-none text-slate-950">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{suffix}</p>
        </div>
      </div>
    </div>
  );
}

function Panel({ title, action, onAction, children }) {
  return (
    <section className="min-h-[78px] rounded-xl bg-white p-6 shadow-[0_2px_12px_rgba(15,31,61,0.08)] border border-slate-100">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-base font-extrabold text-[#071735]">{title}</h2>
        {action && (
          <button type="button" onClick={onAction} className="text-xs font-bold text-purple-600 hover:text-purple-800 transition">
            {action}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function ProgressLegend({ stats }) {
  const items = [
    { label: 'Hoàn thành', value: stats.completedTasks, color: '#16a34a', bgClass: 'bg-emerald-500' },
    { label: 'Đang thực hiện', value: stats.doingTasks, color: '#f59e0b', bgClass: 'bg-orange-500' },
    { label: 'Chưa thực hiện', value: stats.unstartedTasks, color: '#e2e8f0', bgClass: 'bg-slate-200' },
    { label: 'Quá hạn', value: stats.overdueTasks, color: '#ef4444', bgClass: 'bg-red-500' }
  ];
  const total = Math.max(1, stats.totalTasks);
  const pieItems = items.map(i => ({ value: i.value || 0, color: i.color }));
  const gradient = buildPieGradient(pieItems);

  return (
    <div className="flex min-h-[180px] items-center justify-center gap-8">
      <div className="relative h-40 w-40 rounded-full shadow-inner flex-shrink-0" style={{ background: gradient }}>
        <div className="absolute inset-4 rounded-full bg-white flex items-center justify-center">
          <span className="text-lg font-extrabold text-slate-800">{stats.completionRate ?? 0}%</span>
        </div>
      </div>
      <div className="space-y-3">
        {items.map(item => (
          <div key={item.label} className="flex items-center gap-3 text-sm text-slate-600">
            <span className={`h-3 w-3 rounded-full ${item.bgClass}`} />
            <span className="font-medium">{item.label}: {item.value || 0}</span>
            <span className="text-slate-400">({Math.round(((item.value || 0) / total) * 100)}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TasksMiniTable({ tasks }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs font-bold text-slate-500">
            <th className="py-3">Tên công việc</th>
            <th className="py-3">Nhân viên</th>
            <th className="py-3">Hạn hoàn thành</th>
            <th className="py-3">Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map(task => {
            const status = normalizeStatus(task);
            const meta = STATUS_META[status];

            return (
              <tr key={task._id} className="border-b last:border-b-0">
                <td className="py-3 font-semibold text-slate-800">{task.tenCongViec}</td>
                <td className="py-3 text-slate-600">{getEmployeeName(task)}</td>
                <td className="py-3 text-slate-600">{formatDate(task.hanHoanThanh)}</td>
                <td className="py-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-bold ${meta.bg} ${meta.text}`}>{meta.label}</span>
                </td>
              </tr>
            );
          })}
          {tasks.length === 0 && (
            <tr><td colSpan={4} className="py-8 text-center text-sm text-slate-400">Chưa có công việc</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/* ─── Employees ─── */
function EmployeesView({ employees, departments, error, onRefresh, onAdd, onEdit, onDelete }) {
  const [query, setQuery] = useState('');
  const filtered = employees.filter(employee => (
    employee.hoTen?.toLowerCase().includes(query.toLowerCase())
    || employee.tenDangNhap?.toLowerCase().includes(query.toLowerCase())
    || employee.email?.toLowerCase().includes(query.toLowerCase())
  ));

  return (
    <ListPage
      title="Quản lý nhân viên"
      subtitle={`Tổng cộng: ${employees.length} nhân viên`}
      searchPlaceholder="Tìm kiếm nhân viên..."
      query={query}
      setQuery={setQuery}
      buttonLabel="Thêm nhân viên"
      onRefresh={onRefresh}
      onAdd={onAdd}
    >
      <DataTable
        columns={['#', 'Họ tên', 'Tên đăng nhập', 'Email', 'Số điện thoại', 'Phòng ban', 'Vai trò', 'Thao tác']}
        emptyMessage={error ? EMPTY_MESSAGES.employees : 'Chưa có nhân viên.'}
        rows={filtered.map((employee, index) => [
          index + 1,
          <span key="name" className="font-bold text-slate-800">{employee.hoTen}</span>,
          employee.tenDangNhap,
          employee.email || '---',
          employee.sdt || '---',
          employee.phongBanId?.tenPhongBan || '---',
          <span key="role" className={`rounded-full px-2.5 py-1 text-xs font-bold ${employee.vaiTro === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
            {employee.vaiTro === 'admin' ? 'Quản trị viên' : 'Nhân viên'}
          </span>,
          <ActionGroup key={employee._id} onEdit={() => onEdit(employee)} onDelete={() => onDelete(employee._id)} />
        ])}
      />
    </ListPage>
  );
}

/* ─── Departments ─── */
function DepartmentsView({ departments, employees, error, onRefresh, onAdd, onEdit, onDelete }) {
  const [query, setQuery] = useState('');
  const filtered = departments.filter(department => (
    department.tenPhongBan?.toLowerCase().includes(query.toLowerCase())
    || department.moTa?.toLowerCase().includes(query.toLowerCase())
  ));

  return (
    <ListPage
      title="Quản lý phòng ban"
      subtitle={`Tổng cộng: ${departments.length} phòng ban`}
      searchPlaceholder="Tìm kiếm phòng ban..."
      query={query}
      setQuery={setQuery}
      buttonLabel="Thêm phòng ban"
      onRefresh={onRefresh}
      onAdd={onAdd}
    >
      <DataTable
        columns={['#', 'Tên phòng ban', 'Mô tả', 'Số nhân viên', 'Thao tác']}
        emptyMessage={error ? EMPTY_MESSAGES.departments : 'Chưa có phòng ban.'}
        rows={filtered.map((department, index) => {
          const empCount = employees.filter(e => (e.phongBanId?._id || e.phongBanId) === department._id).length;
          return [
            index + 1,
            <span key="name" className="font-bold text-slate-800">{department.tenPhongBan}</span>,
            department.moTa || '---',
            <span key="count" className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
              <Users className="h-3 w-3" /> {empCount} người
            </span>,
            <ActionGroup key={department._id} onEdit={() => onEdit(department)} onDelete={() => onDelete(department._id)} />
          ];
        })}
      />
    </ListPage>
  );
}

/* ─── Tasks ─── */
function TasksView({ departments, employees, error, onRefresh, tasks, onEdit, onDelete, onViewDetail }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [departmentId, setDepartmentId] = useState('all');
  const [employeeId, setEmployeeId] = useState('all');
  const [priority, setPriority] = useState('all');
  const [deadline, setDeadline] = useState('');

  const filtered = tasks.filter(task => {
    const normalized = normalizeStatus(task);
    const matchesQuery = task.tenCongViec?.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === 'all' || normalized === status;
    const matchesDepartment = departmentId === 'all' || task.phongBan?._id === departmentId || task.phongBan === departmentId;
    const matchesEmployee = employeeId === 'all' || task.nguoiThucHien?._id === employeeId || task.nguoiThucHien === employeeId;
    const matchesPriority = priority === 'all' || task.uuTien === priority;
    const matchesDeadline = !deadline || (task.hanHoanThanh && new Date(task.hanHoanThanh).toISOString().slice(0, 10) === deadline);

    return matchesQuery && matchesStatus && matchesDepartment && matchesEmployee && matchesPriority && matchesDeadline;
  });

  return (
    <div className="p-7">
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#071735]">Quản lý công việc</h1>
          <p className="text-sm text-slate-500 mt-1">Tổng cộng: {tasks.length} công việc | Hiển thị: {filtered.length}</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 text-sm font-bold text-white hover:bg-purple-700 transition"
        >
          <RotateCcw className="h-4 w-4" />
          Làm mới
        </button>
      </div>

      <div className="mb-3 flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchInput value={query} onChange={setQuery} placeholder="Tìm kiếm công việc..." />
        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'Tất cả'],
            ['new', 'Mới tạo'],
            ['assigned', 'Đã phân công'],
            ['doing', 'Đang thực hiện'],
            ['pending', 'Chờ xác nhận'],
            ['done', 'Hoàn thành'],
            ['overdue', 'Quá hạn'],
            ['cancelled', 'Đã hủy']
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatus(key)}
              className={`h-8 rounded-full border px-4 text-sm transition ${
                status === key ? 'border-purple-600 bg-purple-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-purple-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-700">
          <Filter className="h-4 w-4" />
          Lọc nâng cao:
        </span>
        <Select value={departmentId} onChange={setDepartmentId}>
          <option value="all">Tất cả phòng ban</option>
          {departments.map(department => <option key={department._id} value={department._id}>{department.tenPhongBan}</option>)}
        </Select>
        <Select value={employeeId} onChange={setEmployeeId}>
          <option value="all">Tất cả nhân viên</option>
          {employees.map(employee => <option key={employee._id} value={employee._id}>{employee.hoTen}</option>)}
        </Select>
        <Select value={priority} onChange={setPriority}>
          <option value="all">Tất cả ưu tiên</option>
          <option value="low">Thấp</option>
          <option value="medium">Trung bình</option>
          <option value="high">Cao</option>
          <option value="critical">Khẩn cấp</option>
        </Select>
        <label className="text-sm text-slate-500" htmlFor="task-deadline">Deadline:</label>
        <input
          id="task-deadline"
          type="date"
          value={deadline}
          onChange={event => setDeadline(event.target.value)}
          className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none"
        />
        <button
          type="button"
          onClick={() => {
            setDepartmentId('all');
            setEmployeeId('all');
            setPriority('all');
            setDeadline('');
            setStatus('all');
            setQuery('');
          }}
          className="h-9 rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-700 hover:bg-slate-100 transition"
        >
          Xóa lọc
        </button>
      </div>

      <DataTable
        columns={['#', 'Tên công việc', 'Nhân viên', 'Ưu tiên', 'Tiến độ', 'Trạng thái', 'Hạn hoàn thành', 'Thao tác']}
        emptyMessage={error ? EMPTY_MESSAGES.tasks : 'Chưa có công việc.'}
        rows={filtered.map((task, index) => {
          const normalized = normalizeStatus(task);
          const statusMeta = STATUS_META[normalized] || STATUS_META.new;
          const priorityMeta = PRIORITY_META[task.uuTien] || PRIORITY_META.medium;

          return [
            index + 1,
            <span key="name" className="font-bold text-slate-800">{task.tenCongViec}</span>,
            getEmployeeName(task),
            <span key="priority" className="inline-flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${priorityMeta.dot}`} />{priorityMeta.label}</span>,
            <div key="progress" className="w-20">
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-purple-600 rounded-full transition-all" style={{ width: `${task.dienTichTienDo || 0}%` }} />
              </div>
              <span className="text-[10px] font-bold text-slate-600">{task.dienTichTienDo || 0}%</span>
            </div>,
            <span key="status" className={`rounded-full px-2 py-1 text-xs font-bold ${statusMeta.bg} ${statusMeta.text}`}>{statusMeta.label}</span>,
            formatDate(task.hanHoanThanh),
            <div key="actions" className="flex items-center gap-1.5">
              <button type="button" onClick={() => onViewDetail(task)} className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-50 text-blue-600 hover:bg-blue-100 transition" title="Xem chi tiết">
                <Eye className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => onEdit(task)} className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-50 text-amber-600 hover:bg-amber-100 transition" title="Sửa">
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => onDelete(task._id)} className="flex h-7 w-7 items-center justify-center rounded-md bg-red-50 text-red-600 hover:bg-red-100 transition" title="Xóa">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ];
        })}
      />
    </div>
  );
}

/* ─── Create Task ─── */
function CreateTaskView({ departments, employees, onCreated, showToast }) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState({
    tenCongViec: '',
    moTa: '',
    hanHoanThanh: '',
    uuTien: 'medium',
    phongBan: '',
    nguoiThucHien: ''
  });

  const resetForm = () => {
    setFormData({
      tenCongViec: '',
      moTa: '',
      hanHoanThanh: '',
      uuTien: 'medium',
      phongBan: '',
      nguoiThucHien: ''
    });
    setMessage('');
  };

  const handleSubmit = async event => {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const payload = {
        tenCongViec: formData.tenCongViec,
        moTa: formData.moTa,
        hanHoanThanh: formData.hanHoanThanh,
        uuTien: formData.uuTien,
        phongBan: formData.phongBan || undefined
      };
      const response = await taskService.create(payload);
      const taskId = response.data.task?._id;

      if (taskId && formData.nguoiThucHien) {
        await taskService.assign(taskId, formData.nguoiThucHien);
      }

      setMessage('Đã tạo công việc thành công!');
      if (showToast) showToast('Đã tạo công việc thành công!');
      resetForm();
      onCreated();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Không thể lưu công việc.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-7">
      <div className="mb-7">
        <h1 className="text-2xl font-extrabold text-[#071735]">Tạo công việc mới</h1>
        <p className="mt-1 text-sm text-slate-500">Khởi tạo và phân công công việc cho nhân viên</p>
      </div>

      <div className="grid grid-cols-1 gap-7 xl:grid-cols-[520px_1fr]">
        <form onSubmit={handleSubmit} className="rounded-xl bg-white p-7 shadow-[0_2px_12px_rgba(15,31,61,0.08)] border border-slate-100">
          <StepHeader number="1" title="Khởi tạo công việc" />
          <Field label="Tên công việc *">
            <input
              required
              value={formData.tenCongViec}
              onChange={event => setFormData({ ...formData, tenCongViec: event.target.value })}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
              placeholder="Nhập tên công việc"
            />
          </Field>
          <Field label="Mô tả công việc">
            <textarea
              value={formData.moTa}
              onChange={event => setFormData({ ...formData, moTa: event.target.value })}
              className="min-h-[90px] w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
              placeholder="Nhập mô tả chi tiết công việc..."
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Hạn hoàn thành *">
              <input
                required
                type="date"
                value={formData.hanHoanThanh}
                onChange={event => setFormData({ ...formData, hanHoanThanh: event.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400"
              />
            </Field>
            <Field label="Mức độ ưu tiên">
              <select
                value={formData.uuTien}
                onChange={event => setFormData({ ...formData, uuTien: event.target.value })}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400"
              >
                <option value="low">Thấp</option>
                <option value="medium">Trung bình</option>
                <option value="high">Cao</option>
                <option value="critical">Khẩn cấp</option>
              </select>
            </Field>
          </div>
          <div className="my-7 border-t border-slate-200" />
          <StepHeader number="2" title="Phân công" />
          <Field label="Chọn phòng ban">
            <Select value={formData.phongBan} onChange={value => setFormData({ ...formData, phongBan: value })}>
              <option value="">Chọn phòng ban</option>
              {departments.map(department => <option key={department._id} value={department._id}>{department.tenPhongBan}</option>)}
            </Select>
          </Field>
          <Field label="Chọn nhân viên">
            <Select value={formData.nguoiThucHien} onChange={value => setFormData({ ...formData, nguoiThucHien: value })}>
              <option value="">Chọn nhân viên</option>
              {employees.map(employee => <option key={employee._id} value={employee._id}>{employee.hoTen}</option>)}
            </Select>
          </Field>
          {message && (
            <p className={`mb-4 text-sm font-semibold ${message.includes('thành công') ? 'text-emerald-600' : 'text-red-600'}`}>
              {message}
            </p>
          )}
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-6">
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <RotateCcw className="h-4 w-4" />
              Làm mới
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-purple-600 px-5 text-sm font-bold text-white disabled:opacity-60 hover:bg-purple-700 transition"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Đang lưu...' : 'Lưu công việc'}
            </button>
          </div>
        </form>

        <section className="h-fit rounded-xl border border-purple-200 bg-purple-50/50 p-6 shadow-sm">
          <h2 className="mb-4 inline-flex items-center gap-2 text-base font-extrabold text-[#071735]">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-xs text-white font-bold">i</span>
            Hướng dẫn
          </h2>
          <div className="space-y-2.5">
            {[
              'Điền đầy đủ tên công việc và deadline',
              'Chọn mức độ ưu tiên phù hợp',
              'Phân công nhân viên để giao việc ngay',
              'Nhấn "Lưu công việc" để hoàn tất'
            ].map(item => (
              <div key={item} className="flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm text-slate-600 border border-purple-100">
                <CheckCircle className="h-4 w-4 text-purple-600 flex-shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ─── Calendar ─── */
function CalendarView({ tasks, employees, departments, onEditTask }) {
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [viewMode, setViewMode] = useState('month');

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startDate = new Date(year, month, 1 - firstDay.getDay());
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + index);
    return date;
  });

  const moveMonth = offset => {
    setCalendarDate(new Date(year, month + offset, 1));
  };

  const filteredTasks = tasks.filter(task => {
    const matchesEmp = employeeFilter === 'all' || task.nguoiThucHien?._id === employeeFilter || task.nguoiThucHien === employeeFilter;
    const matchesDept = deptFilter === 'all' || task.phongBan?._id === deptFilter || task.phongBan === deptFilter;
    return matchesEmp && matchesDept;
  });

  // Week view
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekCells = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  // List view
  const listTasks = filteredTasks.filter(t => t.hanHoanThanh).sort((a, b) => new Date(a.hanHoanThanh) - new Date(b.hanHoanThanh));

  return (
    <div className="p-7">
      <div className="mb-7 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#071735]">Lịch làm việc</h1>
          <p className="mt-1 text-sm text-slate-500">Lịch hiển thị các deadline công việc của nhân viên</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select value={deptFilter} onChange={setDeptFilter}>
            <option value="all">Tất cả phòng ban</option>
            {departments.map(d => <option key={d._id} value={d._id}>{d.tenPhongBan}</option>)}
          </Select>
          <Select value={employeeFilter} onChange={setEmployeeFilter}>
            <option value="all">Tất cả nhân viên</option>
            {employees.map(e => <option key={e._id} value={e._id}>{e.hoTen}</option>)}
          </Select>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 items-center gap-4 xl:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-3">
          <div className="flex overflow-hidden rounded-lg shadow-sm">
            <button type="button" onClick={() => moveMonth(-1)} className="flex h-10 w-[47px] items-center justify-center bg-[#34186d] text-white hover:bg-purple-800 transition">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => moveMonth(1)} className="flex h-10 w-[47px] items-center justify-center bg-[#34186d] text-white hover:bg-purple-800 transition">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setCalendarDate(new Date())}
            className="h-10 rounded-lg bg-slate-500 px-4 text-sm font-bold text-white hover:bg-slate-600 transition"
          >
            today
          </button>
        </div>
        <h2 className="text-center text-2xl font-extrabold text-slate-800">
          tháng {month + 1} năm {year}
        </h2>
        <div className="flex justify-end">
          <div className="flex overflow-hidden rounded-lg shadow-sm border border-slate-200">
            {['month', 'week', 'list'].map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`h-10 px-4 text-sm font-semibold transition ${viewMode === mode ? 'bg-[#34186d] text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {viewMode === 'month' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {DAY_LABELS.map(label => (
              <div key={label} className="py-2.5 text-center text-xs font-bold text-slate-500 border-r border-slate-200 last:border-r-0">
                {label}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map(date => {
              const dayTasks = filteredTasks.filter(task => {
                if (!task.hanHoanThanh) return false;
                const dueDate = new Date(task.hanHoanThanh);
                return dueDate.getFullYear() === date.getFullYear()
                  && dueDate.getMonth() === date.getMonth()
                  && dueDate.getDate() === date.getDate();
              });
              const today = new Date();
              const isToday = today.toDateString() === date.toDateString();
              const outside = date.getMonth() !== month;

              return (
                <div 
                  key={date.toISOString()} 
                  className={`min-h-[110px] border-b border-r border-slate-200 p-1.5 last:border-r-0 transition ${
                    isToday ? 'bg-amber-50/70' : 'bg-white hover:bg-slate-50/50'
                  }`}
                >
                  <div className={`mb-1 text-right text-xs font-bold ${outside ? 'text-slate-300' : isToday ? 'text-purple-600' : 'text-slate-700'}`}>
                    {isToday ? (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-white text-[10px]">
                        {date.getDate()}
                      </span>
                    ) : date.getDate()}
                  </div>
                  <div className="space-y-1">
                    {dayTasks.slice(0, 3).map(task => {
                      const status = normalizeStatus(task);
                      const meta = STATUS_META[status] || STATUS_META.new;
                      return (
                        <button
                          key={task._id}
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="w-full text-left truncate rounded px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm transition hover:brightness-95 block"
                          style={{ backgroundColor: meta.color || '#94a3b8' }}
                          title={`${task.tenCongViec} (${getEmployeeName(task)})`}
                        >
                          {task.tenCongViec}
                        </button>
                      );
                    })}
                    {dayTasks.length > 3 && (
                      <span className="block text-center text-[9px] font-bold text-slate-400">+{dayTasks.length - 3} thêm</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'week' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-7 border-b bg-slate-50">
            {weekCells.map(d => (
              <div key={d.toISOString()} className="py-3 text-center border-r last:border-r-0">
                <div className="text-xs font-bold text-slate-500">{DAY_LABELS[d.getDay()]}</div>
                <div className={`text-lg font-extrabold ${d.toDateString() === new Date().toDateString() ? 'text-purple-600' : 'text-slate-800'}`}>
                  {d.getDate()}
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 min-h-[400px]">
            {weekCells.map(date => {
              const dayTasks = filteredTasks.filter(task => {
                if (!task.hanHoanThanh) return false;
                const dd = new Date(task.hanHoanThanh);
                return dd.toDateString() === date.toDateString();
              });
              return (
                <div key={date.toISOString()} className="border-r last:border-r-0 p-2 space-y-1.5">
                  {dayTasks.map(task => {
                    const meta = STATUS_META[normalizeStatus(task)] || STATUS_META.new;
                    return (
                      <button key={task._id} type="button" onClick={() => onEditTask(task)}
                        className="w-full text-left rounded-lg p-2 text-xs border hover:shadow-sm transition"
                        style={{ borderColor: meta.color, backgroundColor: meta.color + '15' }}
                      >
                        <p className="font-bold text-slate-800 truncate">{task.tenCongViec}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{getEmployeeName(task)}</p>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'list' && (
        <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <DataTable
            columns={['#', 'Công việc', 'Nhân viên', 'Deadline', 'Trạng thái']}
            emptyMessage="Không có công việc nào."
            rows={listTasks.map((task, i) => {
              const meta = STATUS_META[normalizeStatus(task)] || STATUS_META.new;
              return [
                i + 1,
                <button key="name" type="button" onClick={() => onEditTask(task)} className="font-bold text-purple-700 hover:underline text-left">{task.tenCongViec}</button>,
                getEmployeeName(task),
                formatDate(task.hanHoanThanh),
                <span key="status" className={`rounded-full px-2 py-1 text-xs font-bold ${meta.bg} ${meta.text}`}>{meta.label}</span>
              ];
            })}
          />
        </div>
      )}
    </div>
  );
}

/* ─── Audit View ─── */
function AuditView({ logs }) {
  const [query, setQuery] = useState('');
  const filtered = logs.filter(log => {
    const userText = log.userId?.hoTen || log.userId?.email || '';
    return userText.toLowerCase().includes(query.toLowerCase()) || log.hoatDong?.toLowerCase().includes(query.toLowerCase());
  });

  return (
    <div className="p-7">
      <div className="mb-7 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#071735]">Nhật ký hoạt động</h1>
          <p className="mt-1 text-sm text-slate-500">Xem nhật ký các thao tác và hoạt động trên hệ thống ({filtered.length} bản ghi)</p>
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="Tìm kiếm nhật ký..." />
      </div>

      <DataTable
        columns={['Thời gian', 'Nhân viên', 'Hoạt động', 'Loại', 'Địa chỉ IP']}
        emptyMessage="Chưa có nhật ký hoạt động nào."
        rows={filtered.map(log => [
          new Date(log.ngayTao || log.createdAt).toLocaleString('vi-VN'),
          log.userId ? `${log.userId.hoTen} (${log.userId.email})` : 'Hệ thống',
          log.hoatDong,
          <span key="type" className="capitalize text-[10px] font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-700">{log.loaiHoatDong}</span>,
          log.diaChiIP || '---'
        ])}
      />
    </div>
  );
}

/* ─── Assign View ─── */
function AssignView({ tasks, employees, onAssign }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  const filtered = tasks.filter(task => {
    const matchQuery = task.tenCongViec?.toLowerCase().includes(query.toLowerCase()) || 
      task.moTa?.toLowerCase().includes(query.toLowerCase());
    const normalized = normalizeStatus(task);
    const matchStatus = statusFilter === 'all' || normalized === statusFilter;
    return matchQuery && matchStatus;
  });

  return (
    <div className="p-7">
      <div className="mb-7 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#071735]">Phân công công việc</h1>
          <p className="mt-1 text-sm text-slate-500">Phân công nhanh người thực hiện cho các công việc ({filtered.length} công việc)</p>
        </div>
        <div className="flex gap-3">
          <SearchInput value={query} onChange={setQuery} placeholder="Tìm công việc..." />
          <Select value={statusFilter} onChange={setStatusFilter}>
            <option value="all">Tất cả trạng thái</option>
            <option value="new">Mới tạo</option>
            <option value="assigned">Đã phân công</option>
            <option value="doing">Đang thực hiện</option>
          </Select>
        </div>
      </div>

      <DataTable
        columns={['#', 'Tên công việc', 'Mô tả', 'Ưu tiên', 'Hạn hoàn thành', 'Nhân viên hiện tại', 'Thao tác']}
        emptyMessage="Không tìm thấy công việc nào."
        rows={filtered.map((task, index) => {
          const priorityMeta = PRIORITY_META[task.uuTien] || PRIORITY_META.medium;
          return [
            index + 1,
            <span key="name" className="font-bold text-slate-800">{task.tenCongViec}</span>,
            <span key="desc" className="text-xs text-slate-500 line-clamp-1 max-w-[200px]">{task.moTa || '---'}</span>,
            <span key="priority" className="inline-flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${priorityMeta.dot}`} />{priorityMeta.label}</span>,
            formatDate(task.hanHoanThanh),
            <span key="emp" className={getEmployeeName(task) === 'Chưa phân công' ? 'text-red-500 font-semibold text-xs' : 'text-slate-700 text-sm'}>{getEmployeeName(task)}</span>,
            <button
              key="action"
              type="button"
              onClick={() => onAssign(task)}
              className="flex h-8 items-center gap-1.5 rounded-lg bg-emerald-100 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-200 transition"
              title="Phân công"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Phân công
            </button>
          ];
        })}
      />
    </div>
  );
}

/* ─── Progress View ─── */
function ProgressView({ tasks, employees, onEditTask }) {
  const [query, setQuery] = useState('');

  const progressStats = useMemo(() => {
    let doing = 0, done = 0, overdue = 0;
    tasks.forEach(task => {
      const status = normalizeStatus(task);
      if (status === 'doing') doing++;
      else if (status === 'done') done++;
      else if (status === 'overdue') overdue++;
    });
    return { doing, done, overdue };
  }, [tasks]);

  const employeeProgress = useMemo(() => {
    return employees.map(emp => {
      const empTasks = tasks.filter(t => t.nguoiThucHien?._id === emp._id || t.nguoiThucHien === emp._id);
      const total = empTasks.length;
      const completed = empTasks.filter(t => normalizeStatus(t) === 'done').length;
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { ...emp, total, completed, rate };
    }).sort((a, b) => b.rate - a.rate);
  }, [employees, tasks]);

  const filteredTasks = tasks.filter(task => 
    task.tenCongViec?.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="p-7">
      <h1 className="mb-6 text-2xl font-extrabold text-[#071735]">Theo dõi tiến độ công việc</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard icon={Clock} iconBg="bg-blue-100" iconColor="text-blue-500" label="Đang thực hiện" value={progressStats.doing} />
        <KpiCard icon={CheckCircle} iconBg="bg-emerald-100" iconColor="text-emerald-500" label="Hoàn thành" value={progressStats.done} />
        <KpiCard icon={AlertTriangle} iconBg="bg-red-100" iconColor="text-red-500" label="Quá hạn" value={progressStats.overdue} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.5fr] mb-6">
        <Panel title="Tiến độ theo nhân viên">
          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
            {employeeProgress.map(emp => (
              <div key={emp._id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                <div className="flex justify-between items-center mb-1 text-sm">
                  <span className="font-bold text-slate-800">{emp.hoTen}</span>
                  <span className="text-xs text-slate-500 font-semibold">{emp.completed}/{emp.total} việc ({emp.rate}%)</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${emp.rate}%` }} />
                </div>
              </div>
            ))}
            {employeeProgress.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-4">Chưa có dữ liệu tiến độ.</p>
            )}
          </div>
        </Panel>

        <Panel title="Danh sách tiến độ công việc">
          <div className="mb-4">
            <SearchInput value={query} onChange={setQuery} placeholder="Tìm công việc..." />
          </div>
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
            {filteredTasks.map(task => {
              const status = normalizeStatus(task);
              const statusMeta = STATUS_META[status] || STATUS_META.new;
              return (
                <div 
                  key={task._id} 
                  onClick={() => onEditTask(task)}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-sm hover:shadow-md transition cursor-pointer"
                >
                  <div className="min-w-0 flex-1 pr-4">
                    <p className="font-bold text-sm text-slate-800 truncate">{task.tenCongViec}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span>NV: {getEmployeeName(task)}</span>
                      <span>Hạn: {formatDate(task.hanHoanThanh)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-24 text-right">
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-600 rounded-full" style={{ width: `${task.dienTichTienDo || 0}%` }} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-600">{task.dienTichTienDo || 0}%</span>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusMeta.bg} ${statusMeta.text}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                </div>
              );
            })}
            {filteredTasks.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-4">Không tìm thấy công việc.</p>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

/* ─── Notifications View ─── */
function NotificationsView({ notifications, onRefresh, showToast }) {
  const [filter, setFilter] = useState('all');

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      showToast('Đã đánh dấu đọc tất cả thông báo!');
      onRefresh();
    } catch (err) {
      showToast('Lỗi khi cập nhật thông báo');
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      showToast('Đã đánh dấu đã đọc!');
      onRefresh();
    } catch (err) {
      showToast('Lỗi khi cập nhật thông báo');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa thông báo này?')) {
      try {
        await notificationService.delete(id);
        showToast('Đã xóa thông báo!');
        onRefresh();
      } catch (err) {
        showToast('Lỗi khi xóa thông báo');
      }
    }
  };

  const filtered = notifications.filter(n => {
    if (filter === 'unread') return !n.daDoc;
    if (filter === 'read') return n.daDoc;
    return true;
  });

  const unreadCount = notifications.filter(n => !n.daDoc).length;

  return (
    <div className="p-7">
      <div className="mb-7 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#071735]">Thông báo hệ thống</h1>
          <p className="mt-1 text-sm text-slate-500">
            {unreadCount > 0 ? `Có ${unreadCount} thông báo chưa đọc` : 'Tất cả thông báo đã được đọc'}
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex overflow-hidden rounded-lg border border-slate-200">
            {[['all', 'Tất cả'], ['unread', 'Chưa đọc'], ['read', 'Đã đọc']].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-4 py-2 text-sm font-semibold transition ${filter === key ? 'bg-purple-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <button 
            type="button" 
            onClick={handleMarkAllRead}
            className="h-10 rounded-lg bg-purple-600 px-5 text-sm font-bold text-white hover:bg-purple-700 transition"
          >
            Đọc tất cả
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200">
        <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
          {filtered.map(notif => (
            <div 
              key={notif._id} 
              className={`flex items-start justify-between rounded-xl border p-4 transition ${
                notif.daDoc ? 'bg-slate-50 border-slate-200' : 'bg-purple-50/40 border-purple-100 shadow-sm'
              }`}
            >
              <div className="min-w-0 flex-1 pr-4">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${notif.daDoc ? 'bg-slate-300' : 'bg-purple-600'}`} />
                  <h3 className={`text-sm font-bold ${notif.daDoc ? 'text-slate-700' : 'text-slate-900'}`}>{notif.tieu_de}</h3>
                </div>
                <p className="text-xs text-slate-500 mt-1 ml-[18px]">{notif.noi_dung}</p>
                <span className="text-[10px] text-slate-400 block mt-2 ml-[18px]">
                  {new Date(notif.createdAt).toLocaleString('vi-VN')}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {!notif.daDoc && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(notif._id)}
                    className="text-xs font-semibold text-purple-600 hover:text-purple-800 bg-purple-100/50 px-3 py-1.5 rounded-lg transition"
                  >
                    Đánh dấu đã đọc
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(notif._id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition"
                  title="Xóa"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-slate-400 text-center py-12">Chưa có thông báo nào.</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Reports View ─── */
function ReportsView({ stats, tasks, employees }) {
  const doneByMonth = useMemo(() => {
    return MONTH_LABELS.map((_, monthIndex) => (
      tasks.filter(task => {
        const normalized = normalizeStatus(task);
        const date = task.hanHoanThanh ? new Date(task.hanHoanThanh) : new Date(task.ngayTao || task.createdAt);
        return normalized === 'done' && date.getMonth() === monthIndex;
      }).length
    ));
  }, [tasks]);

  const maxDoneValue = Math.max(2, ...doneByMonth);

  const handleExportExcel = () => {
    const headers = 'STT,Ten Cong Viec,Nguoi Thuc Hien,Uu Tien,Tien Do (%),Trang Thai,Deadline,Ngay Tao\n';
    const rows = tasks.map((t, idx) => {
      const name = t.tenCongViec?.replace(/"/g, '""') || '';
      const emp = t.nguoiThucHien?.hoTen || 'Chua phan cong';
      const prio = PRIORITY_META[t.uuTien]?.label || 'Trung binh';
      const statusLabel = STATUS_META[normalizeStatus(t)]?.label || 'Moi tao';
      const deadline = t.hanHoanThanh ? new Date(t.hanHoanThanh).toLocaleDateString('vi-VN') : '---';
      const created = new Date(t.ngayTao || t.createdAt).toLocaleDateString('vi-VN');
      return `${idx + 1},"${name}","${emp}",${prio},${t.dienTichTienDo || 0},${statusLabel},${deadline},${created}`;
    }).join('\n');
    
    const csvContent = '\uFEFF' + headers + rows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `TaskTruck_Bao_Cao_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = () => {
    window.print();
  };

  const pieItems = CHART_STATUSES.map(([key]) => ({
    value: tasks.filter(t => normalizeStatus(t) === key).length,
    color: STATUS_META[key]?.color || '#bdc3c7'
  }));
  const pieGradient = buildPieGradient(pieItems);

  return (
    <div className="p-7 print:p-0 print:bg-white" id="report-view-content">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #report-view-content, #report-view-content * { visibility: visible; }
          #report-view-content { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-[#071735]">Báo cáo</h1>
          <p className="mt-1 text-sm text-slate-500">Xem thống kê toàn diện và xuất dữ liệu báo cáo</p>
        </div>
        <div className="flex gap-2">
          <button 
            type="button" 
            onClick={handleExportPDF}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700 transition"
          >
            <Download className="h-4 w-4" />
            Xuất PDF
          </button>
          <button 
            type="button" 
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Xuất Excel
          </button>
        </div>
      </div>

      <div className="mb-7 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ReportMetric icon={Users} label="Tổng nhân viên" value={employees.length} color="text-indigo-600" bg="bg-indigo-50" />
        <ReportMetric icon={ClipboardList} label="Tổng công việc" value={tasks.length} color="text-blue-500" bg="bg-blue-50" />
        <ReportMetric icon={CheckCircle} label="Hoàn thành" value={stats.completedTasks} color="text-emerald-500" bg="bg-emerald-50" />
        <ReportMetric icon={AlertTriangle} label="Quá hạn" value={stats.overdueTasks} color="text-red-500" bg="bg-red-50" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Tiến độ công việc theo tháng">
          <div className="flex h-[320px] items-end gap-3 border-l border-slate-200 border-b px-4 pt-6">
            {MONTH_LABELS.map((label, index) => {
              const height = maxDoneValue > 0 ? `${(doneByMonth[index] / maxDoneValue) * 100}%` : '0%';
              return (
                <div key={label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  {doneByMonth[index] > 0 && (
                    <span className="text-[10px] font-bold text-slate-600">{doneByMonth[index]}</span>
                  )}
                  <div
                    className="w-full max-w-10 rounded-t bg-emerald-500 transition-all hover:bg-emerald-600 cursor-pointer"
                    style={{ height: height || '2px', minHeight: '2px' }}
                    title={`${label}: ${doneByMonth[index]} công việc hoàn thành`}
                  />
                  <span className="text-[10px] font-bold text-slate-500">{label}</span>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="Tỉ lệ hoàn thành">
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-6">
            <div className="relative h-44 w-44 rounded-full shadow-inner" style={{ background: pieGradient }}>
              <div className="absolute inset-5 rounded-full bg-white flex items-center justify-center shadow-sm">
                <span className="text-xl font-extrabold text-slate-800">{stats.completionRate ?? 0}%</span>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              {CHART_STATUSES.map(([key, label]) => {
                const count = tasks.filter(t => normalizeStatus(t) === key).length;
                if (count === 0) return null;
                return (
                  <div key={key} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_META[key]?.color || '#bdc3c7' }} />
                    <span>{label}: {count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function ReportMetric({ icon: Icon, label, value, color, bg }) {
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 flex items-center gap-5 hover:shadow-md transition">
      <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${bg}`}>
        <Icon className={`h-7 w-7 ${color}`} />
      </div>
      <div>
        <p className="text-xs text-slate-400 font-semibold uppercase">{label}</p>
        <p className={`text-2xl font-extrabold ${color}`}>{value ?? 0}</p>
      </div>
    </div>
  );
}

/* ─── Settings View ─── */
function SettingsView({ user, showToast, onRefresh }) {
  const [hoTen, setHoTen] = useState(user?.hoTen || '');
  const [email, setEmail] = useState(user?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (newPassword) {
        if (newPassword !== confirmPassword) {
          showToast('Mật khẩu xác nhận không khớp');
          setSaving(false);
          return;
        }
        if (newPassword.length < 6) {
          showToast('Mật khẩu mới phải có ít nhất 6 ký tự');
          setSaving(false);
          return;
        }
      }

      const updateData = { hoTen, email };
      if (newPassword) {
        updateData.matKhau = newPassword;
      }
      await employeeService.update(user._id, updateData);
      showToast('Cập nhật thông tin thành công!');
      
      setNewPassword('');
      setConfirmPassword('');
      onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || 'Lỗi khi cập nhật thông tin');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-7">
      <h1 className="mb-6 text-2xl font-extrabold text-[#071735]">Cài đặt hệ thống</h1>
      
      <div className="max-w-xl">
        <form onSubmit={handleSubmit} className="rounded-xl bg-white p-7 shadow-sm border border-slate-200">
          <h2 className="text-base font-extrabold text-slate-900 mb-6 pb-3 border-b flex items-center gap-2">
            <UserCircle className="h-5 w-5 text-purple-600" />
            Thông tin quản trị viên
          </h2>
          
          <Field label="Họ tên">
            <input
              required
              value={hoTen}
              onChange={e => setHoTen(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
              placeholder="Nhập họ và tên..."
            />
          </Field>

          <Field label="Email">
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
              placeholder="Nhập email..."
            />
          </Field>

          <div className="my-5 border-t border-slate-200" />

          <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Lock className="h-4 w-4 text-slate-500" />
            Đổi mật khẩu (để trống nếu không đổi)
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Mật khẩu mới">
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                placeholder="Nhập mật khẩu mới..."
              />
            </Field>

            <Field label="Xác nhận mật khẩu">
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                placeholder="Nhập lại mật khẩu..."
              />
            </Field>
          </div>

          <div className="flex justify-end pt-6 mt-4 border-t">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-purple-600 px-6 py-2 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60 transition"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Reusable Components ─── */
function ListPage({ title, subtitle, searchPlaceholder, query, setQuery, buttonLabel, onAdd, onRefresh, children }) {
  return (
    <div className="p-7">
      <div className="mb-7 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#071735]">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <div className="flex gap-2">
          {onRefresh && (
            <button 
              type="button" 
              onClick={onRefresh}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <RotateCcw className="h-4 w-4" />
              Làm mới
            </button>
          )}
          {onAdd && (
            <button 
              type="button" 
              onClick={onAdd}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 text-sm font-bold text-white hover:bg-purple-700 transition"
            >
              <Plus className="h-4 w-4" />
              {buttonLabel}
            </button>
          )}
        </div>
      </div>
      <div className="mb-5">
        <SearchInput value={query} onChange={setQuery} placeholder={searchPlaceholder} />
      </div>
      {children}
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full max-w-[280px]">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
        placeholder={placeholder}
        type="search"
      />
    </div>
  );
}

function Select({ value, onChange, children }) {
  return (
    <select
      value={value}
      onChange={event => onChange(event.target.value)}
      className="h-9 min-w-[150px] rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-purple-400"
    >
      {children}
    </select>
  );
}

function DataTable({ columns, rows, emptyMessage }) {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-[0_2px_12px_rgba(15,31,61,0.08)] border border-slate-100">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b bg-slate-50 text-left text-xs font-bold text-slate-500">
              {columns.map(column => (
                <th key={column} className="px-4 py-4">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-slate-400">
                  <span className="inline-flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-slate-300" />
                    {emptyMessage}
                  </span>
                </td>
              </tr>
            ) : (
              rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-b last:border-b-0 hover:bg-slate-50/70 transition">
                  {row.map((cell, cellIndex) => (
                    <td key={`${rowIndex}-${cellIndex}`} className="px-4 py-3.5 text-slate-700">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ActionGroup({ onEdit, onDelete }) {
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={onEdit} className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-50 text-amber-600 hover:bg-amber-100 transition" title="Sửa">
        <Edit2 className="h-3.5 w-3.5" />
      </button>
      <button type="button" onClick={onDelete} className="flex h-7 w-7 items-center justify-center rounded-md bg-red-50 text-red-600 hover:bg-red-100 transition" title="Xóa">
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function StepHeader({ number, title, helper }) {
  return (
    <div className="mb-6 flex items-center gap-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-600 text-sm font-extrabold text-white">{number}</span>
      <h2 className="text-base font-extrabold text-slate-950">{title}</h2>
      {helper && <span className="text-xs text-slate-500">{helper}</span>}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="mb-4 block">
      <span className="mb-2 block text-sm font-bold text-slate-800">{label}</span>
      {children}
    </label>
  );
}

/* ─── Modal Components ─── */
function ModalOverlay({ children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      {children}
    </div>
  );
}

function EmployeeModal({ isOpen, onClose, onSubmit, formData, setFormData, departments, isEdit }) {
  return (
    <ModalOverlay onClose={onClose}>
      <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
        <header className="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">
            {isEdit ? 'Chỉnh sửa nhân viên' : 'Thêm nhân viên mới'}
          </h2>
          <button type="button" onClick={onClose} className="text-white/70 hover:text-white transition">
            <X className="h-5 w-5" />
          </button>
        </header>
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <Field label="Họ tên *">
            <input required value={formData.hoTen} onChange={e => setFormData({ ...formData, hoTen: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100" placeholder="Nhập họ và tên..." />
          </Field>
          <Field label="Tên đăng nhập *">
            <input required disabled={isEdit} value={formData.tenDangNhap} onChange={e => setFormData({ ...formData, tenDangNhap: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400 disabled:bg-slate-50 disabled:text-slate-400" placeholder="Tên tài khoản đăng nhập..." />
          </Field>
          <Field label={isEdit ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu *'}>
            <input required={!isEdit} type="password" value={formData.matKhau} onChange={e => setFormData({ ...formData, matKhau: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400" placeholder="Ít nhất 6 ký tự..." />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Email">
              <input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400" placeholder="email@example.com" />
            </Field>
            <Field label="Số điện thoại">
              <input value={formData.sdt} onChange={e => setFormData({ ...formData, sdt: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400" placeholder="Nhập SĐT..." />
            </Field>
          </div>
          <Field label="Phòng ban">
            <select value={formData.phongBanId} onChange={e => setFormData({ ...formData, phongBanId: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400">
              <option value="">Chọn phòng ban</option>
              {departments.map(d => <option key={d._id} value={d._id}>{d.tenPhongBan}</option>)}
            </select>
          </Field>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="h-10 px-5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition">
              Hủy
            </button>
            <button type="submit" className="h-10 px-5 rounded-lg bg-purple-600 text-white text-sm font-bold hover:bg-purple-700 transition">
              {isEdit ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}

function DepartmentModal({ isOpen, onClose, onSubmit, formData, setFormData, isEdit }) {
  return (
    <ModalOverlay onClose={onClose}>
      <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
        <header className="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">
            {isEdit ? 'Chỉnh sửa phòng ban' : 'Tạo phòng ban mới'}
          </h2>
          <button type="button" onClick={onClose} className="text-white/70 hover:text-white transition">
            <X className="h-5 w-5" />
          </button>
        </header>
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <Field label="Tên phòng ban *">
            <input required value={formData.tenPhongBan} onChange={e => setFormData({ ...formData, tenPhongBan: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100" placeholder="Nhập tên phòng ban..." />
          </Field>
          <Field label="Mô tả">
            <textarea value={formData.moTa} onChange={e => setFormData({ ...formData, moTa: e.target.value })} className="min-h-[100px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100" placeholder="Mô tả nhiệm vụ của phòng ban..." />
          </Field>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="h-10 px-5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition">
              Hủy
            </button>
            <button type="submit" className="h-10 px-5 rounded-lg bg-purple-600 text-white text-sm font-bold hover:bg-purple-700 transition">
              {isEdit ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}

function TaskModal({ isOpen, onClose, onSubmit, formData, setFormData, departments, employees }) {
  return (
    <ModalOverlay onClose={onClose}>
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
        <header className="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">Chỉnh sửa công việc</h2>
          <button type="button" onClick={onClose} className="text-white/70 hover:text-white transition">
            <X className="h-5 w-5" />
          </button>
        </header>
        <form onSubmit={onSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <Field label="Tên công việc *">
            <input required value={formData.tenCongViec} onChange={e => setFormData({ ...formData, tenCongViec: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100" placeholder="Nhập tên công việc..." />
          </Field>
          <Field label="Mô tả công việc">
            <textarea value={formData.moTa} onChange={e => setFormData({ ...formData, moTa: e.target.value })} className="min-h-[80px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-purple-400" placeholder="Mô tả chi tiết..." />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Hạn hoàn thành *">
              <input required type="date" value={formData.hanHoanThanh} onChange={e => setFormData({ ...formData, hanHoanThanh: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400" />
            </Field>
            <Field label="Mức độ ưu tiên">
              <select value={formData.uuTien} onChange={e => setFormData({ ...formData, uuTien: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400">
                <option value="low">Thấp</option>
                <option value="medium">Trung bình</option>
                <option value="high">Cao</option>
                <option value="critical">Khẩn cấp</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Phòng ban">
              <select value={formData.phongBan} onChange={e => setFormData({ ...formData, phongBan: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400">
                <option value="">Chọn phòng ban</option>
                {departments.map(d => <option key={d._id} value={d._id}>{d.tenPhongBan}</option>)}
              </select>
            </Field>
            <Field label="Người thực hiện">
              <select value={formData.nguoiThucHien} onChange={e => setFormData({ ...formData, nguoiThucHien: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400">
                <option value="">Chưa phân công</option>
                {employees.map(e => <option key={e._id} value={e._id}>{e.hoTen}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Trạng thái">
              <select value={formData.trangThai} onChange={e => setFormData({ ...formData, trangThai: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-purple-400">
                <option value="new">Mới tạo</option>
                <option value="assigned">Đã phân công</option>
                <option value="doing">Đang làm</option>
                <option value="pending">Chờ xác nhận</option>
                <option value="done">Hoàn thành</option>
                <option value="overdue">Quá hạn</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </Field>
            <Field label={`Tiến độ: ${formData.dienTichTienDo}%`}>
              <div className="flex items-center gap-2 pt-2">
                <input type="range" min="0" max="100" value={formData.dienTichTienDo} onChange={e => setFormData({ ...formData, dienTichTienDo: Number(e.target.value) })} className="w-full accent-purple-600" />
              </div>
            </Field>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="h-10 px-5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition">
              Hủy
            </button>
            <button type="submit" className="h-10 px-5 rounded-lg bg-purple-600 text-white text-sm font-bold hover:bg-purple-700 transition">
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}

function AssignModal({ isOpen, onClose, onSubmit, task, assigneeId, setAssigneeId, employees }) {
  return (isOpen && task) ? (
    <ModalOverlay onClose={onClose}>
      <div className="relative w-full max-w-sm bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
        <header className="bg-gradient-to-r from-emerald-600 to-emerald-700 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">Phân công công việc</h2>
          <button type="button" onClick={onClose} className="text-white/70 hover:text-white transition">
            <X className="h-5 w-5" />
          </button>
        </header>
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Công việc</span>
            <p className="font-bold text-sm text-slate-800">{task.tenCongViec}</p>
            {task.hanHoanThanh && (
              <p className="text-xs text-slate-500 mt-1">Hạn: {formatDate(task.hanHoanThanh)}</p>
            )}
          </div>
          <Field label="Chọn nhân viên thực hiện">
            <select required value={assigneeId} onChange={e => setAssigneeId(e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100">
              <option value="">Chưa phân công</option>
              {employees.map(e => <option key={e._id} value={e._id}>{e.hoTen}</option>)}
            </select>
          </Field>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="h-10 px-5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition">
              Hủy
            </button>
            <button type="submit" className="h-10 px-5 rounded-lg bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition">
              Phân công
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  ) : null;
}

function TaskDetailModal({ task, onClose }) {
  const status = normalizeStatus(task);
  const statusMeta = STATUS_META[status] || STATUS_META.new;
  const priorityMeta = PRIORITY_META[task.uuTien] || PRIORITY_META.medium;

  return (
    <ModalOverlay onClose={onClose}>
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
        <header className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">Chi tiết công việc</h2>
          <button type="button" onClick={onClose} className="text-white/70 hover:text-white transition">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">{task.tenCongViec}</h3>
            <div className="flex items-center gap-2 mt-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusMeta.bg} ${statusMeta.text}`}>{statusMeta.label}</span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <span className={`h-2 w-2 rounded-full ${priorityMeta.dot}`} />
                {priorityMeta.label}
              </span>
            </div>
          </div>
          
          {task.moTa && (
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase">Mô tả</span>
              <p className="text-sm text-slate-700 mt-1">{task.moTa}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Người thực hiện</span>
              <p className="text-sm font-semibold text-slate-800">{getEmployeeName(task)}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Phòng ban</span>
              <p className="text-sm font-semibold text-slate-800">{task.phongBan?.tenPhongBan || '---'}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Hạn hoàn thành</span>
              <p className="text-sm font-semibold text-slate-800">{formatDate(task.hanHoanThanh)}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Ngày tạo</span>
              <p className="text-sm font-semibold text-slate-800">{formatDate(task.ngayTao || task.createdAt)}</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Tiến độ</span>
              <span className="text-sm font-bold text-purple-700">{task.dienTichTienDo || 0}%</span>
            </div>
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-purple-600 rounded-full transition-all" style={{ width: `${task.dienTichTienDo || 0}%` }} />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t">
            <button type="button" onClick={onClose} className="h-10 px-5 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition">
              Đóng
            </button>
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}

/* ─── Footer ─── */
function Footer() {
  return (
    <footer className="bg-white py-5 text-center text-xs text-slate-400 border-t border-slate-100">
      Innovating the Future, Empowering Your Vision.
    </footer>
  );
}
