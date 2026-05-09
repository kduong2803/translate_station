# Real TXT Translate Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local real demo that translates `.txt` files with OpenAI, lets user choose any page to preview, then translates the full file and downloads the result.

**Architecture:** Replace the current product shell with a focused single-page React app. Browser reads `.txt` file locally, splits text into fixed-size pages, sends selected page/full text to a local Express API, and downloads translated output as `.txt`. The server owns OpenAI calls so the API key stays in `.env.local`; no PayOS, Supabase, Batch API, DOCX, PDF, or OCR in this slice.

**Tech Stack:** Vite React, TypeScript, Express, OpenAI Node SDK, local `.env.local`, browser File API.

---

## File Structure

- Modify: `product/package.json`
  - Add `openai`, `express`, `cors`, `dotenv`; add `server` and `dev:all` scripts.
- Create: `product/server/index.mjs`
  - Express API with `/api/health` and `/api/translate`.
- Modify: `product/src/main.tsx`
  - Full single-page UI: upload `.txt`, choose preview page, translate preview, fake payment, translate full file, download `.txt`.
- Modify: `product/src/styles.css`
  - Product demo UI styles.
- Keep: `product/.env.local`
  - Uses `OPENAI_API_KEY` and `OPENAI_MODEL`.

---

### Task 1: Add server dependencies and scripts

**Files:**
- Modify: `product/package.json`

- [ ] **Step 1: Replace `product/package.json` content**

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
    "openai": "4.104.0",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "typescript": "5.8.3",
    "vite": "6.3.5"
  },
  "devDependencies": {
    "@types/cors": "2.8.17",
    "@types/express": "5.0.0",
    "@types/react": "18.3.18",
    "@types/react-dom": "18.3.5"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run: `PowerShell -Command "Set-Location 'c:\Users\kduon\Desktop\Trạm_Dịch\product'; npm install"`

Expected: npm install completes.

---

### Task 2: Create local OpenAI translation API

**Files:**
- Create: `product/server/index.mjs`

- [ ] **Step 1: Verify server parent directory exists**

Run: `PowerShell -Command "Get-ChildItem 'c:\Users\kduon\Desktop\Trạm_Dịch\product'"`

Expected: shows product files.

- [ ] **Step 2: Create server directory**

Run: `PowerShell -Command "New-Item -ItemType Directory -Force -Path 'c:\Users\kduon\Desktop\Trạm_Dịch\product\server' | Out-Null"`

Expected: no output.

- [ ] **Step 3: Write `product/server/index.mjs`**

```javascript
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import OpenAI from 'openai';

process.chdir(new URL('..', import.meta.url).pathname);
dotenv.config({ path: '.env.local' });

const app = express();
const port = Number(process.env.API_PORT ?? 8787);
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.use(cors({ origin: ['http://127.0.0.1:5173', 'http://127.0.0.1:5174'] }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, model, hasKey: Boolean(process.env.OPENAI_API_KEY) });
});

app.post('/api/translate', async (req, res) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const mode = req.body?.mode === 'full' ? 'full' : 'preview';

    if (!process.env.OPENAI_API_KEY) {
      res.status(500).json({ error: 'OPENAI_API_KEY is missing in .env.local' });
      return;
    }

    if (!text) {
      res.status(400).json({ error: 'Text is required' });
      return;
    }

    if (text.length > 24000) {
      res.status(400).json({ error: 'Demo limit: text must be <= 24,000 characters per request' });
      return;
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
          content: `Translate this ${mode === 'preview' ? 'preview page' : 'document'} from English to Vietnamese:\n\n${text}`,
        },
      ],
    });

    res.json({ translation: response.choices[0]?.message?.content ?? '' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown translation error';
    res.status(500).json({ error: message });
  }
});

app.listen(port, '127.0.0.1', () => {
  console.log(`Trạm Dịch local API running at http://127.0.0.1:${port}`);
});
```

- [ ] **Step 4: Start server once**

Run: `PowerShell -Command "Set-Location 'c:\Users\kduon\Desktop\Trạm_Dịch\product'; npm run server"`

Expected: prints `Trạm Dịch local API running at http://127.0.0.1:8787`. Stop with Ctrl+C after confirming.

---

### Task 3: Replace product UI with real TXT demo flow

**Files:**
- Modify: `product/src/main.tsx`

- [ ] **Step 1: Replace `product/src/main.tsx`**

```typescript
import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CheckCircle, Download, Eye, FileText, Loader2, Upload } from 'lucide-react';
import './styles.css';

const PAGE_CHARS = 1800;
const API_URL = 'http://127.0.0.1:8787/api/translate';

type Step = 'upload' | 'preview' | 'payment' | 'done';

function splitPages(text: string) {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const pages: string[] = [];

  for (let index = 0; index < normalized.length; index += PAGE_CHARS) {
    pages.push(normalized.slice(index, index + PAGE_CHARS));
  }

  return pages.length > 0 ? pages : [''];
}

async function translateText(text: string, mode: 'preview' | 'full') {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, mode }),
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || 'Translate failed');
  }

  return payload.translation as string;
}

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function App() {
  const [step, setStep] = useState<Step>('upload');
  const [fileName, setFileName] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [selectedPage, setSelectedPage] = useState(1);
  const [email, setEmail] = useState('');
  const [previewTranslation, setPreviewTranslation] = useState('');
  const [fullTranslation, setFullTranslation] = useState('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isFullLoading, setIsFullLoading] = useState(false);
  const [error, setError] = useState('');

  const pages = useMemo(() => splitPages(sourceText), [sourceText]);
  const currentPageText = pages[selectedPage - 1] ?? '';
  const canPreview = sourceText.length > 0 && selectedPage >= 1 && selectedPage <= pages.length;

  const handleFile = async (file: File) => {
    setError('');
    if (!file.name.toLowerCase().endsWith('.txt')) {
      setError('Demo real hiện chỉ hỗ trợ .txt để test dịch trước.');
      return;
    }

    const text = await file.text();
    setFileName(file.name);
    setSourceText(text);
    setSelectedPage(1);
    setPreviewTranslation('');
    setFullTranslation('');
    setStep('preview');
  };

  const handlePreview = async () => {
    setError('');
    setIsPreviewLoading(true);
    try {
      const translation = await translateText(currentPageText, 'preview');
      setPreviewTranslation(translation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không dịch preview được');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleFullTranslate = async () => {
    setError('');
    setIsFullLoading(true);
    try {
      const chunks = splitPages(sourceText);
      const translatedChunks: string[] = [];

      for (const chunk of chunks) {
        translatedChunks.push(await translateText(chunk, 'full'));
      }

      setFullTranslation(translatedChunks.join('\n\n'));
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
        <span className="pill">Real local demo • .txt only</span>
      </header>

      <section className="hero compact">
        <div>
          <p className="eyebrow">Dịch EN → VN</p>
          <h1>Demo dịch thật bằng OpenAI.</h1>
          <p className="subcopy">Upload file .txt, chọn một trang bất kỳ để xem thử, rồi mô phỏng thanh toán để dịch toàn bộ file.</p>
        </div>
      </section>

      {error && <div className="error">{error}</div>}

      {step === 'upload' && (
        <section className="card upload-card centered">
          <Upload size={46} />
          <h2>Upload file .txt</h2>
          <p>Demo real đầu tiên chỉ xử lý text để kiểm tra API key và chất lượng dịch.</p>
          <label className="button-like">
            Chọn file .txt
            <input type="file" accept=".txt" hidden onChange={event => event.target.files?.[0] && handleFile(event.target.files[0])} />
          </label>
        </section>
      )}

      {step === 'preview' && (
        <section className="grid-two">
          <div className="card">
            <h2>Chọn trang xem thử</h2>
            <p className="muted">File: {fileName} • Tổng {pages.length} trang ước tính</p>
            <input
              type="number"
              min={1}
              max={pages.length}
              value={selectedPage}
              onChange={event => {
                setSelectedPage(Number(event.target.value));
                setPreviewTranslation('');
              }}
            />
            <button disabled={!canPreview || isPreviewLoading} onClick={handlePreview}>
              {isPreviewLoading ? <Loader2 className="spin" size={18} /> : <Eye size={18} />}
              Xem thử trang {selectedPage}
            </button>
            <div className="source-box">{currentPageText}</div>
          </div>

          <div className="card">
            <h2>Preview view-only</h2>
            <p className="muted">Bản xem thử chỉ hiển thị để đánh giá chất lượng, không phải file đầy đủ.</p>
            <div className="image-preview" onContextMenu={event => event.preventDefault()}>
              <div className="watermark">{email || 'TRẠM DỊCH PREVIEW'}</div>
              <pre>{previewTranslation || 'Bấm “Xem thử” để dịch trang đã chọn.'}</pre>
            </div>
            <input type="email" placeholder="Email nhận hóa đơn & output" value={email} onChange={event => setEmail(event.target.value)} />
            <button disabled={!previewTranslation || !email.includes('@')} onClick={() => setStep('payment')}>Tiếp tục thanh toán giả</button>
          </div>
        </section>
      )}

      {step === 'payment' && (
        <section className="card centered">
          <CheckCircle size={46} />
          <h2>Thanh toán giả</h2>
          <p>Prototype chưa nối PayOS. Email nhận output: <strong>{email}</strong></p>
          <button disabled={isFullLoading} onClick={handleFullTranslate}>
            {isFullLoading ? <Loader2 className="spin" size={18} /> : null}
            Tôi đã thanh toán, dịch toàn bộ file
          </button>
        </section>
      )}

      {step === 'done' && (
        <section className="grid-two">
          <div className="card">
            <h2>Hoàn thành</h2>
            <p className="muted">Output demo đã dịch bằng OpenAI. Bản production sẽ tạo DOCX và gửi email.</p>
            <button onClick={() => downloadText(fileName.replace(/\.txt$/i, '') + '.vi.txt', fullTranslation)}>
              <Download size={18} /> Tải bản dịch .txt
            </button>
          </div>
          <div className="card output-box">
            <pre>{fullTranslation}</pre>
          </div>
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

- [ ] **Step 2: Build**

Run: `PowerShell -Command "Set-Location 'c:\Users\kduon\Desktop\Trạm_Dịch\product'; npm run build"`

Expected: build passes.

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
.source-box, .output-box pre { background: #172033; border-radius: 18px; color: #d9f7e8; margin-top: 18px; max-height: 460px; overflow: auto; padding: 18px; white-space: pre-wrap; }
.image-preview { aspect-ratio: 1 / 1.414; background: white; border: 1px solid rgba(31,111,91,0.18); border-radius: 18px; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.03); margin: 16px 0; overflow: hidden; padding: 28px; position: relative; user-select: none; }
.image-preview pre { color: #172033; font-family: Georgia, serif; line-height: 1.7; margin: 0; pointer-events: none; position: relative; white-space: pre-wrap; z-index: 1; }
.watermark { color: rgba(31,111,91,0.09); font-size: 34px; font-weight: 900; left: 50%; pointer-events: none; position: absolute; top: 50%; transform: translate(-50%, -50%) rotate(-28deg); white-space: nowrap; }
.error { background: #fee2e2; border: 1px solid #fecaca; border-radius: 18px; color: #991b1b; margin-bottom: 18px; padding: 14px 16px; }
.spin { animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 900px) { .grid-two { grid-template-columns: 1fr; } }
```

- [ ] **Step 2: Build**

Run: `PowerShell -Command "Set-Location 'c:\Users\kduon\Desktop\Trạm_Dịch\product'; npm run build"`

Expected: build passes.

---

### Task 5: Run real local demo

**Files:**
- Verify product app and API.

- [ ] **Step 1: Start API server in background**

Run: `PowerShell -Command "Set-Location 'c:\Users\kduon\Desktop\Trạm_Dịch\product'; npm run server"`

Expected: `Trạm Dịch local API running at http://127.0.0.1:8787`.

- [ ] **Step 2: Start Vite app**

Run: `PowerShell -Command "Set-Location 'c:\Users\kduon\Desktop\Trạm_Dịch\product'; npm run dev"`

Expected: Vite local URL.

- [ ] **Step 3: Browser test**

1. Open Vite URL.
2. Upload `.txt` English file.
3. Choose page number, e.g. page 1 or any valid page.
4. Click `Xem thử trang N`.
5. Confirm preview calls OpenAI and returns Vietnamese.
6. Enter email.
7. Click fake payment.
8. Click full translate.
9. Download `.vi.txt`.

Expected: real Vietnamese translation appears and downloads.

---

## Self-Review

**Spec coverage:** Plan implements local real `.txt` demo, OpenAI API call via local server, arbitrary page preview selection, fake payment, full translation, download. It excludes PayOS/Supabase/Batch/PDF/DOCX by design.

**Placeholder scan:** No placeholders remain.

**Type consistency:** UI states, API request/response shape, and helper function names are consistent across tasks.
