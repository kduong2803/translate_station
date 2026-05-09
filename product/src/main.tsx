import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CheckCircle, Download, Eye, FileText, Loader2, Upload } from 'lucide-react';
import './styles.css';

const API_BASE = 'http://127.0.0.1:8787';

type Step = 'upload' | 'preview' | 'payment' | 'done';

interface PreviewPayload {
  fileName: string;
  page: number;
  totalPages: number;
  source: string;
  translation: string;
}

async function parseError(response: Response) {
  try {
    const body = await response.json();
    return body.error || 'Request failed';
  } catch {
    return 'Request failed';
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function App() {
  const [step, setStep] = useState<Step>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [selectedPage, setSelectedPage] = useState(1);
  const [email, setEmail] = useState('');
  const [preview, setPreview] = useState<PreviewPayload | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isFullLoading, setIsFullLoading] = useState(false);
  const [downloadName, setDownloadName] = useState('');
  const [error, setError] = useState('');

  const handleFile = (nextFile: File) => {
    setError('');
    if (!nextFile.name.toLowerCase().endsWith('.txt')) {
      setError('Hiện tại Trạm Dịch hỗ trợ file .txt.');
      return;
    }

    setFile(nextFile);
    setSelectedPage(1);
    setPreview(null);
    setDownloadName('');
    setStep('preview');
  };

  const requestPreview = async () => {
    if (!file) return;

    setError('');
    setIsPreviewLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('page', String(selectedPage));

      const response = await fetch(`${API_BASE}/api/preview-file`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      setPreview(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không preview được');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const translateFullFile = async () => {
    if (!file) return;

    setError('');
    setIsFullLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE}/api/translate-file`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      const blob = await response.blob();
      const filename = file.name.replace(/\.txt$/i, '') + '.vi.txt';
      downloadBlob(blob, filename);
      setDownloadName(filename);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không dịch full file được');
    } finally {
      setIsFullLoading(false);
    }
  };

  return (
    <main className="shell upload-first">
      <header className="topbar compact-topbar">
        <div className="brand"><FileText size={24} /> Trạm Dịch</div>
        <span className="pill">Dịch tài liệu Anh → Việt</span>
      </header>

      {error && <div className="error">{error}</div>}

      {step === 'upload' && (
        <section className="upload-gate">
          <label className="upload-drop">
            <input type="file" accept=".txt" hidden onChange={event => event.target.files?.[0] && handleFile(event.target.files[0])} />
            <div className="upload-icon"><Upload size={58} /></div>
            <h1>Dịch tài liệu tiếng Anh sang tiếng Việt rõ nghĩa.</h1>
            <p>Trạm Dịch giúp bạn xem thử chất lượng trước khi trả tiền, rồi nhận file dịch đầy đủ sau khi xác nhận.</p>
            <div className="usp-list">
              <span>Chọn 1 trang bất kỳ để preview miễn phí</span>
              <span>Xem báo giá trước khi dịch toàn bộ</span>
              <span>Nhận file dịch .vi.txt sau khi hoàn tất</span>
            </div>
            <span className="button-like">Upload file .txt</span>
          </label>
        </section>
      )}

      {step === 'preview' && file && (
        <section className="grid-two">
          <div className="card">
            <h2>Chọn trang xem thử & nhận báo giá</h2>
            <p className="muted">File: {file.name}</p>
            <label className="field-label">Trang muốn xem thử miễn phí</label>
            <input
              type="number"
              min={1}
              value={selectedPage}
              onChange={event => {
                setSelectedPage(Number(event.target.value));
                setPreview(null);
              }}
            />
            <button disabled={isPreviewLoading} onClick={requestPreview}>
              {isPreviewLoading ? <Loader2 className="spin" size={18} /> : <Eye size={18} />}
              Phân tích file và tạo preview trang {selectedPage}
            </button>
            <div className="quote-box">
              {preview ? (
                <>
                  <strong>Đã phân tích xong</strong>
                  <span>Tài liệu có khoảng {preview.totalPages} trang. Trang xem thử: {preview.page}/{preview.totalPages}.</span>
                  <span>Báo giá chi tiết sẽ hiển thị trước khi bạn xác nhận dịch toàn bộ.</span>
                </>
              ) : (
                <>
                  <strong>Chuẩn bị báo giá và bản xem thử</strong>
                  <span>Hệ thống sẽ đọc nội dung, chia trang và dịch thử đúng trang bạn chọn.</span>
                </>
              )}
            </div>
            <label className="field-label">Email nhận hóa đơn và file dịch</label>
            <input type="email" placeholder="ban@example.com" value={email} onChange={event => setEmail(event.target.value)} />
            <button disabled={!preview || !email.includes('@')} onClick={() => setStep('payment')}>Tiếp tục thanh toán</button>
            <div className="source-box">{preview?.source || 'Nội dung gốc của trang đã chọn sẽ hiện ở đây sau khi phân tích file.'}</div>
          </div>

          <div className="card preview-only-card">
            <h2>Bản dịch xem thử</h2>
            <p className="muted">Bản xem thử giúp bạn kiểm tra chất lượng trước khi dịch toàn bộ tài liệu.</p>
            <div className="image-preview" onContextMenu={event => event.preventDefault()}>
              <div className="watermark">{email || 'TRẠM DỊCH PREVIEW'}</div>
              <pre>{preview?.translation || 'Chọn trang bên trái rồi tạo bản xem thử.'}</pre>
            </div>
          </div>
        </section>
      )}

      {step === 'payment' && (
        <section className="card centered narrow">
          <CheckCircle size={46} />
          <h2>Xác nhận thanh toán</h2>
          <p className="muted">Sau khi thanh toán, hệ thống sẽ dịch toàn bộ tài liệu và chuẩn bị file tải xuống.</p>
          <button disabled={isFullLoading} onClick={translateFullFile}>
            {isFullLoading ? <Loader2 className="spin" size={18} /> : null}
            Xác nhận thanh toán và tải bản dịch
          </button>
        </section>
      )}

      {step === 'done' && (
        <section className="card centered narrow">
          <Download size={46} />
          <h2>File dịch đã tải về</h2>
          <p className="muted">Tên file: <strong>{downloadName}</strong></p>
          <button onClick={() => setStep('upload')}>Dịch file khác</button>
        </section>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
