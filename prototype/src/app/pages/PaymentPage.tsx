import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { FileText, CheckCircle, Clock, Copy, Check } from "lucide-react";
import { getJob, getTaskLabel, updateJob } from "../lib/mockFlow";

export function PaymentPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes in seconds
  const [copied, setCopied] = useState(false);
  const [isPaymentDetected, setIsPaymentDetected] = useState(false);
  const job = getJob(jobId);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!job) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="bg-card border border-border rounded-xl p-6 max-w-md text-center">
          <h1 className="text-xl font-semibold mb-2">Không tìm thấy đơn thanh toán</h1>
          <p className="text-muted-foreground mb-4">Vui lòng tạo lại đơn từ trang upload.</p>
          <button
            onClick={() => navigate("/upload")}
            className="bg-primary text-primary-foreground px-5 py-2 rounded-lg hover:opacity-90 transition"
          >
            Quay lại upload
          </button>
        </div>
      </div>
    );
  }

  const bankInfo = {
    bank: "Vietcombank",
    accountNumber: "1234567890",
    accountName: "TRAM DICH",
    amount: job.finalPriceVnd.toLocaleString("vi-VN"),
    content: `TRAMDICH ${job.jobId}`,
  };

  const handlePaymentConfirmed = () => {
    updateJob(job.jobId, {
      status: "PAID",
      paidAt: new Date().toISOString(),
    });
    setIsPaymentDetected(true);
    setTimeout(() => navigate(`/status/${job.jobId}`), 1200);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" />
            <span className="text-lg font-semibold">Trạm Dịch</span>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {isPaymentDetected ? (
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-chart-3/10 rounded-full mb-6">
              <CheckCircle className="w-10 h-10 text-chart-3" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Thanh toán thành công!
            </h1>
            <p className="text-muted-foreground mb-4">
              Đang chuyển đến trang theo dõi...
            </p>
          </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-foreground mb-2">
                Thanh toán
              </h1>
              <p className="text-muted-foreground">
                Quét mã QR hoặc chuyển khoản thủ công
              </p>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 mb-6 text-sm">
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <div className="text-muted-foreground">Công việc</div>
                  <div className="font-medium">{getTaskLabel(job.taskType)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Email nhận hóa đơn & output</div>
                  <div className="font-medium">{job.email}</div>
                </div>
              </div>
            </div>

            {/* Countdown */}
            <div className="bg-secondary/10 border border-secondary rounded-xl p-4 mb-6 flex items-center justify-center gap-3">
              <Clock className="w-5 h-5 text-secondary" />
              <span className="font-semibold text-lg">
                Thời gian còn lại: {formatTime(timeLeft)}
              </span>
            </div>

            {timeLeft === 0 && (
              <div className="bg-destructive/10 border border-destructive text-destructive rounded-xl p-4 mb-6 text-center">
                Hết thời gian thanh toán. Vui lòng tạo đơn hàng mới.
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-8">
              {/* QR Code */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h2 className="font-semibold mb-4 text-center">
                  Quét mã QR
                </h2>
                <div className="bg-white p-6 rounded-lg border-2 border-border">
                  <img
                    src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=TramnDich-Mock-QR"
                    alt="QR Code"
                    className="w-full h-auto"
                  />
                </div>
                <p className="text-sm text-muted-foreground text-center mt-4">
                  Mở app ngân hàng và quét mã QR để thanh toán
                </p>
              </div>

              {/* Bank Details */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h2 className="font-semibold mb-4">
                  Hoặc chuyển khoản thủ công
                </h2>

                <div className="space-y-4">
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Ngân hàng</div>
                    <div className="font-medium">{bankInfo.bank}</div>
                  </div>

                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Số tài khoản</div>
                    <div className="flex items-center justify-between bg-muted p-3 rounded">
                      <span className="font-mono font-medium">{bankInfo.accountNumber}</span>
                      <button
                        onClick={() => copyToClipboard(bankInfo.accountNumber)}
                        className="text-primary hover:text-primary/80 transition"
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Chủ tài khoản</div>
                    <div className="font-medium">{bankInfo.accountName}</div>
                  </div>

                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Số tiền</div>
                    <div className="flex items-center justify-between bg-muted p-3 rounded">
                      <span className="font-mono font-medium text-lg">{bankInfo.amount} VND</span>
                      <button
                        onClick={() => copyToClipboard(bankInfo.amount.replace(",", ""))}
                        className="text-primary hover:text-primary/80 transition"
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-sm text-muted-foreground mb-1">
                      Nội dung chuyển khoản <span className="text-destructive">*</span>
                    </div>
                    <div className="flex items-center justify-between bg-secondary/10 p-3 rounded border border-secondary">
                      <span className="font-mono font-medium">{bankInfo.content}</span>
                      <button
                        onClick={() => copyToClipboard(bankInfo.content)}
                        className="text-primary hover:text-primary/80 transition"
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      ⚠️ Vui lòng ghi chính xác nội dung để hệ thống tự động xác nhận
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Manual prototype confirmation */}
            <div className="mt-6 bg-accent border border-accent-foreground/20 rounded-xl p-4 text-center text-sm">
              <p className="text-accent-foreground mb-3">
                Prototype chưa kết nối PayOS thật. Bấm nút dưới để mô phỏng webhook thanh toán thành công.
              </p>
              <button
                onClick={handlePaymentConfirmed}
                disabled={timeLeft === 0}
                className="bg-primary text-primary-foreground px-5 py-2 rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                Tôi đã thanh toán
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
