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
    return `# Xem thử miễn phí 2 trang đầu\n\nĐây là phần xem thử 2 trang đầu cho file **${draft.files[0]?.name ?? "tài liệu"}**.\n\nNội dung mẫu giữ nguyên heading, đoạn văn, danh sách và thuật ngữ chính. Các thuật ngữ chuyên môn sẽ được trình bày theo dạng tiếng Việt (English) ở lần xuất hiện đầu tiên.\n\n## Ghi chú chất lượng\n\nBản đầy đủ sẽ được xử lý bằng OpenAI Batch API sau khi thanh toán. Link tải file DOCX sẽ gửi về email bạn cung cấp.`;
  }

  if (draft.taskType === "summarize_single") {
    return `# Xem thử miễn phí 2 trang đầu\n\n## Tóm tắt nhanh\n\nTài liệu **${draft.files[0]?.name ?? "đã upload"}** sẽ được tóm tắt thành báo cáo tiếng Việt có cấu trúc.\n\n## Nội dung chính\n\n- Vấn đề chính của tài liệu\n- Phương pháp hoặc luận điểm nổi bật\n- Kết quả, số liệu và trích dẫn quan trọng\n\nBản đầy đủ sẽ được gửi qua email sau khi thanh toán.`;
  }

  return `# Xem thử miễn phí 2 trang đầu\n\nHệ thống sẽ tổng hợp **${draft.files.length} files** thành một báo cáo tiếng Việt.\n\n## Cấu trúc dự kiến\n\n- Tổng quan chủ đề\n- Các theme chính nổi lên\n- Điểm đồng thuận và bất đồng giữa tài liệu\n- Gaps và hướng nghiên cứu tiếp theo\n\nResearch question: ${draft.researchQuestion || "Không có, hệ thống tự phát hiện chủ đề chính."}`;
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
