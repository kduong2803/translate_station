import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { FileText, Loader2, CheckCircle, DollarSign } from "lucide-react";
import { PreviewImagePage } from "../components/PreviewImagePage";
import {
  calculatePrototypePrice,
  createSampleText,
  formatFileSize,
  getDomainLabel,
  getDraft,
  getTaskLabel,
  saveJob,
} from "../lib/mockFlow";

export function PreviewPage() {
  const { draftId } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [estimatedPrice, setEstimatedPrice] = useState(0);
  const [finalPrice, setFinalPrice] = useState(0);
  const [sample, setSample] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const draft = getDraft(draftId);
  const pricing = draft ? calculatePrototypePrice(draft) : null;

  useEffect(() => {
    if (!draft || !pricing) return;

    setTimeout(() => {
      setEstimatedPrice(pricing.estimatedPriceVnd);
      setIsLoading(false);
    }, 500);

    setTimeout(() => {
      setFinalPrice(pricing.finalPriceVnd);
      setSample(createSampleText(draft));
    }, 1200);
  }, [draftId]);

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePhone = (phone: string) => {
    return /^0\d{9}$/.test(phone);
  };

  const handlePayment = () => {
    setError("");

    if (!validateEmail(email)) {
      setError("Email không hợp lệ");
      return;
    }
    if (!validatePhone(phone)) {
      setError("Số điện thoại phải là 10 số và bắt đầu bằng 0");
      return;
    }

    if (!draft || !pricing) return;

    const job = saveJob({
      ...draft,
      email,
      phone,
      estimatedPriceVnd: pricing.estimatedPriceVnd,
      finalPriceVnd: pricing.finalPriceVnd,
      wordEstimate: pricing.wordEstimate,
      sampleText: sample,
    });

    navigate(`/payment/${job.jobId}`);
  };

  const previewPages = sample
    ? [
        sample,
        "## Trang 2\n\nĐây là trang xem thử thứ hai để mô phỏng 2 trang đầu của tài liệu. Nội dung đầy đủ sẽ được xử lý sau khi thanh toán.\n\n- File đầy đủ được tạo thành DOCX\n- Hóa đơn và link tải gửi qua email\n- Link tải hết hạn sau 7 ngày\n\nBản xem thử này chỉ dùng để đánh giá chất lượng trước khi thanh toán.",
      ]
    : [];
  const watermark = email || "TRẠM DỊCH PREVIEW";

  if (!draft || !pricing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="bg-card border border-border rounded-xl p-6 max-w-md text-center">
          <h1 className="text-xl font-semibold mb-2">Không tìm thấy draft</h1>
          <p className="text-muted-foreground mb-4">Vui lòng upload tài liệu lại để xem giá và sample.</p>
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

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" />
            <span className="text-lg font-semibold">Trạm Dịch</span>
          </div>
          <button
            onClick={() => navigate("/upload")}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Quay lại điều chỉnh
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Xem giá & Sample miễn phí
          </h1>
          <p className="text-muted-foreground">
            Draft ID: <span className="font-mono text-sm">{draftId}</span>
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left: Pricing */}
          <div>
            <div className="bg-card border border-border rounded-xl p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Giá dự kiến</h2>

              {isLoading ? (
                <div className="flex items-center gap-3 py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="text-muted-foreground">Đang phân tích file...</span>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-foreground">
                      {finalPrice > 0 ? finalPrice.toLocaleString() : estimatedPrice.toLocaleString()}
                    </span>
                    <span className="text-muted-foreground">VND</span>
                  </div>

                  {finalPrice === 0 && (
                    <div className="text-sm text-muted-foreground">
                      * Giá ước lượng, đang chính xác hóa...
                    </div>
                  )}

                  {finalPrice > 0 && (
                    <div className="flex items-center gap-2 text-chart-3">
                      <CheckCircle className="w-5 h-5" />
                      <span className="text-sm font-medium">Giá chính xác đã xác định</span>
                    </div>
                  )}

                  <div className="border-t border-border pt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Loại công việc:</span>
                      <span className="font-medium">{getTaskLabel(draft.taskType)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Số file:</span>
                      <span className="font-medium">{draft.files.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Số từ ước tính:</span>
                      <span className="font-medium">~{pricing.wordEstimate.toLocaleString("vi-VN")} từ</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Lĩnh vực:</span>
                      <span className="font-medium">{getDomainLabel(draft.domain, draft.customDomain)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Thời gian hoàn thành:</span>
                      <span className="font-medium">4-12 giờ</span>
                    </div>
                  </div>

                  <div className="border-t border-border pt-4 space-y-2 text-sm">
                    <div className="font-medium">File sẽ xử lý</div>
                    {draft.files.map(file => (
                      <div key={file.id} className="flex justify-between gap-4 text-muted-foreground">
                        <span className="truncate">{file.name}</span>
                        <span className="shrink-0">{formatFileSize(file.size)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-muted p-4 rounded-lg text-xs text-muted-foreground">
                    <div>1 USD = 25.500 VND</div>
                    <div>Giá đã bao gồm chi phí AI + dịch vụ</div>
                    <div>Hoàn tiền 100% nếu vượt quá 24 giờ</div>
                  </div>
                </div>
              )}
            </div>

            {/* Payment Form */}
            {finalPrice > 0 && (
              <div className="bg-card border border-border rounded-xl p-6">
                <h3 className="font-semibold mb-4">Thông tin nhận hóa đơn & kết quả</h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Email <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="w-full px-4 py-3 border border-border rounded-lg bg-input-background focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Email này dùng để gửi xác nhận thanh toán, hóa đơn và link tải file kết quả.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Số điện thoại <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="0912345678"
                      className="w-full px-4 py-3 border border-border rounded-lg bg-input-background focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>

                  {error && (
                    <div className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded">
                      {error}
                    </div>
                  )}

                  <button
                    onClick={handlePayment}
                    className="w-full bg-primary text-primary-foreground px-6 py-3 rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2"
                  >
                    <DollarSign className="w-5 h-5" />
                    Thanh toán {finalPrice.toLocaleString()} VND
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Sample Preview */}
          <div>
            <div className="bg-card border border-border rounded-xl p-6 sticky top-4">
              <h2 className="text-xl font-semibold mb-2">Xem thử miễn phí 2 trang đầu</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Hiển thị dạng hình ảnh view-only. Bản đầy đủ sẽ gửi qua email sau khi thanh toán.
              </p>

              {sample === "" ? (
                <div className="flex items-center gap-3 py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="text-muted-foreground">Đang tạo sample...</span>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    Preview này chỉ để xem chất lượng. Không thể tải xuống tại bước miễn phí; có thể chụp màn hình nhưng không copy text trực tiếp.
                  </div>
                  {previewPages.map((page, index) => (
                    <PreviewImagePage
                      key={index}
                      content={page}
                      pageNumber={index + 1}
                      watermark={watermark}
                    />
                  ))}
                  <p className="text-xs text-muted-foreground">
                    ✓ Bản đầy đủ sẽ được xử lý toàn bộ tài liệu và gửi link tải DOCX qua email sau khi thanh toán.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
