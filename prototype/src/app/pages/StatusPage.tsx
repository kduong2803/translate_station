import { useState, useEffect } from "react";
import { useParams } from "react-router";
import { FileText, Loader2, CheckCircle, Download, Clock, AlertCircle, Mail } from "lucide-react";
import {
  type JobStatus,
  formatFileSize,
  getJob,
  getProcessingSteps,
  getTaskLabel,
  updateJob,
} from "../lib/mockFlow";

export function StatusPage() {
  const { jobId } = useParams();
  const initialJob = getJob(jobId);
  const [job, setJob] = useState(initialJob);
  const [status, setStatus] = useState<JobStatus>(initialJob?.status === "PAID" ? "PROCESSING" : initialJob?.status ?? "PROCESSING");
  const [progress, setProgress] = useState(25);
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    if (!job) return;

    if (job.status === "PENDING_PAYMENT") {
      setStatus("PENDING_PAYMENT");
      return;
    }

    const processingJob = updateJob(job.jobId, { status: "PROCESSING" });
    if (processingJob) setJob(processingJob);

    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 95) return prev;
        return prev + 5;
      });
    }, 1500);

    const completionTimeout = setTimeout(() => {
      const completedJob = updateJob(job.jobId, {
        status: "COMPLETED",
        completedAt: new Date().toISOString(),
      });
      if (completedJob) setJob(completedJob);
      setStatus("COMPLETED");
      setProgress(100);
      setEmailSent(true);
    }, 9000);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(completionTimeout);
    };
  }, [jobId]);

  const getStatusInfo = () => {
    switch (status) {
      case "PENDING_PAYMENT":
        return {
          icon: <Clock className="w-8 h-8 text-primary" />,
          title: "Chờ thanh toán",
          description: "Đơn hàng chưa được xác nhận thanh toán.",
          color: "primary",
        };
      case "PAID":
        return {
          icon: <Clock className="w-8 h-8 text-primary" />,
          title: "Đã thanh toán",
          description: "Đang chờ xử lý...",
          color: "primary",
        };
      case "PROCESSING":
        return {
          icon: <Loader2 className="w-8 h-8 text-secondary animate-spin" />,
          title: "Đang xử lý",
          description: "AI đang dịch tài liệu của bạn...",
          color: "secondary",
        };
      case "COMPLETED":
        return {
          icon: <CheckCircle className="w-8 h-8 text-chart-3" />,
          title: "Hoàn thành",
          description: "Tài liệu của bạn đã sẵn sàng!",
          color: "chart-3",
        };
      case "FAILED":
        return {
          icon: <AlertCircle className="w-8 h-8 text-destructive" />,
          title: "Lỗi",
          description: "Đã xảy ra lỗi khi xử lý. Bạn sẽ được hoàn tiền.",
          color: "destructive",
        };
    }
  };

  const statusInfo = getStatusInfo();

  if (!job) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="bg-card border border-border rounded-xl p-6 max-w-md text-center">
          <h1 className="text-xl font-semibold mb-2">Không tìm thấy công việc</h1>
          <p className="text-muted-foreground mb-4">Vui lòng kiểm tra lại link hoặc tạo job mới.</p>
          <a href="/upload" className="bg-primary text-primary-foreground px-5 py-2 rounded-lg hover:opacity-90 transition inline-block">
            Tạo job mới
          </a>
        </div>
      </div>
    );
  }

  const estimatedCompletion = new Date(Date.now() + 3600000 * 7).toLocaleString("vi-VN");

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" />
            <span className="text-lg font-semibold">Trạm Dịch</span>
          </div>
          <a href="/" className="text-sm text-muted-foreground hover:text-foreground">
            Về trang chủ
          </a>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Status Header */}
        <div className="text-center mb-8">
          <div className={`inline-flex items-center justify-center w-16 h-16 bg-${statusInfo.color}/10 rounded-full mb-4`}>
            {statusInfo.icon}
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {statusInfo.title}
          </h1>
          <p className="text-muted-foreground">{statusInfo.description}</p>
        </div>

        {/* Progress Bar */}
        {status === "PROCESSING" && (
          <div className="mb-8">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-muted-foreground">Tiến độ</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <div className="h-3 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Ước tính hoàn thành: {estimatedCompletion}
            </p>
          </div>
        )}

        {/* Job Details */}
        <div className="bg-card border border-border rounded-xl p-6 mb-6">
          <h2 className="font-semibold mb-4">Thông tin công việc</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Mã công việc</div>
              <div className="font-mono text-sm">{job.jobId}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-1">Loại công việc</div>
              <div className="font-medium">{getTaskLabel(job.taskType)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-1">Số file</div>
              <div className="font-medium">{job.files.length}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-1">Giá đã thanh toán</div>
              <div className="font-medium">{job.finalPriceVnd.toLocaleString("vi-VN")} VND</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-1">Thời gian gửi</div>
              <div className="font-medium">{new Date(job.createdAt).toLocaleString("vi-VN")}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground mb-1">Email nhận hóa đơn & kết quả</div>
              <div className="font-medium">{job.email}</div>
            </div>
          </div>
          <div className="border-t border-border mt-4 pt-4 space-y-2 text-sm">
            <div className="font-medium">File gốc</div>
            {job.files.map(file => (
              <div key={file.id} className="flex justify-between gap-4 text-muted-foreground">
                <span className="truncate">{file.name}</span>
                <span className="shrink-0">{formatFileSize(file.size)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Download Section (only when completed) */}
        {status === "COMPLETED" && (
          <div className="bg-chart-3/10 border border-chart-3 rounded-xl p-6 mb-6">
            <div className="flex items-start gap-4">
              <CheckCircle className="w-6 h-6 text-chart-3 mt-1" />
              <div className="flex-1">
                <h3 className="font-semibold text-chart-3 mb-2">File kết quả đã sẵn sàng</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Link download sẽ hết hạn sau 7 ngày. File sẽ bị xóa khỏi hệ thống sau 30 ngày.
                </p>
                <button className="bg-chart-3 text-white px-6 py-3 rounded-lg hover:opacity-90 transition inline-flex items-center gap-2">
                  <Download className="w-5 h-5" />
                  Tải xuống ({job.taskType === "translate" ? "ban-dich" : "bao-cao"}_{job.jobId}.docx)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Email Notification */}
        {emailSent && (
          <div className="bg-accent border border-accent-foreground/20 rounded-xl p-4 flex items-center gap-3">
            <Mail className="w-5 h-5 text-accent-foreground" />
            <div>
              <div className="font-medium text-accent-foreground">Email đã được gửi</div>
              <div className="text-sm text-accent-foreground/80">
                Chúng tôi đã gửi hóa đơn và link download đến {job.email}
              </div>
            </div>
          </div>
        )}

        {/* Failed State Actions */}
        {status === "FAILED" && (
          <div className="bg-destructive/10 border border-destructive rounded-xl p-6">
            <h3 className="font-semibold text-destructive mb-4">Đã xảy ra lỗi</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Rất tiếc, chúng tôi không thể hoàn thành công việc của bạn. Số tiền đã thanh toán sẽ được hoàn lại trong 1-3 ngày làm việc.
            </p>
            <div className="flex gap-3">
              <button className="border border-border px-6 py-2 rounded-lg hover:bg-muted transition">
                Thử lại
              </button>
              <button className="border border-border px-6 py-2 rounded-lg hover:bg-muted transition">
                Liên hệ hỗ trợ
              </button>
            </div>
          </div>
        )}

        {/* Processing Info */}
        {status === "PROCESSING" && (
          <div className="bg-muted rounded-xl p-6">
            <h3 className="font-semibold mb-3">Đang làm gì?</h3>
            <div className="space-y-3 text-sm">
              {getProcessingSteps(job.taskType).map((step, index) => {
                const isDone = progress >= (index + 1) * 25;
                const isCurrent = !isDone && progress >= index * 25;

                return (
                  <div key={step} className="flex items-start gap-3">
                    {isDone ? (
                      <CheckCircle className="w-5 h-5 text-chart-3 mt-0.5" />
                    ) : isCurrent ? (
                      <Loader2 className="w-5 h-5 text-primary animate-spin mt-0.5" />
                    ) : (
                      <div className="w-5 h-5 border-2 border-muted-foreground/30 rounded-full mt-0.5" />
                    )}
                    <div>
                      <div className={isDone || isCurrent ? "font-medium" : "font-medium text-muted-foreground"}>{step}</div>
                      <div className="text-muted-foreground">{isDone ? "Đã hoàn thành" : isCurrent ? "Đang xử lý..." : "Đang chờ..."}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Support Contact */}
        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>Cần hỗ trợ? Liên hệ:</p>
          <p className="mt-1">
            Zalo: <a href="#" className="text-primary hover:underline">0912345678</a>
            {" • "}
            Email: <a href="mailto:support@tramdich.com" className="text-primary hover:underline">support@tramdich.com</a>
          </p>
        </div>
      </div>
    </div>
  );
}
