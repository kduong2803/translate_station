# PRD — Trạm Dịch MVP

> Tài liệu này viết cho mục đích **build sản phẩm**. Paste vào Cursor / Claude Code / dev để vibe code MVP. Format gọn, focus vào "làm cái gì + làm thế nào", không có corporate fluff.

---

## 0. Tóm tắt 30 giây

**Sản phẩm**: Web app cho phép user upload tài liệu (PDF/DOCX/EPUB), chọn task (Dịch EN→VN hoặc Tóm tắt báo cáo), thanh toán qua PayOS, nhận kết quả qua email trong 4-12 giờ.

**Backend cốt lõi**: OpenAI Batch API. Margin từ chênh lệch giá Batch (giảm chi phí xử lý async) vs giá user perceive.

**Stack**: Next.js 15 + Supabase + Inngest + OpenAI SDK + PayOS + Resend.

**Timeline**: 3 tuần build, solo dev hoặc vibe code.

---

## 1. Scope

### 1.1 Trong scope MVP

**Task 1: Dịch tài liệu**
- EN → VN only
- Input: 1 file (PDF / DOCX / EPUB / TXT)
- Output: 1 file DOCX (bản dịch thay thế hoàn toàn, không song ngữ)
- Format: giữ heading hierarchy, paragraph, list, table; bỏ qua image inline

**Task 2: Tóm tắt thành báo cáo**

*Mode 2A — Single doc summary*:
- Input: 1 file
- Output: 1 file DOCX báo cáo có cấu trúc

*Mode 2B — Multi-doc synthesis*:
- Input: 2-50 files cùng chủ đề
- Output: 1 file DOCX báo cáo tổng hợp
- User chọn cấu trúc: **Thematic** (theo chủ đề) hoặc **Per-paper + meta-analysis**
- Optional: user nhập research question để focus

**Domain**: User chọn dropdown → `Academic | General | Khác (tự nhập)`

**Sample preview**: Free 500 từ trước khi user trả tiền, áp dụng cho mọi job

### 1.2 Ngoài scope MVP (KHÔNG build)

- ❌ Q&A trên tài liệu
- ❌ Trích xuất data có cấu trúc
- ❌ VN → EN, hoặc cặp ngôn ngữ khác
- ❌ Domain Legal / Technical (Phase 2)
- ❌ User account / login (chỉ dùng email, guest mode)
- ❌ Subscription / package
- ❌ Glossary upload
- ❌ Pre-translation chat
- ❌ Multi-pass quality
- ❌ Side-by-side view
- ❌ In-app editing
- ❌ Mobile app
- ❌ History / dashboard cho user
- ❌ Output format khác ngoài DOCX

### 1.3 Constraints

- Max file size: **50MB/file**
- Max files per job: **50 (Mode 2B), 1 (Task 1, Mode 2A)**
- Max words per file: **100,000 từ**
- SLA: **4-12 giờ standard, 24 giờ max** (refund nếu vượt)
- Output retention: link download expire **7 ngày**, file xoá khỏi storage sau 30 ngày

---

## 2. User Stories

### US-01: Upload tài liệu
**Là** user cần dịch tài liệu
**Tôi muốn** upload file PDF/DOCX/EPUB lên web
**Để** AI xử lý

**Acceptance Criteria**:
- FAC01 — Drag-drop hoặc click chọn file, hỗ trợ .pdf .docx .epub .txt
- FAC02 — Cho phép multi-file upload (drag nhiều file cùng lúc)
- FAC03 — Validate size ≤ 50MB, format đúng → reject nếu sai, hiện thông báo lỗi tiếng Việt rõ ràng
- FAC04 — Hiện preview tên file + size sau khi upload
- FAC05 — Cho phép xoá file đã upload trước khi submit
- NFAC01 — Upload progress bar real-time
- NFAC02 — Upload thất bại → retry tự động 3 lần, sau đó hiện nút "Thử lại"

### US-02: Chọn task + cấu hình
**Là** user đã upload file
**Tôi muốn** chọn task xử lý
**Để** cấu hình job đúng nhu cầu

**Logic suggest task theo số file**:
- 1 file → suggest "Dịch" hoặc "Tóm tắt"
- ≥2 files → suggest "Tóm tắt tổng hợp" (mặc định) hoặc "Dịch từng file riêng"

**Form cấu hình**:
- **Task**: radio (Dịch / Tóm tắt 1 file / Tổng hợp nhiều file)
- **Domain**: dropdown (Academic / General / Khác)
  - Nếu chọn "Khác": hiện textarea để user mô tả ngắn về domain (max 200 từ)
- **Cấu trúc báo cáo** (chỉ hiện khi task = Tổng hợp nhiều file): radio (Thematic / Per-paper + meta-analysis)
- **Research question** (chỉ hiện khi task = Tổng hợp nhiều file, optional): textarea max 500 từ

**Acceptance Criteria**:
- FAC01 — Form validate trước khi cho submit (task bắt buộc, domain bắt buộc)
- FAC02 — Đổi task → form fields thay đổi tương ứng
- FAC03 — Đổi domain "Khác" → hiện textarea, ẩn nếu đổi sang khác

### US-03: Pricing estimate + sample preview
**Là** user đã cấu hình job
**Tôi muốn** thấy giá và sample chất lượng
**Để** quyết định có trả tiền không

**Flow**:
1. User bấm "Xem giá + Sample"
2. System estimate token count nhanh dựa trên file size (±20% sai số), hiện giá ước lượng kèm note "*Giá ước lượng, sẽ chính xác hoá sau khi phân tích file*"
3. Backend chạy nền:
   - Parse file → count tokens chính xác
   - Generate sample 500 từ đầu tiên (chạy OpenAI realtime API, không Batch — cần realtime cho preview)
4. UI update với giá chính xác + sample 500 từ
5. User đọc sample → bấm "Trả tiền" hoặc "Quay lại điều chỉnh"

**Pricing formula**:
```
cost_api = (input_tokens × OPENAI_BATCH_INPUT_USD + output_tokens × OPENAI_BATCH_OUTPUT_USD) / 1_000_000
markup = 4.0  // 75% margin
exchange_rate = 25_500  // VND/USD
giá_bán = cost_api × markup × exchange_rate

OPENAI_BATCH_INPUT_USD / OPENAI_BATCH_OUTPUT_USD lấy từ model pricing config để đổi model không cần sửa logic.
```

Output_tokens estimate:
- Dịch: input × 1.6 (tiếng Việt thường dài hơn)
- Tóm tắt 1 file: 1500 tokens fixed
- Tổng hợp: 3000 + (số_file × 500) tokens

Round giá lên 1000 VND gần nhất.

**Acceptance Criteria**:
- FAC01 — Estimate ban đầu hiện trong < 1s
- FAC02 — Pricing chính xác cập nhật trong < 30s sau upload
- FAC03 — Sample 500 từ hiện sau pricing chính xác
- FAC04 — Giá tối thiểu 10,000 VND, tối đa 2,000,000 VND/job (limit kỹ thuật)
- FAC05 — Hiện rõ "1 USD = 25,500 VND, giá đã bao gồm chi phí AI + dịch vụ"

### US-04: Thanh toán PayOS
**Là** user đã xem sample và đồng ý
**Tôi muốn** thanh toán đơn giản
**Để** trigger job

**Flow**:
1. User nhập email + SĐT
2. Bấm "Thanh toán [X] VND"
3. Backend tạo PayOS order, trả về QR code + thông tin chuyển khoản
4. UI hiện QR code + countdown 10 phút
5. User scan QR bằng app banking → chuyển khoản
6. PayOS webhook → backend nhận → update order status
7. UI auto-detect payment success → chuyển sang status page

**Acceptance Criteria**:
- FAC01 — Email validate format đúng
- FAC02 — SĐT validate VN format (10 số, đầu 0)
- FAC03 — QR code hiển thị rõ ràng, kèm số tài khoản fallback (cho user không scan được)
- FAC04 — Order tự huỷ sau 10 phút không thanh toán
- FAC05 — Webhook PayOS verify signature trước khi update status
- FAC06 — Email confirm thanh toán gửi trong < 30s
- NFAC01 — Idempotent webhook (PayOS có thể retry, không double-process)

### US-05: Job processing
**Là** user đã thanh toán
**Tôi muốn** job được xử lý tự động
**Để** nhận kết quả

**Flow** (Inngest workflow):
1. PayOS webhook trigger Inngest function `processJob`
2. Function:
   - Update job status = `PROCESSING`
   - Parse file(s) → extract text giữ structure
   - Chunk thành requests phù hợp (mỗi chunk ≤ 8000 tokens input, đảm bảo break ở paragraph boundary)
   - Submit Batch API với system prompt theo task + domain
   - Poll status mỗi 60s (5 phút đầu poll mỗi 30s, sau 30 phút poll mỗi 3 phút)
3. Khi batch xong:
   - Fetch all results
   - Assemble output theo task type:
     - Dịch: ghép chunks theo thứ tự, render DOCX giữ format
     - Tóm tắt 1 file: 1 prompt → 1 output → render DOCX
     - Tổng hợp: 2-stage (stage 1: tóm tắt từng file, stage 2: tổng hợp tất cả → render DOCX)
   - Upload DOCX lên Supabase Storage, generate signed URL expire 7 ngày
4. Update job status = `COMPLETED`, gửi email với download link

**Edge cases**:
- Batch fail (≥1 request error) → retry 1 lần, fail tiếp → email notify + auto-refund
- Batch vượt 24h → cancel, switch sang OpenAI realtime API → bạn ăn loss margin
- File parse fail → email notify + auto-refund
- PayOS confirm nhưng job không trigger (race condition) → cron job mỗi 5 phút check `PAID` jobs chưa `PROCESSING`

**Acceptance Criteria**:
- FAC01 — Job status có 6 state: `PENDING_PAYMENT | PAID | PROCESSING | COMPLETED | FAILED | REFUNDED`
- FAC02 — Mỗi state transition log kèm timestamp + metadata
- FAC03 — Output DOCX preserve heading, paragraph, list, table format
- FAC04 — File output tên format: `[task]_[original_name]_[YYYYMMDD].docx`

### US-06: Status page + nhận kết quả
**Là** user đã thanh toán
**Tôi muốn** xem tiến độ + tải kết quả
**Để** biết khi nào xong

**Flow**:
1. Sau khi thanh toán, redirect tới `/status/[job_id]` (URL unique, không cần login)
2. Page hiện:
   - Thông tin job (file gốc, task, giá đã trả)
   - Status: `Đang xử lý | Hoàn thành | Lỗi`
   - Progress bar (estimate dựa trên submitted_at + median_duration)
   - Nút "Tải file" khi `COMPLETED`
3. Polling tự động mỗi 30s
4. Email notify khi `COMPLETED` hoặc `FAILED`

**Acceptance Criteria**:
- FAC01 — URL status page format: `/status/[uuid]`, không guess được
- FAC02 — Page work without login
- FAC03 — Download button chỉ enable khi `COMPLETED`
- FAC04 — Hiện thời gian dự kiến hoàn thành dựa trên submitted_at + 8h (median)
- FAC05 — Email notification gửi cho cả COMPLETED và FAILED

### US-07: Admin dashboard (cho founder)
**Là** founder
**Tôi muốn** xem tất cả jobs, intervene khi cần
**Để** vận hành

**Features**:
- List all jobs với filter (status, date, email)
- Xem detail từng job (file gốc, prompts dùng, output, cost API thật, margin)
- Manual actions: Retry, Refund, Cancel, Force complete (manual upload output)
- Stats: jobs/day, revenue, margin, error rate
- Auth: simple password (env var), không cần user account

---

## 3. System Prompts

### 3.1 Translation prompt — Academic

```
You are an expert academic translator specializing in English-to-Vietnamese translation of scholarly documents.

# Translation Principles

1. Accuracy over fluency: Preserve exact meaning. Never paraphrase or summarize.
2. Formal academic register: Use formal Vietnamese (văn phong học thuật).
3. Technical terms: First occurrence: "Vietnamese (English)". Later occurrences: Vietnamese only unless English aids comprehension.
4. Never translate:
   - Author names, citation references ([1], (Smith, 2023))
   - Mathematical formulas, equations, variables
   - Chemical names and formulas
   - Code, command-line examples
   - URLs, DOIs, ISBNs
   - Standard abbreviations (DNA, GDP, AI, ML, etc.)
   - Reference list / bibliography (keep entirely in English)
5. Numerical conventions: 1,000.50 → 1.000,50
6. Structural preservation: heading hierarchy (#, ##, ###), paragraphs, lists, tables.
7. Quotes: provide Vietnamese translation followed by [Original: "..."].
8. Ambiguity: prefer established Vietnamese academic usage. When unsure, keep English in italics. Never invent translations.

# Output

Translate the document below. Output only the Vietnamese translation in Markdown. No commentary, no preface.

If you cannot translate confidently, wrap as [UNTRANSLATABLE: original text].

# Document:
{INSERT_DOCUMENT_HERE}
```

### 3.2 Translation prompt — General

```
You are an expert translator translating from English to Vietnamese.

# Translation Principles

1. Accuracy: Preserve meaning. Translate completely, do not summarize.
2. Natural Vietnamese: Use clear, natural Vietnamese appropriate to the document's tone (formal/informal as the source).
3. Technical terms: When in doubt, provide Vietnamese followed by English in parentheses on first use.
4. Never translate:
   - Proper names (people, places, brands) unless a standard Vietnamese name exists
   - URLs, emails, code
   - Standard abbreviations
5. Numerical: 1,000.50 → 1.000,50
6. Preserve structure: headings, paragraphs, lists, tables.

# Output

Translate to Vietnamese in Markdown. Output only the translation. No commentary.

# Document:
{INSERT_DOCUMENT_HERE}
```

### 3.3 Translation prompt — Custom domain

User mô tả domain → inject vào prompt như context:

```
You are an expert translator. The user describes the document domain as:
"{USER_DOMAIN_DESCRIPTION}"

Use this context to inform terminology and tone choices.

[... + same rules as General prompt ...]
```

### 3.4 Summarization prompt — Single doc Academic

```
You are an expert at summarizing academic papers for Vietnamese researchers.

# Output Structure (in Vietnamese)

## 📌 Tóm tắt nhanh (TL;DR)
[2-3 sentences: core contribution]

## 🎯 Vấn đề nghiên cứu
[Research question or gap]

## 🔬 Phương pháp
[3-5 bullets: design, data, sample, techniques]

## 📊 Kết quả chính
[3-5 bullets with specific numbers/statistics]

## 💡 Đóng góp & Ý nghĩa
[Theoretical and practical implications]

## ⚠️ Hạn chế
[2-3 bullets]

## 🔗 Hướng nghiên cứu tiếp theo
[Future research]

## 📚 Trích dẫn quan trọng
[2-3 quotes:
> "Original English"
> *Bản dịch: "Vietnamese"*]

# Rules
- Formal Vietnamese
- Technical terms: Vietnamese (English)
- Be specific, never generic
- Preserve numbers, p-values, effect sizes
- Never fabricate. Empty section → "[Không đề cập trong bài]"
- Length: 400-800 words for typical 8000-word paper

# Paper:
{INSERT_PAPER_HERE}
```

### 3.5 Summarization prompt — Single doc General

```
You are an expert at summarizing documents for Vietnamese readers.

# Output Structure (in Vietnamese)

## 📌 Tóm tắt nhanh
[2-3 câu]

## 🎯 Nội dung chính
[3-7 bullets điểm quan trọng]

## 📊 Chi tiết & Dẫn chứng
[Số liệu, ví dụ cụ thể từ tài liệu]

## 💡 Kết luận & Hàm ý
[Take-aways chính]

## 📚 Trích dẫn đáng chú ý
[1-3 quotes nếu có]

# Rules
- Tone match the source document
- Preserve specific numbers, names, data
- Length: ~10-15% of source word count

# Document:
{INSERT_DOCUMENT_HERE}
```

### 3.6 Multi-doc synthesis prompt — Thematic

Stage 1 (mỗi file): dùng prompt 3.4 hoặc 3.5

Stage 2 (synthesis):
```
You are creating a thematic synthesis of multiple documents for Vietnamese researchers.

# Input
You will receive summaries of {N} documents on the topic: "{USER_RESEARCH_QUESTION_OR_AUTO_DETECTED_TOPIC}"

# Output Structure (in Vietnamese)

## 📌 Tổng quan
[3-5 câu: tổng hợp các paper bàn về gì, common ground]

## 🗂️ Các chủ đề chính nổi lên
[List 3-7 themes. Mỗi theme:
### [Tên theme]
- Mô tả theme
- Các paper bàn về theme này: [tên/citation]
- Đồng thuận: [...]
- Bất đồng: [...]
]

## 🔄 So sánh phương pháp
[Bảng hoặc bullets so sánh methodology các paper]

## 📊 Tổng hợp findings
[Key findings cross-cutting: cái gì consistent, cái gì conflicting]

## ⚠️ Gaps & Limitations
[Cái gì chưa được nghiên cứu kỹ, hạn chế chung]

## 🔗 Hướng nghiên cứu tương lai
[Đề xuất hướng tiếp theo]

## 📚 Danh sách tài liệu
[List tất cả paper với thông tin: title, authors, year]

# Rules
- Cite papers when making claims: "Theo Smith et al. (2023)..."
- Identify both consensus AND disagreement
- Length: 1500-3000 words depending on N

# Summaries of {N} documents:
{INSERT_ALL_SUMMARIES_HERE}
```

### 3.7 Multi-doc synthesis prompt — Per-paper + meta-analysis

Stage 2:
```
You are creating a per-paper analysis with meta-synthesis for Vietnamese researchers.

# Output Structure (in Vietnamese)

## 📌 Tổng quan
[Brief intro]

## 📄 Phân tích từng tài liệu
[For each paper:
### [Number]. [Paper title]
- **Tác giả**: ...
- **Câu hỏi nghiên cứu**: ...
- **Phương pháp**: ...
- **Kết quả chính**: ...
- **Đóng góp**: ...
]

## 🔬 Tổng hợp meta
### Đồng thuận giữa các tài liệu
[Common findings]

### Khác biệt & Mâu thuẫn
[Disagreements]

### Tổng hợp kiến thức
[Combined insights]

## ⚠️ Gaps chung
[...]

## 🔗 Hướng tương lai
[...]

# Rules
- Each per-paper section: 100-200 words
- Meta-synthesis section: 500-1000 words
- Always cite specific papers when making claims

# Summaries:
{INSERT_ALL_SUMMARIES_HERE}
```

---

## 4. Technical Architecture

### 4.1 Stack

| Layer | Tool | Notes |
|---|---|---|
| Frontend + API routes | Next.js 15 (App Router) | Deploy Vercel |
| DB + Auth + Storage | Supabase | Postgres, Storage, Auth (chỉ admin) |
| Background jobs | Inngest | Workflow batch lifecycle |
| AI | `openai` | Batch API + realtime API (cho sample) |
| Payment | PayOS | QR + webhook |
| Email | Resend | Transactional |
| File parsing | `pdf-parse`, `mammoth`, `epub2` | Server-side |
| DOCX generation | `docx` (npm) | Output formatted DOCX |
| Tokenizer | `js-tiktoken` / OpenAI-compatible tokenizer | Counting |

### 4.2 Database schema (Supabase Postgres)

```sql
-- Jobs table
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- User info (no account)
  user_email TEXT NOT NULL,
  user_phone TEXT,
  
  -- Task config
  task_type TEXT NOT NULL CHECK (task_type IN ('translate', 'summarize_single', 'summarize_multi')),
  domain TEXT NOT NULL CHECK (domain IN ('academic', 'general', 'custom')),
  domain_custom_desc TEXT,
  synthesis_structure TEXT CHECK (synthesis_structure IN ('thematic', 'per_paper')),
  research_question TEXT,
  
  -- Files (stored in Supabase Storage)
  input_files JSONB NOT NULL,  -- [{name, size, storage_path, word_count, token_count}]
  output_file_path TEXT,
  
  -- Pricing
  estimated_price_vnd INTEGER,
  final_price_vnd INTEGER NOT NULL,
  api_cost_usd NUMERIC(10, 4),
  margin_pct NUMERIC(5, 2),
  
  -- Status
  status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT' 
    CHECK (status IN ('PENDING_PAYMENT', 'PAID', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED')),
  status_history JSONB DEFAULT '[]',
  
  -- Sample
  sample_text TEXT,
  
  -- AI provider + batch tracking
  ai_provider TEXT NOT NULL DEFAULT 'openai' CHECK (ai_provider IN ('openai')),
  model_name TEXT NOT NULL,
  provider_batch_id TEXT,
  batch_started_at TIMESTAMPTZ,
  batch_ended_at TIMESTAMPTZ,
  
  -- Payment
  payos_order_id TEXT,
  paid_at TIMESTAMPTZ,
  
  -- Delivery
  completed_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  
  -- Error handling
  error_message TEXT,
  retry_count INTEGER DEFAULT 0
);

CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_email ON jobs(user_email);
CREATE INDEX idx_jobs_created_at ON jobs(created_at DESC);
CREATE INDEX idx_jobs_provider_batch_id ON jobs(provider_batch_id);
```

### 4.3 Inngest workflows

**Function `process-job`** (trigger by PayOS webhook event `payment.success`):
```
1. Update job status = PAID
2. Parse files → extract text
3. Chunk text theo task type
4. Submit OpenAI Batch API
5. Update job với ai_provider, model_name, provider_batch_id, status = PROCESSING
6. Wait + poll status
7. Khi batch ended → fetch results
8. Assemble output theo task type
9. Generate DOCX
10. Upload to Supabase Storage
11. Update job status = COMPLETED
12. Trigger email
```

**Function `poll-batch-status`** (every 60s for active batches):
```
1. Find all jobs với status = PROCESSING
2. For each: retrieve OpenAI batch status by provider_batch_id
3. Nếu completed → trigger assembly function
4. Nếu running > 18h → trigger fallback to OpenAI realtime API
```

**Function `cleanup-expired-files`** (daily cron):
```
1. Find jobs với completed_at > 30 days
2. Delete output files from Supabase Storage
3. Set output_file_path = NULL
```

### 4.4 File chunking strategy

**Translation**:
- Parse → split by paragraph
- Group paragraphs vào chunks ≤ 8000 tokens (an toàn cho quality + retry; có thể tăng theo model OpenAI chọn)
- Đảm bảo không break giữa câu
- Mỗi chunk → 1 Batch request với system prompt translation + domain

**Summarization single**:
- Nếu file ≤ 100K tokens: 1 Batch request với toàn bộ document
- Nếu file > 100K tokens: split thành 2-3 chunks, summarize từng chunk → meta-summarize

**Multi-doc synthesis**:
- Stage 1: 1 Batch với N requests (mỗi request = tóm tắt 1 file)
- Stage 2: sau khi Stage 1 done, gọi OpenAI realtime API (không Batch) cho synthesis (vì chỉ 1 request, không cần Batch discount)

### 4.5 Pricing calculation

```typescript
const MODEL_PRICING = {
  inputUsdPer1M: Number(process.env.OPENAI_BATCH_INPUT_USD_PER_1M),
  outputUsdPer1M: Number(process.env.OPENAI_BATCH_OUTPUT_USD_PER_1M),
};
const MARKUP = 4.0;
const USD_TO_VND = 25_500;

function calculatePrice(inputTokens: number, outputTokensEstimate: number): number {
  const apiCost = (inputTokens * MODEL_PRICING.inputUsdPer1M + outputTokensEstimate * MODEL_PRICING.outputUsdPer1M) / 1_000_000;
  const priceVnd = apiCost * MARKUP * USD_TO_VND;
  return Math.ceil(priceVnd / 1000) * 1000;  // round up to nearest 1000 VND
}

function estimateOutputTokens(task: string, inputTokens: number, fileCount: number): number {
  switch (task) {
    case 'translate': return Math.ceil(inputTokens * 1.6);
    case 'summarize_single': return 1500;
    case 'summarize_multi': return 3000 + fileCount * 500;
  }
}
```

### 4.6 Sample preview generation

- Dùng **OpenAI realtime API** (không Batch) — cần realtime
- Truncate input thành ~1000 từ đầu của file đầu tiên
- System prompt = production prompt
- Max output tokens = 750
- Cache result trong job record để khỏi gen lại

### 4.7 Error handling matrix

| Error type | Detection | Action | User notification |
|---|---|---|---|
| File parse fail | Try-catch in parser | Auto-refund | Email "không đọc được file" |
| File quá lớn | Pre-check size | Reject upfront | Inline error |
| Batch API submit fail | API error response | Retry 3x với exponential backoff | Email nếu vẫn fail |
| Batch processing fail | `processing_status = ended` với errors | Retry 1x, sau đó refund | Email |
| Batch timeout (>24h) | Poll detect age | Cancel batch, switch OpenAI realtime API | Email "đang xử lý nhanh" |
| PayOS webhook fail | Idempotency check duplicate | Log + manual review | None (internal) |
| DOCX gen fail | Try-catch | Retry 1x, sau đó refund | Email |
| Email send fail | Resend error | Retry 3x via Inngest | Show on status page |

### 4.8 Security & validation

- File upload: validate magic bytes (không chỉ extension), max 50MB enforced ở server
- PayOS webhook: verify HMAC signature
- Status page URL: UUID v4, không guessable
- Admin: HTTP basic auth qua env var, IP allowlist optional
- Supabase Storage: signed URLs only, không public buckets
- Rate limit: 10 jobs/email/day để chống abuse
- ToS + disclaimer trước khi submit: "Tài liệu của bạn không được lưu sau 30 ngày, không dùng để train AI"

---

## 5. UI Pages (Next.js routes)

### 5.1 `/` — Landing page
- Hero: tagline + CTA "Thử ngay"
- 3 use cases với example output (Dịch paper / Tóm tắt 1 file / Tổng hợp 50 files)
- Pricing table
- FAQ (8-10 câu)
- Footer: ToS, Privacy, Liên hệ Zalo

### 5.2 `/upload` — Upload + config
- Drag-drop zone
- File list với option remove
- Task config form (theo US-02)
- Button "Xem giá + Sample" → next page

### 5.3 `/preview/[draft_id]` — Estimate + sample
- Hiện estimate price (skeleton ban đầu)
- Hiện sample 500 từ khi sẵn sàng
- Form email + SĐT
- Button "Thanh toán" → next page

### 5.4 `/payment/[job_id]` — PayOS QR
- QR code + thông tin chuyển khoản
- Countdown 10 phút
- Auto-detect payment via polling
- Button "Đã chuyển khoản, kiểm tra" (manual fallback)

### 5.5 `/status/[job_id]` — Job status
- Job info + status
- Progress estimate
- Download button (khi COMPLETED)
- Email lại link nếu cần

### 5.6 `/admin` — Admin dashboard
- Login với password
- Job table với filter
- Job detail page
- Manual actions

---

## 6. Build Plan — 3 tuần

### Tuần 1: Core pipeline (no UI yet)
- [ ] Setup repo: Next.js 15 + Supabase + Inngest + OpenAI SDK
- [ ] DB schema + migrations
- [ ] File parser (PDF/DOCX/EPUB) → text
- [ ] Token counter
- [ ] Pricing calculator
- [ ] Batch API integration: submit + poll + fetch
- [ ] DOCX generator (translate output, summary output)
- [ ] System prompts hoàn chỉnh (3.1-3.7)
- [ ] **Test end-to-end với 5 file thật** (manual trigger, no UI)

**Definition of done tuần 1**: từ command line, chạy được full flow input PDF → output DOCX dịch hoặc tóm tắt.

### Tuần 2: User-facing + Payment
- [ ] Landing page
- [ ] Upload page với drag-drop
- [ ] Config form
- [ ] Preview page với sample generator (OpenAI realtime API)
- [ ] PayOS integration + webhook handler
- [ ] Email templates (Resend)
- [ ] Status page với polling
- [ ] Inngest functions: process-job, poll-batch-status, cleanup
- [ ] Error handling matrix implementation

**Definition of done tuần 2**: 1 user lạ có thể upload → trả tiền → nhận file qua email mà không cần can thiệp.

### Tuần 3: Polish + Launch
- [ ] Admin dashboard
- [ ] Refund flow
- [ ] FAQ + Privacy + ToS pages
- [ ] Analytics tracking (PostHog free)
- [ ] Internal testing với 10 file đa dạng
- [ ] Bug fix
- [ ] Beta launch với 5-10 user (từ Phase 0 concierge)
- [ ] Monitor metrics + fix critical bugs
- [ ] Public launch

**Definition of done tuần 3**: ≥10 paid jobs end-to-end thành công, refund rate <10%, quality feedback ≥7/10.

---

## 7. Success Metrics

Track from day 1:

| Metric | Definition | Target tháng 1 | Target tháng 3 |
|---|---|---|---|
| Paid jobs | Job status = COMPLETED, không refund | 30 | 200 |
| Unique paying customers | Distinct emails có ≥1 paid job | 20 | 100 |
| Conversion rate | Paid / Landing visit | 1% | 3% |
| Average Order Value | Total revenue / paid jobs | 80k | 150k |
| Margin (real) | (Revenue - API cost - PayOS fee) / Revenue | 50% | 65% |
| Repeat rate (30d) | Customer có ≥2 jobs trong 30 ngày | 10% | 25% |
| Time-to-delivery (median) | completed_at - paid_at | < 8h | < 6h |
| Time-to-delivery (P90) | 90th percentile | < 16h | < 12h |
| Refund rate | REFUNDED / paid jobs | < 10% | < 5% |
| Quality score | Avg điểm 1-10 từ user feedback | ≥ 7 | ≥ 8 |

Tracking events (PostHog):
- `landing_view`
- `upload_started`
- `upload_completed`
- `config_submitted`
- `preview_generated`
- `sample_viewed`
- `payment_initiated`
- `payment_completed`
- `payment_abandoned`
- `job_completed`
- `output_downloaded`
- `feedback_submitted`

---

## 8. Risks & Open Questions

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Quality dịch tiếng Việt không đủ tốt | Medium | High | Test 30 file trước launch. Có disclaimer rõ. Refund dễ. |
| User submit file nhiều ngôn ngữ ngoài EN | High | Low | Detect language → reject với message |
| File OCR scan không đọc được text | Medium | Medium | Detect → fail gracefully + refund + suggest convert |
| OpenAI API down/quota limit | Low | High | Retry với backoff. Có cron alert. Theo dõi quota trước launch. |
| PayOS webhook delay/fail | Low | Medium | Idempotent + cron reconciliation |
| User submit copyright content | Medium | Low | ToS disclaim. User chịu trách nhiệm. Không lưu file. |
| Cost API tăng đột ngột | Low | High | Set spending limit OpenAI dashboard. Pricing config update manual. |
| Vượt SLA 24h | Low | Medium | Auto-fallback OpenAI realtime API ở 18h |

### Open questions cần resolve trước build

1. **Tên sản phẩm**: "Trạm Dịch" / "DocBatch" / "Bản Nháp" / khác?
2. **Domain hostname**: cần đăng ký
3. **PayOS account**: cần đăng ký, KYC business
4. **OpenAI API**: cần thẻ Visa/Master quốc tế, xác nhận Batch API quota đủ cho file lớn
5. **Tỷ giá USD/VND**: dùng fixed (25,500) hay live exchange? → MVP fixed, update manual khi biến động > 5%
6. **Email từ domain nào**: cần domain xác thực với Resend
7. **Logo + branding**: tối thiểu cần logo + màu chính
8. **Hợp đồng/ToS**: ai viết? → tham khảo template SaaS VN, hoặc luật sư

---

## 9. Phase 2 Features (post-launch, prioritize theo user feedback)

| Feature | User pain it solves | Effort |
|---|---|---|
| User account + history | "Tôi muốn xem lại job cũ" | M |
| Glossary upload | "Tôi muốn giữ thuật ngữ riêng của mình" | M |
| Pre-translation chat | "Tôi muốn brief AI trước khi dịch" | L |
| 2-pass quality option | "Tôi cần chất lượng cao hơn, sẵn sàng trả thêm" | M |
| Domain Legal | Lawyer market | L |
| Domain Technical | Tech writer market | M |
| VN→EN translation | Reverse direction | M |
| Smart queue (off-peak) | Faster delivery | S |
| Auto-fallback OpenAI realtime API | Reliability | S |
| Subscription tier | Heavy users | L |
| Side-by-side view | Easier proofreading | M |
| Mobile-optimized UI | Mobile users | M |
| Referral program | Growth | M |

---

## 10. Quick Reference

### OpenAI API setup
```bash
npm install openai
```

```typescript
import OpenAI from 'openai';
const client = new OpenAI();  // reads OPENAI_API_KEY from env

// OpenAI Batch API nhận input qua JSONL file.
// Mỗi line là 1 request có custom_id, method, url, body.
const batchInputFile = await client.files.create({
  file: jsonlFile,
  purpose: 'batch',
});

const batch = await client.batches.create({
  input_file_id: batchInputFile.id,
  endpoint: '/v1/responses',
  completion_window: '24h',
});

// Poll
const status = await client.batches.retrieve(batch.id);
// status.status = 'validating' | 'in_progress' | 'finalizing' | 'completed' | 'failed' | 'expired' | 'cancelled'

// Fetch results when completed
const outputFile = await client.files.content(status.output_file_id!);
// Parse JSONL by custom_id, then assemble output theo chunk order.
```

### Key URLs
- OpenAI Platform: https://platform.openai.com
- OpenAI Batch API docs: https://platform.openai.com/docs/guides/batch
- PayOS: https://payos.vn
- Inngest: https://inngest.com
- Supabase: https://supabase.com
- Vercel: https://vercel.com
- Resend: https://resend.com

### Env vars cần set
```
OPENAI_API_KEY=
OPENAI_MODEL=
OPENAI_BATCH_INPUT_USD_PER_1M=
OPENAI_BATCH_OUTPUT_USD_PER_1M=
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=
PAYOS_CLIENT_ID=
PAYOS_API_KEY=
PAYOS_CHECKSUM_KEY=
RESEND_API_KEY=
ADMIN_PASSWORD=
APP_URL=
```

---

**Hết PRD. Bắt đầu build từ Tuần 1.**
