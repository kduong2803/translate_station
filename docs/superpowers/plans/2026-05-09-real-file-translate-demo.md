# Real File Translate Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local demo where the browser uploads a real `.txt` file to the server, the server calls OpenAI, and the server returns a translated `.vi.txt` file for download.

**Architecture:** Use a local Express API beside the Vite app. Frontend sends `FormData` with the uploaded `.txt` file and selected preview page. Server parses the uploaded file in memory, splits text into pages/chunks, calls OpenAI through the official SDK, returns preview JSON for one chosen page and returns full translation as a downloadable attachment for the full-file endpoint.

**Tech Stack:** Vite React, TypeScript, Express, multer memory upload, OpenAI Node SDK, dotenv, browser File/FormData/Blob APIs.

---

## File Structure

- Modify: `product/package.json`
  - Add API server dependencies and scripts.
- Create: `product/server/index.mjs`
  - Express API with `GET /api/health`, `POST /api/preview-file`, and `POST /api/translate-file`.
- Modify: `product/src/main.tsx`
  - Single-page demo UI with `.txt` upload, page selector, preview request, fake payment, full translate request, download from server response.
- Modify: `product/src/styles.css`
  - UI styles for demo flow and view-only preview.

---

## Implementation Tasks

### Task 1: Update product dependencies

**Files:**
- Modify: `product/package.json`

- [ ] **Step 1: Replace `product/package.json`**

```json
{
  "name": "tram-dich-product",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "server": "node server/index.mjs",
    "dev:all": "concurrently \"npm run server\" \"npm run dev\"",
    "build": "tsc -b && vite build",
    "preview": "vite preview --host 127.0.0.1"
  },
  "dependencies": {
    "@vitejs/plugin-react": "4.7.0",
    "concurrently": "9.2.1",
    "cors": "2.8.5",
    "dotenv": "16.4.7",
    "express": "4.21.2",
    "lucide-react": "0.487.0",
    "multer": "1.4.5-lts.1",
    "openai": "4.104.0",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "typescript": "5.8.3",
    "vite": "6.3.5"
  },
  "devDependencies": {
    "@types/cors": "2.8.17",
    "@types/express": "5.0.0",
    "@types/multer": "1.4.12",
    "@types/react": "18.3.18",
    "@types/react-dom": "18.3.5"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run:

```powershell
Set-Location "c:\Users\kduon\Desktop\Trạm_Dịch\product"; npm install
```

Expected: install completes.

---

### Task 2: Create Express file translation API

**Files:**
- Create: `product/server/index.mjs`

- [ ] **Step 1: Verify product directory**

Run:

```powershell
Get-ChildItem "c:\Users\kduon\Desktop\Trạm_Dịch\product"
```

Expected: shows `package.json`, `src`, `.env.local`.

- [ ] **Step 2: Create server directory**

Run:

```powershell
New-Item -ItemType Directory -Force -Path "c:\Users\kduon\Desktop\Trạm_Dịch\product\server" | Out-Null
```

Expected: no output.

- [ ] **Step 3: Write `product/server/index.mjs`**

```javascript
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';
import OpenAI from 'openai';

process.chdir(new URL('..', import.meta.url).pathname);
dotenv.config({ path: '.env.local' });

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1 * 1024 * 1024 },
});
const port = Number(process.env.API_PORT ?? 8787);
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const pageChars = 1800;
const chunkChars = 6000;

app.use(cors({ origin: ['http://127.0.0.1:5173', 'http://127.0.0.1:5174'] }));

function normalizeText(text) {
  return text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function splitByChars(text, size) {
  const normalized = normalizeText(text);
  const chunks = [];

  for (let index = 0; index < normalized.length; index += size) {
    chunks.push(normalized.slice(index, index + size));
  }

  return chunks.length > 0 ? chunks : [''];
}

function readUploadedText(req) {
  if (!req.file) {
    throw new Error('Missing .txt file');
  }

  if (!req.file.originalname.toLowerCase().endsWith('.txt')) {
    throw new Error('Only .txt files are supported in this local demo');
  }

  return req.file.buffer.toString('utf8');
}

async function translateText(text, mode) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is missing in .env.local');
  }

  const response = await client.chat.completions.create({
    model,
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content: 'You are a professional English-to-Vietnamese translator. Translate accurately into natural Vietnamese. Preserve headings, paragraph breaks, bullet lists, numbers, citations, URLs, equations, and code. Output only the Vietnamese translation.',
      },
      {
        role: 'user',
        content: `Translate this ${mode === 'preview' ? 'preview page' : 'document chunk'} from English to Vietnamese:\n\n${text}`,
      },
    ],
  });

  return response.choices[0]?.message?.content ?? '';
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, model, hasKey: Boolean(process.env.OPENAI_API_KEY) });
});

app.post('/api/preview-file', upload.single('file'), async (req, res) => {
  try {
    const text = readUploadedText(req);
    const pages = splitByChars(text, pageChars);
    const requestedPage = Number(req.body?.page ?? 1);
    const page = Math.min(Math.max(requestedPage, 1), pages.length);
    const source = pages[page - 1];
    const translation = await translateText(source, 'preview');

    res.json({
      fileName: req.file.originalname,
      page,
      totalPages: pages.length,
      source,
      translation,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Preview failed';
    res.status(400).json({ error: message });
  }
});

app.post('/api/translate-file', upload.single('file'), async (req, res) => {
  try {
    const text = readUploadedText(req);
    const chunks = splitByChars(text, chunkChars);
    const translatedChunks = [];

    for (const chunk of chunks) {
      translatedChunks.push(await translateText(chunk, 'full'));
    }

    const output = translatedChunks.join('\n\n');
    const outputName = req.file.originalname.replace(/\.txt$/i, '') + '.vi.txt';

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(outputName)}"`);
    res.send(output);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Translate failed';
    res.status(400).json({ error: message });
  }
});

app.listen(port, '127.0.0.1', () => {
  console.log(`Trạm Dịch local API running at http://127.0.0.1:${port}`);
});
```

---

### Task 3: Replace product UI with file-upload real demo

**Files:**
- Modify: `product/src/main.tsx`

- [ ] **Step 1: Replace `product/src/main.tsx`**

```typescript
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
      setError('Demo real hiện chỉ hỗ trợ .txt.');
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
    <main className="shell">
      <header className="topbar">
        <div className="brand"><FileText size={24} /> Trạm Dịch</div>
        <span className="pill">Real local demo • server upload</span>
      </header>

      <section className="hero compact">
        <div>
          <p className="eyebrow">Dịch EN → VN</p>
          <h1>Demo dịch file thật bằng OpenAI.</h1>
          <p className="subcopy">Upload .txt lên local API, chọn một trang bất kỳ để preview, rồi mô phỏng thanh toán để server trả file dịch về.</p>
        </div>
      </section>

      {error && <div className="error">{error}</div>}

      {step === 'upload' && (
        <section className="card centered">
          <Upload size={46} />
          <h2>Upload file .txt</h2>
          <p className="muted">Server nhận file thật bằng FormData. Demo giới hạn 1MB/file.</p>
          <label className="button-like">
            Chọn file .txt
            <input type="file" accept=".txt" hidden onChange={event => event.target.files?.[0] && handleFile(event.target.files[0])} />
          </label>
        </section>
      )}

      {step === 'preview' && file && (
        <section className="grid-two">
          <div className="card">
            <h2>Chọn trang xem thử</h2>
            <p className="muted">File: {file.name}</p>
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
              Preview trang {selectedPage}
            </button>
            {preview && <p className="muted">Server trả trang {preview.page}/{preview.totalPages}</p>}
            <div className="source-box">{preview?.source || 'Source page sẽ hiện sau khi gọi preview.'}</div>
          </div>

          <div className="card">
            <h2>Preview view-only</h2>
            <p className="muted">Bản dịch preview trả về từ OpenAI. Chỉ để xem chất lượng.</p>
            <div className="image-preview" onContextMenu={event => event.preventDefault()}>
              <div className="watermark">{email || 'TRẠM DỊCH PREVIEW'}</div>
              <pre>{preview?.translation || 'Chọn trang rồi bấm Preview.'}</pre>
            </div>
            <input type="email" placeholder="Email nhận hóa đơn & output" value={email} onChange={event => setEmail(event.target.value)} />
            <button disabled={!preview || !email.includes('@')} onClick={() => setStep('payment')}>Tiếp tục thanh toán giả</button>
          </div>
        </section>
      )}

      {step === 'payment' && (
        <section className="card centered">
          <CheckCircle size={46} />
          <h2>Thanh toán giả</h2>
          <p className="muted">Prototype chưa nối PayOS. Server sẽ dịch file và trả file `.vi.txt` về trình duyệt.</p>
          <button disabled={isFullLoading} onClick={translateFullFile}>
            {isFullLoading ? <Loader2 className="spin" size={18} /> : null}
            Tôi đã thanh toán, gửi file lên API và tải bản dịch
          </button>
        </section>
      )}

      {step === 'done' && (
        <section className="card centered">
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
```

---

### Task 4: Replace product styles

**Files:**
- Modify: `product/src/styles.css`

- [ ] **Step 1: Replace `product/src/styles.css`**

```css
:root {
  color: #172033;
  background: #f7f3ea;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
* { box-sizing: border-box; }
body { margin: 0; }
button, .button-like {
  align-items: center;
  border: 0;
  border-radius: 999px;
  background: #1f6f5b;
  color: white;
  cursor: pointer;
  display: inline-flex;
  font-weight: 800;
  gap: 8px;
  justify-content: center;
  padding: 12px 22px;
}
button:disabled { cursor: not-allowed; opacity: 0.5; }
input {
  border: 1px solid rgba(31, 111, 91, 0.22);
  border-radius: 14px;
  font: inherit;
  margin: 8px 0 14px;
  padding: 12px 14px;
  width: 100%;
}
.shell { margin: 0 auto; max-width: 1180px; padding: 28px 20px 64px; }
.topbar, .brand { align-items: center; display: flex; }
.topbar { justify-content: space-between; margin-bottom: 40px; }
.brand { color: #1f6f5b; font-size: 20px; font-weight: 900; gap: 10px; }
.pill { background: #e3efe8; border: 1px solid #b9d7c7; border-radius: 999px; color: #1f6f5b; font-size: 13px; font-weight: 800; padding: 8px 14px; }
.hero.compact { margin-bottom: 28px; }
.eyebrow { color: #b46a2a; font-size: 13px; font-weight: 900; letter-spacing: 0.12em; text-transform: uppercase; }
h1 { font-size: clamp(38px, 6vw, 68px); letter-spacing: -0.06em; line-height: 0.95; margin: 0; }
.subcopy, .muted { color: #5b6472; line-height: 1.7; }
.subcopy { font-size: 18px; max-width: 740px; }
.card { background: rgba(255,255,255,0.82); border: 1px solid rgba(31,111,91,0.16); border-radius: 28px; box-shadow: 0 24px 80px rgba(31,45,61,0.08); padding: 28px; }
.centered { align-items: center; display: flex; flex-direction: column; gap: 14px; text-align: center; }
.grid-two { display: grid; gap: 22px; grid-template-columns: 1fr 1fr; }
.source-box { background: #172033; border-radius: 18px; color: #d9f7e8; margin-top: 18px; max-height: 460px; overflow: auto; padding: 18px; white-space: pre-wrap; }
.image-preview { aspect-ratio: 1 / 1.414; background: white; border: 1px solid rgba(31,111,91,0.18); border-radius: 18px; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.03); margin: 16px 0; overflow: hidden; padding: 28px; position: relative; user-select: none; }
.image-preview pre { color: #172033; font-family: Georgia, serif; line-height: 1.7; margin: 0; pointer-events: none; position: relative; white-space: pre-wrap; z-index: 1; }
.watermark { color: rgba(31,111,91,0.09); font-size: 34px; font-weight: 900; left: 50%; pointer-events: none; position: absolute; top: 50%; transform: translate(-50%, -50%) rotate(-28deg); white-space: nowrap; }
.error { background: #fee2e2; border: 1px solid #fecaca; border-radius: 18px; color: #991b1b; margin-bottom: 18px; padding: 14px 16px; }
.spin { animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 900px) { .grid-two { grid-template-columns: 1fr; } }
```

---

### Task 5: Build and run real demo

**Files:**
- Verify product app and API.

- [ ] **Step 1: Build product**

Run:

```powershell
Set-Location "c:\Users\kduon\Desktop\Trạm_Dịch\product"; npm run build
```

Expected: build passes.

- [ ] **Step 2: Start API server**

Run:

```powershell
Set-Location "c:\Users\kduon\Desktop\Trạm_Dịch\product"; npm run server
```

Expected: prints `Trạm Dịch local API running at http://127.0.0.1:8787`.

- [ ] **Step 3: Start Vite app**

Run:

```powershell
Set-Location "c:\Users\kduon\Desktop\Trạm_Dịch\product"; npm run dev
```

Expected: Vite URL prints.

- [ ] **Step 4: Browser test**

1. Open Vite URL.
2. Upload English `.txt` file under 1MB.
3. Enter preview page number.
4. Click `Preview trang N`.
5. Confirm server returns source page and Vietnamese preview.
6. Enter email.
7. Click fake payment.
8. Click full file translate/download.
9. Confirm browser downloads `.vi.txt` file returned by server.

Expected: output file contains Vietnamese translation.

---

## Self-Review

**Spec coverage:** Plan implements actual file upload request to server, OpenAI translation on server, arbitrary page preview, fake payment, and server-returned translated file attachment. No unsupported production features are included.

**Placeholder scan:** No placeholders remain.

**Type consistency:** Frontend endpoint names match Express routes: `/api/preview-file` and `/api/translate-file`.
