import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Briefcase,
  CalendarDays,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  FileSpreadsheet,
  Filter,
  Home,
  ListChecks,
  Mail,
  Moon,
  MoreVertical,
  Search,
  Settings2,
  ShieldAlert,
  TrendingUp,
  UserCircle,
  LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notificationService, taskService } from '../services/index.js';

const STATUS_META = {
  new: { label: 'Chờ thực hiện', color: '#8e44ad', bg: 'bg-purple-100', text: 'text-purple-700' },
  assigned: { label: 'Chờ thực hiện', color: '#8e44ad', bg: 'bg-purple-100', text: 'text-purple-700' },
  pending: { label: 'Chờ thực hiện', color: '#8e44ad', bg: 'bg-purple-100', text: 'text-purple-700' },
  confirm: { label: 'Chờ thực hiện', color: '#f39c12', bg: 'bg-amber-100', text: 'text-amber-700' },
  doing: { label: 'Đang thực hiện', color: '#4a90e2', bg: 'bg-blue-100', text: 'text-blue-700' },
  done: { label: 'Hoàn thành', color: '#27ae60', bg: 'bg-emerald-100', text: 'text-emerald-700' },
  overdue: { label: 'Quá hạn', color: '#e74c3c', bg: 'bg-red-100', text: 'text-red-700' },
  cancelled: { label: 'Hủy', color: '#bdc3c7', bg: 'bg-slate-100', text: 'text-slate-600' }
};

const PRIORITY_META = {
  critical: { label: 'Khẩn cấp', className: 'bg-red-100 text-red-700' },
  high: { label: 'Cao', className: 'bg-orange-100 text-orange-700' },
  medium: { label: 'Trung bình', className: 'bg-amber-100 text-amber-700' },
  low: { label: 'Thấp', className: 'bg-blue-100 text-blue-700' }
};

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', path: '/user', icon: Home },
  { id: 'tasks', label: 'Công việc của tôi', path: '/user/tasks', icon: ListChecks },
  { id: 'calendar', label: 'Lịch làm việc', path: '/user/calendar', icon: CalendarDays },
  { id: 'reports', label: 'Báo cáo', path: '/user/reports', icon: ClipboardList }
];

const CHART_STATUSES = [
  ['doing', 'Đang thực hiện'],
  ['pending', 'Chờ thực hiện'],
  ['confirm', 'Chưa hoàn thành'],
  ['done', 'Hoàn thành'],
  ['overdue', 'Quá hạn'],
  ['cancelled', 'Hủy']
];

const DAY_LABELS = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const MONTH_LABELS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];

function normalizeStatus(task) {
  if (task.trangThai === 'done' || task.trangThai === 'cancelled') return task.trangThai;

  if (task.hanHoanThanh) {
    const dueDate = new Date(task.hanHoanThanh);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (dueDate < today) return 'overdue';
  }

  if (task.trangThai === 'doing') return 'doing';
  if (task.trangThai === 'confirm') return 'confirm';
  return 'pending';
}

function formatDate(date) {
  if (!date) return 'Không có hạn';
  return new Date(date).toLocaleDateString('vi-VN');
}

function getFirstName(name) {
  if (!name) return 'bạn';
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1];
}

function buildPieGradient(items) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (!total) return '#e5e7eb';

  let cursor = 0;
  const segments = items
    .filter(item => item.value > 0)
    .map(item => {
      const start = cursor;
      cursor += (item.value / total) * 100;
      return `${item.color} ${start}% ${cursor}%`;
    });

  return `conic-gradient(${segments.join(', ')})`;
}

function getTasksByMonth(tasks, statusKey) {
  return MONTH_LABELS.map((_, monthIndex) => (
    tasks.filter(task => {
      const normalized = normalizeStatus(task);
      const date = task.hanHoanThanh ? new Date(task.hanHoanThanh) : new Date(task.ngayTao || task.createdAt);
      return normalized === statusKey && date.getMonth() === monthIndex;
    }).length
  ));
}

export default function UserDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [deadlineFilter, setDeadlineFilter] = useState('');
  const [calendarDate, setCalendarDate] = useState(new Date());

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [taskForm, setTaskForm] = useState({ trangThai: 'new', dienTichTienDo: 0, ghiChu: '' });

  const handleOpenTask = (task) => {
    setActiveTask(task);
    setTaskForm({
      trangThai: task.trangThai || 'new',
      dienTichTienDo: task.dienTichTienDo || 0,
      ghiChu: task.ghiChu || ''
    });
    setShowTaskModal(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    try {
      await taskService.update(activeTask._id, {
        trangThai: taskForm.trangThai,
        dienTichTienDo: Number(taskForm.dienTichTienDo),
        ghiChu: taskForm.ghiChu
      });
      if (taskForm.trangThai !== activeTask.trangThai) {
        await taskService.updateStatus(activeTask._id, {
          trangThaiMoi: taskForm.trangThai,
          lyDo: 'Nhân viên cập nhật trạng thái'
        });
      }
      setToast('Cập nhật công việc thành công!');
      setTimeout(() => setToast(''), 3000);
      setShowTaskModal(false);
      loadData();
    } catch (err) {
      setToast('Lỗi khi cập nhật công việc');
      setTimeout(() => setToast(''), 3000);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setToast('');

    const [tasksRes, notifRes] = await Promise.allSettled([
      taskService.getAll({ nguoiThucHien: user?._id }),
      notificationService.getAll()
    ]);

    if (tasksRes.status === 'fulfilled') {
      setTasks(tasksRes.value.data.tasks || []);
    } else {
      setTasks([]);
      setToast('Lỗi tải công việc: Failed to fetch');
      console.error('Failed to load tasks:', tasksRes.reason);
    }

    if (notifRes.status === 'fulfilled') {
      setNotifications(notifRes.value.data.notifications || []);
    } else {
      setNotifications([]);
      console.error('Failed to load notifications:', notifRes.reason);
    }

    setLoading(false);
  };

  const stats = useMemo(() => {
    const counts = {
      total: tasks.length,
      doing: 0,
      pending: 0,
      confirm: 0,
      done: 0,
      overdue: 0,
      cancelled: 0
    };

    tasks.forEach(task => {
      const status = normalizeStatus(task);
      counts[status] = (counts[status] || 0) + 1;
    });

    return counts;
  }, [tasks]);

  const filteredTasks = useMemo(() => tasks.filter(task => {
    const normalized = normalizeStatus(task);
    const matchesSearch = task.tenCongViec?.toLowerCase().includes(searchTerm.toLowerCase())
      || task.moTa?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || normalized === statusFilter;
    const matchesPriority = priorityFilter === 'all' || task.uuTien === priorityFilter;
    const matchesDeadline = !deadlineFilter
      || (task.hanHoanThanh && new Date(task.hanHoanThanh).toISOString().slice(0, 10) === deadlineFilter);

    return matchesSearch && matchesStatus && matchesPriority && matchesDeadline;
  }), [deadlineFilter, priorityFilter, searchTerm, statusFilter, tasks]);

  const unreadCount = notifications.filter(notification => !notification.daDoc).length;
  const activePage = location.pathname.includes('/tasks')
    ? 'tasks'
    : location.pathname.includes('/calendar')
      ? 'calendar'
      : location.pathname.includes('/reports')
        ? 'reports'
        : 'home';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-100">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#eef1f5] text-[#0f1f3d]">
      <aside className="flex w-[200px] flex-shrink-0 flex-col bg-[#19233f] text-white">
        <div className="flex h-[78px] items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4a90e2]">
            <Briefcase className="h-5 w-5" />
          </div>
          <span className="text-base font-bold">TaskTruck</span>
        </div>

        <nav className="flex-1 space-y-1 px-2 pt-4">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = activePage === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.path)}
                className={`flex h-11 w-full items-center gap-3 rounded-lg px-5 text-left text-sm font-semibold transition ${
                  isActive ? 'bg-[#4a90e2] text-white' : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-1 text-sm font-semibold text-blue-100 hover:bg-white/10"
          >
            <LogOut className="h-5 w-5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[58px] flex-shrink-0 items-center justify-end border-b border-slate-200 bg-white px-5">
          <div className="flex items-center gap-3">
            <TopIcon icon={Moon} />
            <TopIcon icon={Mail} />
            <button type="button" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-500">
              <UserCircle className="h-7 w-7" />
            </div>
            <button type="button" className="flex items-center gap-2 text-left">
              <span>
                <span className="block text-sm font-bold text-slate-900">{user?.hoTen || 'Nhân viên'}</span>
                <span className="block text-right text-xs text-slate-500">Nhân viên</span>
              </span>
              <ChevronDown className="h-4 w-4 text-slate-500" />
            </button>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-auto">
          {activePage === 'home' && <HomeView stats={stats} tasks={tasks} user={user} />}
          {activePage === 'tasks' && (
            <TasksView
              deadlineFilter={deadlineFilter}
              filteredTasks={filteredTasks}
              priorityFilter={priorityFilter}
              searchTerm={searchTerm}
              setDeadlineFilter={setDeadlineFilter}
              setPriorityFilter={setPriorityFilter}
              setSearchTerm={setSearchTerm}
              setStatusFilter={setStatusFilter}
              statusFilter={statusFilter}
              onEditTask={handleOpenTask}
            />
          )}
          {activePage === 'calendar' && (
            <CalendarView 
              calendarDate={calendarDate} 
              setCalendarDate={setCalendarDate} 
              tasks={tasks} 
              onEditTask={handleOpenTask}
            />
          )}
          {activePage === 'reports' && <ReportsView stats={stats} tasks={tasks} />}
          <Footer />
        </main>
      </section>

      {showTaskModal && activeTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <header className="bg-blue-50 px-6 py-4 border-b border-blue-100">
              <h2 className="text-base font-bold text-[#0f1f3d]">Cập nhật công việc</h2>
            </header>
            <form onSubmit={handleSaveTask} className="p-6 space-y-4">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Tên công việc</span>
                <p className="font-bold text-sm text-slate-800">{activeTask.tenCongViec}</p>
              </div>
              {activeTask.moTa && (
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Mô tả</span>
                  <p className="text-xs text-slate-600 line-clamp-3">{activeTask.moTa}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Hạn chót</span>
                  <p className="text-xs font-semibold text-slate-700">{formatDate(activeTask.hanHoanThanh)}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Độ ưu tiên</span>
                  <span className={`inline-block mt-0.5 rounded px-2 py-0.5 text-[10px] font-bold ${PRIORITY_META[activeTask.uuTien]?.className || ''}`}>
                    {PRIORITY_META[activeTask.uuTien]?.label || 'Trung bình'}
                  </span>
                </div>
              </div>
              <div className="my-4 border-t border-slate-100" />
              <label className="block">
                <span className="mb-2 block text-xs font-bold text-slate-700">Trạng thái công việc</span>
                <select
                  value={taskForm.trangThai}
                  onChange={e => setTaskForm({ ...taskForm, trangThai: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-400 bg-white"
                >
                  <option value="doing">Đang làm</option>
                  <option value="pending">Chờ xác nhận</option>
                  <option value="done">Hoàn thành</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-bold text-slate-700">Tiến độ thực tế: {taskForm.dienTichTienDo}%</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={taskForm.dienTichTienDo}
                  onChange={e => setTaskForm({ ...taskForm, dienTichTienDo: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-bold text-slate-700">Ghi chú công việc</span>
                <textarea
                  value={taskForm.ghiChu}
                  onChange={e => setTaskForm({ ...taskForm, ghiChu: e.target.value })}
                  className="min-h-[80px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-400"
                  placeholder="Ghi chú tiến độ hoặc khó khăn..."
                />
              </label>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="h-10 px-5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg bg-[#4a90e2] text-white text-sm font-bold hover:bg-blue-600 transition"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-7 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-xl flex items-center gap-2">
          <CheckCircle className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

function TopIcon({ icon: Icon }) {
  return (
    <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
      <Icon className="h-5 w-5" />
    </button>
  );
}

function HomeView({ stats, tasks, user }) {
  const pieItems = CHART_STATUSES.map(([key]) => ({
    value: stats[key] || 0,
    color: STATUS_META[key]?.color || '#bdc3c7'
  }));
  const pieGradient = buildPieGradient(pieItems);

  return (
    <div className="p-7">
      <div className="mb-7">
        <h1 className="text-2xl font-extrabold text-[#0f1f3d]">Xin chào, {getFirstName(user?.hoTen)}!</h1>
        <p className="mt-1 text-sm text-slate-500">Chúc bạn một ngày làm việc hiệu quả!</p>
      </div>

      <div className="mb-7 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard icon={ClipboardList} iconBg="bg-blue-100" iconColor="text-blue-500" label="Tổng công việc" value={stats.total} />
        <MetricCard icon={Clock} iconBg="bg-emerald-100" iconColor="text-emerald-500" label="Đang thực hiện" value={stats.doing} />
        <MetricCard icon={Clock} iconBg="bg-amber-100" iconColor="text-amber-500" label="Chờ thực hiện" value={stats.pending} />
        <MetricCard icon={CheckCircle} iconBg="bg-purple-100" iconColor="text-purple-500" label="Hoàn thành" value={stats.done} />
        <MetricCard icon={AlertTriangle} iconBg="bg-red-100" iconColor="text-red-500" label="Quá hạn" value={stats.overdue} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel title="Tỉ lệ công việc">
          <div className="flex min-h-[390px] flex-col items-center justify-center">
            <div
              className="h-56 w-56 rounded-full"
              style={{ background: pieGradient }}
            />
            <Legend items={CHART_STATUSES.map(([key, label]) => ({ label, color: STATUS_META[key]?.color || '#bdc3c7' }))} />
          </div>
        </Panel>

        <Panel title="Trạng thái công việc theo tháng">
          <HorizontalMonthChart tasks={tasks} />
        </Panel>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, iconBg, iconColor, label, value }) {
  return (
    <div className="rounded-lg bg-white px-5 py-6 shadow-[0_2px_8px_rgba(15,31,61,0.12)]">
      <div className="flex items-center gap-4">
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-3xl font-extrabold leading-none text-[#0f1f3d]">{value}</p>
          <p className="mt-1 text-xs text-slate-500">Công việc</p>
        </div>
      </div>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="rounded-lg bg-white p-6 shadow-[0_2px_8px_rgba(15,31,61,0.10)]">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-base font-extrabold text-[#0f1f3d]">{title}</h2>
        <Settings2 className="h-4 w-4 text-slate-500" />
      </div>
      {children}
    </section>
  );
}

function Legend({ items }) {
  return (
    <div className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-slate-600">
      {items.map(item => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

function HorizontalMonthChart({ tasks }) {
  const doneByMonth = getTasksByMonth(tasks, 'done');
  const doingByMonth = getTasksByMonth(tasks, 'doing');
  const overdueByMonth = getTasksByMonth(tasks, 'overdue');
  const maxValue = Math.max(2, ...doneByMonth, ...doingByMonth, ...overdueByMonth);

  return (
    <div className="min-h-[390px] pt-1">
      <div className="space-y-6">
        {MONTH_LABELS.slice(0, 6).map((label, index) => {
          const doneWidth = `${(doneByMonth[index] / maxValue) * 100}%`;
          const doingWidth = `${(doingByMonth[index] / maxValue) * 100}%`;
          const overdueWidth = `${(overdueByMonth[index] / maxValue) * 100}%`;

          return (
            <div key={label} className="grid grid-cols-[36px_1fr] items-center gap-3">
              <span className="text-xs text-slate-500">{label}</span>
              <div className="relative h-9 overflow-hidden rounded-sm bg-[repeating-linear-gradient(to_right,#edf0f4_0,#edf0f4_1px,transparent_1px,transparent_10%)]">
                <div className="absolute top-1 h-2 rounded-sm bg-[#27ae60]" style={{ width: doneWidth }} />
                <div className="absolute top-3.5 h-2 rounded-sm bg-[#4a90e2]" style={{ width: doingWidth }} />
                <div className="absolute top-6 h-2 rounded-sm bg-[#e74c3c]" style={{ width: overdueWidth }} />
              </div>
            </div>
          );
        })}
      </div>
      <Legend
        items={[
          { label: 'Hoàn thành', color: '#27ae60' },
          { label: 'Đang thực hiện', color: '#4a90e2' },
          { label: 'Quá hạn', color: '#e74c3c' }
        ]}
      />
    </div>
  );
}

function TasksView({
  deadlineFilter,
  filteredTasks,
  priorityFilter,
  searchTerm,
  setDeadlineFilter,
  setPriorityFilter,
  setSearchTerm,
  setStatusFilter,
  statusFilter,
  onEditTask
}) {
  const columns = [
    { id: 'todo', title: 'Cần làm', statuses: ['pending', 'confirm', 'overdue'] },
    { id: 'doing', title: 'Đang làm', statuses: ['doing'] },
    { id: 'done', title: 'Hoàn thành', statuses: ['done'] }
  ];

  return (
    <div className="p-7">
      <PageTitle title="Công việc của tôi" subtitle="Danh sách công việc được giao cho bạn" />

      <div className="mb-3 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative w-full max-w-[240px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={searchTerm}
            onChange={event => setSearchTerm(event.target.value)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm outline-none focus:border-blue-400"
            placeholder="Tìm kiếm công việc..."
            type="search"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'Tất cả'],
            ['doing', 'Đang thực hiện'],
            ['pending', 'Chờ thực hiện'],
            ['done', 'Hoàn thành'],
            ['overdue', 'Quá hạn']
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`h-8 rounded-full border px-5 text-sm ${
                statusFilter === key ? 'border-[#4a90e2] bg-[#4a90e2] text-white' : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700">
          <Filter className="h-4 w-4" />
          Lọc nâng cao:
        </span>
        <select
          value={priorityFilter}
          onChange={event => setPriorityFilter(event.target.value)}
          className="h-9 min-w-[180px] rounded-md border border-slate-300 bg-white px-3 text-sm outline-none"
        >
          <option value="all">Tất cả ưu tiên</option>
          <option value="critical">Khẩn cấp</option>
          <option value="high">Cao</option>
          <option value="medium">Trung bình</option>
          <option value="low">Thấp</option>
        </select>
        <label className="text-sm text-slate-500" htmlFor="deadline">Deadline:</label>
        <input
          id="deadline"
          value={deadlineFilter}
          onChange={event => setDeadlineFilter(event.target.value)}
          type="date"
          className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none"
        />
        <button
          type="button"
          onClick={() => {
            setPriorityFilter('all');
            setDeadlineFilter('');
          }}
          className="h-9 rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-700"
        >
          Xóa lọc
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {columns.map(column => {
          const columnTasks = filteredTasks.filter(task => column.statuses.includes(normalizeStatus(task)));

          return (
            <section key={column.id} className="min-h-[74px] rounded-lg bg-slate-50 p-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#0f1f3d]">{column.title}</h2>
                <MoreVertical className="h-5 w-5 text-slate-400" />
              </div>
              <div className="space-y-3">
                {columnTasks.map(task => (
                  <TaskCard key={task._id} task={task} onClick={() => onEditTask(task)} />
                ))}
                {columnTasks.length === 0 && <div className="h-16 rounded-lg bg-white/60" />}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function TaskCard({ task, onClick }) {
  const status = normalizeStatus(task);
  const statusMeta = STATUS_META[status] || STATUS_META.pending;
  const priorityMeta = PRIORITY_META[task.uuTien] || PRIORITY_META.medium;
  const progress = Math.min(100, Math.max(0, Number(task.dienTichTienDo) || (status === 'done' ? 100 : 0)));

  return (
    <article 
      onClick={onClick}
      className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition cursor-pointer hover:-translate-y-0.5 transform duration-150"
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <h3 className="text-sm font-bold text-slate-900">{task.tenCongViec}</h3>
        <span className={`rounded-full px-2 py-1 text-[11px] font-bold ${statusMeta.bg} ${statusMeta.text}`}>
          {statusMeta.label}
        </span>
      </div>
      {task.moTa && <p className="mb-3 line-clamp-2 text-xs text-slate-500">{task.moTa}</p>}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2 py-1 font-semibold ${priorityMeta.className}`}>
          {priorityMeta.label}
        </span>
        <span className="text-slate-500">Hạn: {formatDate(task.hanHoanThanh)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-[#4a90e2]" style={{ width: `${progress}%` }} />
      </div>
    </article>
  );
}

function CalendarView({ calendarDate, setCalendarDate, tasks }) {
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

  return (
    <div className="p-7">
      <PageTitle title="Lịch làm việc" subtitle="Lịch hiển thị các deadline công việc của bạn" />

      <div className="mb-6 grid grid-cols-1 items-center gap-4 xl:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-3">
          <div className="flex overflow-hidden rounded-md">
            <button type="button" onClick={() => moveMonth(-1)} className="flex h-10 w-[47px] items-center justify-center bg-[#243653] text-white">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => moveMonth(1)} className="flex h-10 w-[47px] items-center justify-center bg-[#243653] text-white">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setCalendarDate(new Date())}
            className="h-10 rounded-md bg-slate-500 px-4 text-sm font-bold text-white"
          >
            today
          </button>
        </div>
        <h1 className="text-center text-3xl font-extrabold text-zinc-800">
          tháng {month + 1} năm {year}
        </h1>
        <div className="flex justify-start xl:justify-end">
          <div className="flex overflow-hidden rounded-md">
            {['month', 'week', 'list'].map((view, index) => (
              <button
                key={view}
                type="button"
                className={`h-10 px-4 text-sm font-semibold text-white ${index === 0 ? 'bg-black' : 'bg-[#243653]'}`}
              >
                {view}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-hidden border border-slate-300 bg-white">
        <div className="grid grid-cols-7 border-b border-slate-300">
          {DAY_LABELS.map(label => (
            <div key={label} className="h-7 border-r border-slate-300 text-center text-sm font-extrabold last:border-r-0">
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map(date => (
            <CalendarCell key={date.toISOString()} date={date} month={month} tasks={tasks} />
          ))}
        </div>
      </div>
    </div>
  );
}

function CalendarCell({ date, month, tasks }) {
  const dayTasks = tasks.filter(task => {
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
    <div className={`min-h-[112px] border-b border-r border-slate-300 p-1 last:border-r-0 ${isToday ? 'bg-[#f8f4d7]' : 'bg-white'}`}>
      <div className={`mb-2 text-right text-sm ${outside ? 'text-slate-400' : 'text-slate-900'}`}>{date.getDate()}</div>
      <div className="space-y-1">
        {dayTasks.slice(0, 3).map(task => {
          const status = normalizeStatus(task);
          const color = STATUS_META[status]?.color || '#95a5a6';

          return (
            <div
              key={task._id}
              className="truncate rounded-sm px-1.5 py-0.5 text-xs font-bold text-white"
              style={{ backgroundColor: color }}
              title={task.tenCongViec}
            >
              {task.tenCongViec}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReportsView({ stats, tasks }) {
  const doneByMonth = getTasksByMonth(tasks, 'done');
  const maxValue = Math.max(2, ...doneByMonth);

  const handleExportExcel = () => {
    const headers = 'STT,Tên công việc,Mô tả,Ưu tiên,Tiến độ (%),Trạng thái,Deadline\n';
    const rows = tasks.map((t, idx) => {
      const name = t.tenCongViec?.replace(/"/g, '""') || '';
      const desc = t.moTa?.replace(/"/g, '""') || '';
      const prio = t.uuTien === 'critical' ? 'Khẩn cấp' : t.uuTien === 'high' ? 'Cao' : t.uuTien === 'medium' ? 'Trung bình' : 'Thấp';
      const status = t.trangThai === 'done' ? 'Hoàn thành' : t.trangThai === 'doing' ? 'Đang thực hiện' : 'Chờ thực hiện';
      const deadline = t.hanHoanThanh ? new Date(t.hanHoanThanh).toLocaleDateString('vi-VN') : '---';
      return `${idx + 1},"${name}","${desc}",${prio},${t.dienTichTienDo || 0},${status},${deadline}`;
    }).join('\n');

    const csvContent = '\uFEFF' + headers + rows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `TaskTruck_Bao_Cao_Ca_Nhan_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <div className="p-7 print:p-0 print:bg-white" id="user-report-view">
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #user-report-view, #user-report-view * {
            visibility: visible;
          }
          #user-report-view {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between no-print">
        <PageTitle title="Báo cáo cá nhân" />
        <div className="flex gap-2">
          <button 
            type="button" 
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1 rounded-lg bg-red-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-600 transition"
          >
            <Download className="h-4 w-4" />
            Xuất PDF
          </button>
          <button 
            type="button" 
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Xuất Excel
          </button>
        </div>
      </div>

      <div className="mb-7 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ReportMetric icon={CheckCircle} label="Công việc hoàn thành" value={stats.done} color="text-emerald-500" />
        <ReportMetric icon={TrendingUp} label="Đang thực hiện" value={stats.doing} color="text-blue-500" />
        <ReportMetric icon={ShieldAlert} label="Quá hạn" value={stats.overdue} color="text-red-500" />
      </div>

      <section className="rounded-lg bg-white p-6 shadow-[0_2px_8px_rgba(15,31,61,0.10)] border border-slate-200">
        <h2 className="mb-6 text-base font-extrabold text-[#0f1f3d]">Tiến độ hoàn thành theo tháng</h2>
        <div className="flex h-[420px] items-end gap-8 border-l border-slate-200 border-b px-8">
          {MONTH_LABELS.map((label, index) => {
            const height = `${(doneByMonth[index] / maxValue) * 100}%`;

            return (
              <div key={label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="w-full max-w-16 rounded-t-md bg-[#27ae60] transition-all hover:bg-emerald-600" style={{ height }} title={`${doneByMonth[index]} công việc`} />
                <span className="text-xs text-slate-500">{label}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function ReportMetric({ icon: Icon, label, value, color }) {
  return (
    <div className="rounded-lg bg-white py-7 text-center shadow-[0_2px_8px_rgba(15,31,61,0.12)]">
      <Icon className={`mx-auto mb-3 h-8 w-8 ${color}`} />
      <p className={`text-3xl font-extrabold ${color}`}>{value}</p>
      <p className="mt-2 text-sm text-slate-500">{label}</p>
    </div>
  );
}

function PageTitle({ title, subtitle }) {
  return (
    <div className="mb-7">
      <h1 className="text-2xl font-extrabold text-[#0f1f3d]">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
  );
}

function Footer() {
  return (
    <footer className="bg-white py-5 text-center text-xs text-slate-400">
      Where Ideas Take Shape.
    </footer>
  );
}
