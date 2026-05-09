# Prototype Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an end-to-end mocked prototype flow from upload/config to preview, payment, and status, including required email for invoice and output delivery.

**Architecture:** Keep work inside the existing Vite React prototype. Add one local storage-backed mock data module that stores draft and job records by id, then update existing pages to read/write that module instead of hard-coded page-local values. No real OpenAI, PayOS, Supabase, file parsing, or email delivery in this slice.

**Tech Stack:** React 18, React Router 7, Vite 6, TypeScript, Tailwind CSS classes already present in prototype, browser localStorage for mock persistence.

---

## File Structure

- Create: `prototype/src/app/lib/mockFlow.ts`
  - Owns prototype-only data types, ids, localStorage read/write helpers, price/sample generation, and status timeline helpers.
- Modify: `prototype/src/app/pages/UploadPage.tsx`
  - Saves selected file metadata and task config to a draft record, then navigates to preview.
- Modify: `prototype/src/app/pages/PreviewPage.tsx`
  - Loads draft by `draftId`, shows correct task/file summary, computes price/sample from draft, requires email for invoice/output, creates job.
- Modify: `prototype/src/app/pages/PaymentPage.tsx`
  - Loads job by `jobId`, shows email and payment details from job, removes auto-success timer, adds manual “Tôi đã thanh toán” confirmation.
- Modify: `prototype/src/app/pages/StatusPage.tsx`
  - Loads job by `jobId`, shows task/files/email, simulates processing timeline, displays completion/download state.

---

### Task 1: Add mock flow data module

**Files:**
- Create: `prototype/src/app/lib/mockFlow.ts`

- [ ] **Step 1: Create `prototype/src/app/lib/mockFlow.ts`**

```typescript
export type TaskType = "translate" | "summarize_single" | "summarize_multi";
export type Domain = "academic" | "general" | "custom";
export type SynthesisStructure = "thematic" | "per_paper";
export type JobStatus = "PENDING_PAYMENT" | "PAID" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface DraftFile {
  id: string;
  name: string;
  size: number;
  extension: string;
}

export interface DraftRecord {
  id: string;
  createdAt: string;
  files: DraftFile[];
  taskType: TaskType;
  domain: Domain;
  customDomain: string;
  synthesisStructure: SynthesisStructure;
  researchQuestion: string;
}

export interface JobRecord extends DraftRecord {
  jobId: string;
  email: string;
  phone: string;
  estimatedPriceVnd: number;
  finalPriceVnd: number;
  wordEstimate: number;
  sampleText: string;
  status: JobStatus;
  paidAt?: string;
  completedAt?: string;
}

const DRAFTS_KEY = "tramdich.prototype.drafts";
const JOBS_KEY = "tramdich.prototype.jobs";

function readMap<T>(key: string): Record<string, T> {
  const raw = window.localStorage.getItem(key);
  if (!raw) return {};

  try {
    return JSON.parse(raw) as Record<string, T>;
  } catch {
    return {};
  }
}

function writeMap<T>(key: string, value: Record<string, T>) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function createId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function saveDraft(input: Omit<DraftRecord, "id" | "createdAt">): DraftRecord {
  const draft: DraftRecord = {
    ...input,
    id: createId("draft"),
    createdAt: new Date().toISOString(),
  };

  const drafts = readMap<DraftRecord>(DRAFTS_KEY);
  drafts[draft.id] = draft;
  writeMap(DRAFTS_KEY, drafts);

  return draft;
}

export function getDraft(id: string | undefined): DraftRecord | null {
  if (!id) return null;
  const drafts = readMap<DraftRecord>(DRAFTS_KEY);
  return drafts[id] ?? null;
}

export function saveJob(input: Omit<JobRecord, "jobId" | "status">): JobRecord {
  const job: JobRecord = {
    ...input,
    jobId: createId("job"),
    status: "PENDING_PAYMENT",
  };

  const jobs = readMap<JobRecord>(JOBS_KEY);
  jobs[job.jobId] = job;
  writeMap(JOBS_KEY, jobs);

  return job;
}

export function getJob(id: string | undefined): JobRecord | null {
  if (!id) return null;
  const jobs = readMap<JobRecord>(JOBS_KEY);
  return jobs[id] ?? null;
}

export function updateJob(id: string, updates: Partial<JobRecord>): JobRecord | null {
  const jobs = readMap<JobRecord>(JOBS_KEY);
  const current = jobs[id];
  if (!current) return null;

  const next = { ...current, ...updates };
  jobs[id] = next;
  writeMap(JOBS_KEY, jobs);

  return next;
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getTaskLabel(taskType: TaskType) {
  switch (taskType) {
    case "translate":
      return "Dịch tài liệu";
    case "summarize_single":
      return "Tóm tắt 1 file";
    case "summarize_multi":
      return "Tổng hợp nhiều file";
  }
}

export function getDomainLabel(domain: Domain, customDomain: string) {
  switch (domain) {
    case "academic":
      return "Academic (Học thuật)";
    case "general":
      return "General (Tổng quát)";
    case "custom":
      return customDomain;
  }
}

export function estimateWords(files: DraftFile[]) {
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  return Math.max(1200, Math.round(totalBytes / 6));
}

export function estimateOutputTokens(taskType: TaskType, inputTokens: number, fileCount: number) {
  switch (taskType) {
    case "translate":
      return Math.ceil(inputTokens * 1.6);
    case "summarize_single":
      return 1500;
    case "summarize_multi":
      return 3000 + fileCount * 500;
  }
}

export function calculatePrototypePrice(draft: DraftRecord) {
  const wordEstimate = estimateWords(draft.files);
  const inputTokens = Math.ceil(wordEstimate * 1.35);
  const outputTokens = estimateOutputTokens(draft.taskType, inputTokens, draft.files.length);
  const inputUsdPer1M = 1.25;
  const outputUsdPer1M = 10;
  const markup = 4;
  const usdToVnd = 25500;
  const apiCost = (inputTokens * inputUsdPer1M + outputTokens * outputUsdPer1M) / 1_000_000;
  const price = Math.max(10000, apiCost * markup * usdToVnd);

  return {
    wordEstimate,
    estimatedPriceVnd: Math.ceil(price * 0.95 / 1000) * 1000,
    finalPriceVnd: Math.ceil(price / 1000) * 1000,
  };
}

export function createSampleText(draft: DraftRecord) {
  if (draft.taskType === "translate") {
    return `# Bản dịch mẫu\n\nĐây là phần dịch thử 500 từ đầu tiên cho file **${draft.files[0]?.name ?? "tài liệu"}**.\n\nNội dung mẫu giữ nguyên heading, đoạn văn, danh sách và thuật ngữ chính. Các thuật ngữ chuyên môn sẽ được trình bày theo dạng tiếng Việt (English) ở lần xuất hiện đầu tiên.\n\n## Ghi chú chất lượng\n\nBản đầy đủ sẽ được xử lý bằng OpenAI Batch API sau khi thanh toán. Link tải file DOCX sẽ gửi về email bạn cung cấp.`;
  }

  if (draft.taskType === "summarize_single") {
    return `# Tóm tắt mẫu\n\n## Tóm tắt nhanh\n\nTài liệu **${draft.files[0]?.name ?? "đã upload"}** sẽ được tóm tắt thành báo cáo tiếng Việt có cấu trúc.\n\n## Nội dung chính\n\n- Vấn đề chính của tài liệu\n- Phương pháp hoặc luận điểm nổi bật\n- Kết quả, số liệu và trích dẫn quan trọng\n\nBản đầy đủ sẽ được gửi qua email sau khi thanh toán.`;
  }

  return `# Tổng hợp mẫu\n\nHệ thống sẽ tổng hợp **${draft.files.length} files** thành một báo cáo tiếng Việt.\n\n## Cấu trúc dự kiến\n\n- Tổng quan chủ đề\n- Các theme chính nổi lên\n- Điểm đồng thuận và bất đồng giữa tài liệu\n- Gaps và hướng nghiên cứu tiếp theo\n\nResearch question: ${draft.researchQuestion || "Không có, hệ thống tự phát hiện chủ đề chính."}`;
}

export function getProcessingSteps(taskType: TaskType) {
  if (taskType === "translate") {
    return ["Phân tích cấu trúc tài liệu", "Dịch văn bản bằng AI", "Tạo file DOCX bản dịch", "Gửi email hóa đơn và link tải"];
  }

  if (taskType === "summarize_single") {
    return ["Phân tích tài liệu", "Tạo báo cáo tóm tắt", "Tạo file DOCX báo cáo", "Gửi email hóa đơn và link tải"];
  }

  return ["Phân tích nhiều tài liệu", "Tóm tắt từng file", "Tổng hợp báo cáo chung", "Gửi email hóa đơn và link tải"];
}
```

- [ ] **Step 2: Run build to catch TypeScript syntax errors**

Run: `PowerShell -Command "Set-Location prototype; npm run build"`

Expected: build may fail if dependencies are not installed; if dependencies exist, failure should not mention `mockFlow.ts` syntax errors.

---

### Task 2: Persist upload draft from UploadPage

**Files:**
- Modify: `prototype/src/app/pages/UploadPage.tsx`

- [ ] **Step 1: Replace local duplicated types and format helper with imports**

At top of `prototype/src/app/pages/UploadPage.tsx`, replace lines defining `TaskType`, `Domain`, `SynthesisStructure`, and `formatFileSize` usage with imports:

```typescript
import {
  type Domain,
  type DraftFile,
  type SynthesisStructure,
  type TaskType,
  formatFileSize,
  saveDraft,
} from "../lib/mockFlow";
```

Keep `UploadedFile` local because it stores browser `File` objects:

```typescript
interface UploadedFile {
  id: string;
  file: File;
  name: string;
  size: number;
}
```

- [ ] **Step 2: Update `handleSubmit` to save draft**

Replace current mock id navigation in `handleSubmit` with:

```typescript
const draft = saveDraft({
  files: files.map<DraftFile>(file => ({
    id: file.id,
    name: file.name,
    size: file.size,
    extension: `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`,
  })),
  taskType,
  domain,
  customDomain,
  synthesisStructure,
  researchQuestion,
});

navigate(`/preview/${draft.id}`);
```

- [ ] **Step 3: Remove local `formatFileSize` function**

Delete the function:

```typescript
const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};
```

- [ ] **Step 4: Run build**

Run: `PowerShell -Command "Set-Location prototype; npm run build"`

Expected: no TypeScript errors from `UploadPage.tsx`.

---

### Task 3: Make PreviewPage read draft and require invoice/output email

**Files:**
- Modify: `prototype/src/app/pages/PreviewPage.tsx`

- [ ] **Step 1: Add mock flow imports**

Add imports:

```typescript
import {
  calculatePrototypePrice,
  createSampleText,
  formatFileSize,
  getDomainLabel,
  getDraft,
  getTaskLabel,
  saveJob,
} from "../lib/mockFlow";
```

- [ ] **Step 2: Load draft and derive pricing/sample**

Inside `PreviewPage`, after state declarations, add:

```typescript
const draft = getDraft(draftId);
const pricing = draft ? calculatePrototypePrice(draft) : null;
```

Replace effect body with:

```typescript
useEffect(() => {
  if (!draft) return;

  setTimeout(() => {
    setEstimatedPrice(pricing!.estimatedPriceVnd);
    setIsLoading(false);
  }, 500);

  setTimeout(() => {
    setFinalPrice(pricing!.finalPriceVnd);
    setSample(createSampleText(draft));
  }, 1200);
}, [draftId]);
```

- [ ] **Step 3: Add missing draft UI state**

Before main return content, add:

```typescript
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
```

- [ ] **Step 4: Replace hard-coded job summary values**

Replace the pricing details block values with draft-derived values:

```tsx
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
```

- [ ] **Step 5: Add uploaded file list under pricing**

Below the pricing details block, add:

```tsx
<div className="border-t border-border pt-4 space-y-2 text-sm">
  <div className="font-medium">File sẽ xử lý</div>
  {draft.files.map(file => (
    <div key={file.id} className="flex justify-between gap-4 text-muted-foreground">
      <span className="truncate">{file.name}</span>
      <span className="shrink-0">{formatFileSize(file.size)}</span>
    </div>
  ))}
</div>
```

- [ ] **Step 6: Change email copy to invoice/output wording**

Replace payment form title and email label helper with:

```tsx
<h3 className="font-semibold mb-4">Thông tin nhận hóa đơn & kết quả</h3>
```

Under email input, add:

```tsx
<p className="text-xs text-muted-foreground mt-2">
  Email này dùng để gửi xác nhận thanh toán, hóa đơn và link tải file kết quả.
</p>
```

- [ ] **Step 7: Create job using draft and email**

Replace mock job id logic in `handlePayment` with:

```typescript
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
```

- [ ] **Step 8: Remove unused `mockSample` constant**

Delete the `mockSample` constant at bottom of file.

- [ ] **Step 9: Run build**

Run: `PowerShell -Command "Set-Location prototype; npm run build"`

Expected: no TypeScript errors from `PreviewPage.tsx`.

---

### Task 4: Make PaymentPage read job and manual-confirm payment

**Files:**
- Modify: `prototype/src/app/pages/PaymentPage.tsx`

- [ ] **Step 1: Add mock flow imports**

Add imports:

```typescript
import { getJob, getTaskLabel, updateJob } from "../lib/mockFlow";
```

- [ ] **Step 2: Load job and remove auto-success simulation**

Inside `PaymentPage`, add:

```typescript
const job = getJob(jobId);
```

Replace the `useEffect` with countdown-only logic:

```typescript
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
```

- [ ] **Step 3: Add missing job UI state**

Before main return content, add:

```typescript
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
```

- [ ] **Step 4: Use job data in bank info**

Replace `bankInfo` with:

```typescript
const bankInfo = {
  bank: "Vietcombank",
  accountNumber: "1234567890",
  accountName: "TRAM DICH",
  amount: job.finalPriceVnd.toLocaleString("vi-VN"),
  content: `TRAMDICH ${job.jobId}`,
};
```

- [ ] **Step 5: Add manual payment confirmation handler**

Add:

```typescript
const handlePaymentConfirmed = () => {
  updateJob(job.jobId, {
    status: "PAID",
    paidAt: new Date().toISOString(),
  });
  setIsPaymentDetected(true);
  setTimeout(() => navigate(`/status/${job.jobId}`), 1200);
};
```

- [ ] **Step 6: Show job summary above QR**

Before the countdown card, add:

```tsx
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
```

- [ ] **Step 7: Add manual confirmation button**

Replace auto-detect notice content with:

```tsx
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
```

- [ ] **Step 8: Run build**

Run: `PowerShell -Command "Set-Location prototype; npm run build"`

Expected: no TypeScript errors from `PaymentPage.tsx`.

---

### Task 5: Make StatusPage read job, show email, timeline, download

**Files:**
- Modify: `prototype/src/app/pages/StatusPage.tsx`

- [ ] **Step 1: Add mock flow imports and use shared status type**

Replace local `JobStatus` type with imports:

```typescript
import {
  type JobStatus,
  formatFileSize,
  getJob,
  getProcessingSteps,
  getTaskLabel,
  updateJob,
} from "../lib/mockFlow";
```

- [ ] **Step 2: Load job and initialize status from persisted job**

Inside `StatusPage`, add:

```typescript
const initialJob = getJob(jobId);
const [job, setJob] = useState(initialJob);
const [status, setStatus] = useState<JobStatus>(initialJob?.status === "PAID" ? "PROCESSING" : initialJob?.status ?? "PROCESSING");
```

Remove old hard-coded `jobDetails` object.

- [ ] **Step 3: Update processing simulation to persist completion**

Replace the current `useEffect` with:

```typescript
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
```

- [ ] **Step 4: Add missing job UI state**

Before main return content, add:

```tsx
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
```

- [ ] **Step 5: Replace job detail grid with real job data**

Use this grid content:

```tsx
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
```

- [ ] **Step 6: Make download filename task-aware**

Replace hard-coded download button text with:

```tsx
Tải xuống ({job.taskType === "translate" ? "ban-dich" : "bao-cao"}_{job.jobId}.docx)
```

- [ ] **Step 7: Show processing steps from task**

Replace fixed processing steps with:

```tsx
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
```

- [ ] **Step 8: Update email notification copy**

Replace email notification detail with:

```tsx
Chúng tôi đã gửi hóa đơn và link download đến {job.email}
```

- [ ] **Step 9: Run build**

Run: `PowerShell -Command "Set-Location prototype; npm run build"`

Expected: no TypeScript errors from `StatusPage.tsx`.

---

### Task 6: Manual browser verification

**Files:**
- Verify existing prototype pages in browser.

- [ ] **Step 1: Start dev server**

Run: `PowerShell -Command "Set-Location prototype; npm run dev -- --host 127.0.0.1"`

Expected: Vite prints a local URL, usually `http://127.0.0.1:5173/`.

- [ ] **Step 2: Verify translate single-file flow**

In browser:
1. Open `/upload`.
2. Upload one `.txt` file under 50MB.
3. Select `Dịch tài liệu`.
4. Select `Academic`.
5. Click `Xem giá + Sample miễn phí`.
6. Confirm preview page shows uploaded file name, task, price, sample.
7. Enter `test@example.com` and `0912345678`.
8. Click payment button.
9. Confirm payment page shows email and amount.
10. Click `Tôi đã thanh toán`.
11. Confirm status page shows email, file name, task timeline, then download state.

Expected: no console errors; flow reaches completed status.

- [ ] **Step 3: Verify multi-file summary flow**

In browser:
1. Open `/upload`.
2. Upload two `.txt` files under 50MB.
3. Select `Tổng hợp nhiều file`.
4. Select `General`.
5. Choose `Thematic`.
6. Enter a research question.
7. Click `Xem giá + Sample miễn phí`.
8. Confirm sample says tổng hợp multiple files and displays research question.
9. Complete payment/status flow.

Expected: status timeline uses multi-doc wording.

- [ ] **Step 4: Verify validation states**

In browser:
1. On preview page, enter `bad-email` and valid phone.
2. Click payment.
3. Confirm `Email không hợp lệ` appears.
4. Enter valid email and `123` phone.
5. Confirm phone validation appears.

Expected: invalid contact info cannot proceed to payment.

---

## Self-Review

**Spec coverage:** Plan covers upload draft persistence, preview draft display, required email for invoice/output, payment mock confirmation, status email/task/timeline/download, and no real OpenAI/PayOS calls.

**Placeholder scan:** No TBD/TODO placeholders remain. Mock values are explicit prototype-only values.

**Type consistency:** `TaskType`, `Domain`, `SynthesisStructure`, `JobStatus`, `DraftRecord`, and `JobRecord` are defined once in `mockFlow.ts` and reused by pages.
