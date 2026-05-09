import { Link } from "react-router";
import { FileText, Sparkles, Zap, CheckCircle, ArrowRight } from "lucide-react";

export function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-8 h-8 text-primary" />
            <span className="text-xl font-semibold text-foreground">Trạm Dịch</span>
          </div>
          <nav className="flex items-center gap-6">
            <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition">Bảng giá</a>
            <a href="#faq" className="text-sm text-muted-foreground hover:text-foreground transition">FAQ</a>
            <Link to="/upload" className="bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:opacity-90 transition">
              Thử ngay
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-accent text-accent-foreground px-4 py-2 rounded-full mb-6">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm">Powered by AI • 4-12 giờ hoàn thành</span>
          </div>
          <h1 className="text-5xl font-bold text-foreground mb-6">
            Dịch & Tóm tắt tài liệu học thuật chuyên nghiệp
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Upload PDF, DOCX, EPUB - Nhận bản dịch tiếng Việt hoặc báo cáo tổng hợp chất lượng cao qua email. Chỉ từ 10.000đ.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link to="/upload" className="bg-primary text-primary-foreground px-8 py-3 rounded-lg inline-flex items-center gap-2 hover:opacity-90 transition">
              Bắt đầu ngay <ArrowRight className="w-5 h-5" />
            </Link>
            <a href="#use-cases" className="border border-border px-8 py-3 rounded-lg hover:bg-muted transition">
              Xem ví dụ
            </a>
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            Xem thử 500 từ miễn phí trước khi thanh toán
          </p>
        </div>
      </section>

      {/* Use Cases Section */}
      <section id="use-cases" className="bg-muted py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Chúng tôi làm được gì cho bạn?</h2>
            <p className="text-lg text-muted-foreground">3 tính năng chính giúp bạn tiết kiệm thời gian</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {/* Use Case 1 */}
            <div className="bg-card p-6 rounded-xl border border-border">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Dịch tài liệu EN → VN</h3>
              <p className="text-muted-foreground mb-4">
                Dịch paper, sách, báo cáo từ tiếng Anh sang tiếng Việt. Giữ nguyên cấu trúc, heading, table. Thuật ngữ học thuật chính xác.
              </p>
              <div className="bg-muted p-3 rounded text-sm">
                <div className="text-muted-foreground mb-1">Ví dụ:</div>
                <div>Paper 50 trang → 60.000đ</div>
                <div className="text-xs text-muted-foreground mt-1">Hoàn thành trong 6-8 giờ</div>
              </div>
            </div>

            {/* Use Case 2 */}
            <div className="bg-card p-6 rounded-xl border border-border">
              <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Tóm tắt 1 file</h3>
              <p className="text-muted-foreground mb-4">
                Tóm tắt paper hoặc báo cáo thành báo cáo có cấu trúc: TL;DR, Vấn đề, Phương pháp, Kết quả, Đóng góp, Hạn chế.
              </p>
              <div className="bg-muted p-3 rounded text-sm">
                <div className="text-muted-foreground mb-1">Ví dụ:</div>
                <div>Paper 30 trang → 15.000đ</div>
                <div className="text-xs text-muted-foreground mt-1">Hoàn thành trong 4-6 giờ</div>
              </div>
            </div>

            {/* Use Case 3 */}
            <div className="bg-card p-6 rounded-xl border border-border">
              <div className="w-12 h-12 bg-chart-3/10 rounded-lg flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-chart-3" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Tổng hợp nhiều file</h3>
              <p className="text-muted-foreground mb-4">
                Upload 2-50 file cùng chủ đề, nhận báo cáo tổng hợp theo theme hoặc phân tích từng paper + meta-synthesis.
              </p>
              <div className="bg-muted p-3 rounded text-sm">
                <div className="text-muted-foreground mb-1">Ví dụ:</div>
                <div>20 papers → 180.000đ</div>
                <div className="text-xs text-muted-foreground mt-1">Hoàn thành trong 10-12 giờ</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Bảng giá minh bạch</h2>
            <p className="text-lg text-muted-foreground">Tính giá chính xác dựa trên số lượng từ trong tài liệu</p>
          </div>
          <div className="max-w-2xl mx-auto bg-card border border-border rounded-xl p-8">
            <div className="space-y-4 mb-6">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-chart-3 mt-0.5" />
                <div>
                  <div className="font-medium">Dịch tài liệu</div>
                  <div className="text-sm text-muted-foreground">~1.200đ / 1.000 từ (tùy độ dài)</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-chart-3 mt-0.5" />
                <div>
                  <div className="font-medium">Tóm tắt 1 file</div>
                  <div className="text-sm text-muted-foreground">Giá cố định 15.000đ - 30.000đ (tùy file)</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-chart-3 mt-0.5" />
                <div>
                  <div className="font-medium">Tổng hợp nhiều file</div>
                  <div className="text-sm text-muted-foreground">Base 60.000đ + 5.000đ/file thêm</div>
                </div>
              </div>
            </div>
            <div className="border-t border-border pt-6 space-y-2 text-sm text-muted-foreground">
              <div>✓ Xem thử 500 từ miễn phí trước khi trả tiền</div>
              <div>✓ Giá tối thiểu: 10.000đ</div>
              <div>✓ Giá tối đa: 2.000.000đ/công việc</div>
              <div>✓ Hoàn tiền 100% nếu vượt quá 24 giờ</div>
              <div className="text-xs mt-4">* Tỷ giá: 1 USD = 25.500 VND. Giá đã bao gồm chi phí AI + dịch vụ.</div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="bg-muted py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Câu hỏi thường gặp</h2>
          </div>
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <details key={index} className="bg-card border border-border rounded-lg p-6 group">
                <summary className="font-medium cursor-pointer list-none flex items-center justify-between">
                  {faq.question}
                  <span className="text-muted-foreground group-open:rotate-180 transition-transform">▼</span>
                </summary>
                <p className="mt-4 text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">Sẵn sàng bắt đầu?</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Upload tài liệu của bạn và nhận sample miễn phí ngay bây giờ
          </p>
          <Link to="/upload" className="bg-primary text-primary-foreground px-8 py-3 rounded-lg inline-flex items-center gap-2 hover:opacity-90 transition">
            Upload tài liệu <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-6 h-6 text-primary" />
                <span className="font-semibold">Trạm Dịch</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Dịch vụ dịch và tóm tắt tài liệu học thuật chuyên nghiệp, nhanh chóng, tin cậy.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Liên kết</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition">Điều khoản sử dụng</a></li>
                <li><a href="#" className="hover:text-foreground transition">Chính sách bảo mật</a></li>
                <li><a href="#pricing" className="hover:text-foreground transition">Bảng giá</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Liên hệ</h4>
              <p className="text-sm text-muted-foreground">
                Zalo: <a href="#" className="text-primary hover:underline">0912345678</a>
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Email: <a href="mailto:support@tramdich.com" className="text-primary hover:underline">support@tramdich.com</a>
              </p>
            </div>
          </div>
          <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
            © 2026 Trạm Dịch. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

const faqs = [
  {
    question: "Tài liệu của tôi có được bảo mật không?",
    answer: "Có. Chúng tôi không lưu file gốc và file kết quả sau 30 ngày. Tài liệu không được dùng để train AI. Link download hết hạn sau 7 ngày."
  },
  {
    question: "Chất lượng dịch như thế nào?",
    answer: "Chúng tôi sử dụng AI model mới nhất với prompt được tối ưu cho văn phong học thuật tiếng Việt. Bạn có thể xem thử 500 từ miễn phí trước khi quyết định thanh toán."
  },
  {
    question: "Tôi có thể dịch tài liệu tiếng Việt sang tiếng Anh không?",
    answer: "Hiện tại chúng tôi chỉ hỗ trợ dịch EN → VN. Tính năng VN → EN sẽ có trong phiên bản tiếp theo."
  },
  {
    question: "Format nào được hỗ trợ?",
    answer: "Chúng tôi hỗ trợ PDF, DOCX, EPUB, TXT. File tối đa 50MB, tối đa 100.000 từ/file."
  },
  {
    question: "Mất bao lâu để nhận kết quả?",
    answer: "Thông thường 4-12 giờ. Tối đa 24 giờ. Nếu vượt quá 24 giờ, bạn sẽ được hoàn tiền 100%."
  },
  {
    question: "Tôi có thể yêu cầu hoàn tiền không?",
    answer: "Có. Nếu chất lượng không đạt yêu cầu hoặc vượt quá 24 giờ, bạn được hoàn tiền 100%. Liên hệ qua Zalo hoặc email."
  },
  {
    question: "Thanh toán như thế nào?",
    answer: "Chuyển khoản qua QR code ngân hàng (PayOS). Quét mã QR bằng app ngân hàng của bạn, hệ thống tự động xác nhận trong vài giây."
  },
  {
    question: "Tôi có cần tạo tài khoản không?",
    answer: "Không cần. Chỉ cần email để nhận kết quả. Bạn sẽ nhận link theo dõi tiến độ qua email."
  }
];
