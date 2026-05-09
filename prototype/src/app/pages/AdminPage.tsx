import { useState } from "react";
import { FileText, Search, Filter, Download, RefreshCw, X, DollarSign, TrendingUp, CheckCircle, AlertCircle } from "lucide-react";

type JobStatus = "PENDING_PAYMENT" | "PAID" | "PROCESSING" | "COMPLETED" | "FAILED" | "REFUNDED";

interface Job {
  id: string;
  email: string;
  taskType: string;
  fileName: string;
  status: JobStatus;
  price: number;
  apiCost: number;
  margin: number;
  createdAt: string;
  completedAt?: string;
}

const mockJobs: Job[] = [
  {
    id: "abc123",
    email: "user1@example.com",
    taskType: "Dịch tài liệu",
    fileName: "research-paper.pdf",
    status: "COMPLETED",
    price: 68000,
    apiCost: 0.65,
    margin: 74.2,
    createdAt: "2026-05-09 10:30",
    completedAt: "2026-05-09 16:45",
  },
  {
    id: "def456",
    email: "user2@example.com",
    taskType: "Tóm tắt 1 file",
    fileName: "academic-book.pdf",
    status: "PROCESSING",
    price: 25000,
    apiCost: 0.22,
    margin: 71.5,
    createdAt: "2026-05-09 14:20",
  },
  {
    id: "ghi789",
    email: "user3@example.com",
    taskType: "Tổng hợp nhiều file",
    fileName: "20 papers.zip",
    status: "PAID",
    price: 180000,
    apiCost: 1.85,
    margin: 74.7,
    createdAt: "2026-05-09 15:00",
  },
  {
    id: "jkl012",
    email: "user4@example.com",
    taskType: "Dịch tài liệu",
    fileName: "technical-manual.docx",
    status: "FAILED",
    price: 45000,
    apiCost: 0.42,
    margin: 0,
    createdAt: "2026-05-08 09:15",
  },
];

export function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [jobs, setJobs] = useState<Job[]>(mockJobs);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [statusFilter, setStatusFilter] = useState<JobStatus | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const handleLogin = () => {
    if (password === "admin123") {
      setIsAuthenticated(true);
    } else {
      alert("Mật khẩu không đúng");
    }
  };

  const filteredJobs = jobs.filter(job => {
    const matchesStatus = statusFilter === "ALL" || job.status === statusFilter;
    const matchesSearch = job.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.fileName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const stats = {
    totalJobs: jobs.length,
    completedJobs: jobs.filter(j => j.status === "COMPLETED").length,
    totalRevenue: jobs.filter(j => j.status === "COMPLETED").reduce((sum, j) => sum + j.price, 0),
    avgMargin: jobs.filter(j => j.status === "COMPLETED").reduce((sum, j) => sum + j.margin, 0) / jobs.filter(j => j.status === "COMPLETED").length,
  };

  const getStatusBadge = (status: JobStatus) => {
    const styles = {
      PENDING_PAYMENT: "bg-muted text-muted-foreground",
      PAID: "bg-primary/10 text-primary",
      PROCESSING: "bg-secondary/10 text-secondary",
      COMPLETED: "bg-chart-3/10 text-chart-3",
      FAILED: "bg-destructive/10 text-destructive",
      REFUNDED: "bg-muted text-muted-foreground",
    };
    const labels = {
      PENDING_PAYMENT: "Chờ thanh toán",
      PAID: "Đã thanh toán",
      PROCESSING: "Đang xử lý",
      COMPLETED: "Hoàn thành",
      FAILED: "Lỗi",
      REFUNDED: "Đã hoàn tiền",
    };
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="bg-card border border-border rounded-xl p-8 w-full max-w-md">
          <div className="flex items-center gap-2 mb-6">
            <FileText className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-semibold">Admin Dashboard</h1>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Mật khẩu</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleLogin()}
              placeholder="Nhập mật khẩu admin"
              className="w-full px-4 py-3 border border-border rounded-lg bg-input-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <button
            onClick={handleLogin}
            className="w-full bg-primary text-primary-foreground px-6 py-3 rounded-lg hover:opacity-90 transition"
          >
            Đăng nhập
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" />
            <span className="text-lg font-semibold">Trạm Dịch Admin</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="/" className="text-sm text-muted-foreground hover:text-foreground">
              Về trang chủ
            </a>
            <button
              onClick={() => setIsAuthenticated(false)}
              className="text-sm text-destructive hover:text-destructive/80"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Tổng công việc</span>
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <div className="text-3xl font-bold">{stats.totalJobs}</div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Hoàn thành</span>
              <CheckCircle className="w-5 h-5 text-chart-3" />
            </div>
            <div className="text-3xl font-bold">{stats.completedJobs}</div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Doanh thu</span>
              <DollarSign className="w-5 h-5 text-secondary" />
            </div>
            <div className="text-3xl font-bold">{(stats.totalRevenue / 1000).toFixed(0)}K</div>
            <div className="text-xs text-muted-foreground mt-1">VND</div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Margin TB</span>
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <div className="text-3xl font-bold">{stats.avgMargin.toFixed(1)}%</div>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-card border border-border rounded-xl p-6 mb-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                <Search className="w-4 h-4 inline mr-2" />
                Tìm kiếm
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Email, Job ID, tên file..."
                className="w-full px-4 py-2 border border-border rounded-lg bg-input-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                <Filter className="w-4 h-4 inline mr-2" />
                Lọc theo trạng thái
              </label>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as JobStatus | "ALL")}
                className="w-full px-4 py-2 border border-border rounded-lg bg-input-background focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="ALL">Tất cả</option>
                <option value="PENDING_PAYMENT">Chờ thanh toán</option>
                <option value="PAID">Đã thanh toán</option>
                <option value="PROCESSING">Đang xử lý</option>
                <option value="COMPLETED">Hoàn thành</option>
                <option value="FAILED">Lỗi</option>
                <option value="REFUNDED">Đã hoàn tiền</option>
              </select>
            </div>
          </div>
        </div>

        {/* Jobs Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium">Job ID</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Loại</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">File</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Trạng thái</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Giá</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Margin</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Tạo lúc</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredJobs.map(job => (
                  <tr key={job.id} className="border-b border-border hover:bg-muted/50 transition">
                    <td className="px-4 py-3 text-sm font-mono">{job.id}</td>
                    <td className="px-4 py-3 text-sm">{job.email}</td>
                    <td className="px-4 py-3 text-sm">{job.taskType}</td>
                    <td className="px-4 py-3 text-sm max-w-[150px] truncate">{job.fileName}</td>
                    <td className="px-4 py-3">{getStatusBadge(job.status)}</td>
                    <td className="px-4 py-3 text-sm font-medium">{job.price.toLocaleString()}đ</td>
                    <td className="px-4 py-3 text-sm">{job.margin.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{job.createdAt}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setSelectedJob(job)}
                        className="text-primary hover:text-primary/80 text-sm"
                      >
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredJobs.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              Không tìm thấy công việc nào
            </div>
          )}
        </div>
      </div>

      {/* Job Detail Modal */}
      {selectedJob && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-card border-b border-border px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Chi tiết công việc</h2>
              <button
                onClick={() => setSelectedJob(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Job ID</div>
                  <div className="font-mono">{selectedJob.id}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Trạng thái</div>
                  {getStatusBadge(selectedJob.status)}
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Email</div>
                  <div>{selectedJob.email}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Loại công việc</div>
                  <div>{selectedJob.taskType}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">File gốc</div>
                  <div>{selectedJob.fileName}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Giá</div>
                  <div className="font-medium">{selectedJob.price.toLocaleString()} VND</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Chi phí API</div>
                  <div>${selectedJob.apiCost.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Margin</div>
                  <div>{selectedJob.margin.toFixed(1)}%</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Tạo lúc</div>
                  <div>{selectedJob.createdAt}</div>
                </div>
                {selectedJob.completedAt && (
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Hoàn thành lúc</div>
                    <div>{selectedJob.completedAt}</div>
                  </div>
                )}
              </div>

              <div className="border-t border-border pt-6">
                <h3 className="font-semibold mb-4">Thao tác quản trị</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button className="border border-border px-4 py-2 rounded-lg hover:bg-muted transition flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4" />
                    Retry
                  </button>
                  <button className="border border-border px-4 py-2 rounded-lg hover:bg-muted transition flex items-center justify-center gap-2">
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                  <button className="border border-destructive text-destructive px-4 py-2 rounded-lg hover:bg-destructive/10 transition flex items-center justify-center gap-2">
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                  <button className="border border-border px-4 py-2 rounded-lg hover:bg-muted transition flex items-center justify-center gap-2">
                    <DollarSign className="w-4 h-4" />
                    Refund
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
