import { useState } from "react";
import { useNavigate } from "react-router";
import { Upload, X, FileText, AlertCircle } from "lucide-react";
import {
  type Domain,
  type DraftFile,
  type SynthesisStructure,
  type TaskType,
  formatFileSize,
  saveDraft,
} from "../lib/mockFlow";

interface UploadedFile {
  id: string;
  file: File;
  name: string;
  size: number;
}

type DraftTaskType = TaskType | "";
type DraftDomain = Domain | "";
type DraftSynthesisStructure = SynthesisStructure | "";

export function UploadPage() {
  const navigate = useNavigate();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [taskType, setTaskType] = useState<DraftTaskType>("");
  const [domain, setDomain] = useState<DraftDomain>("");
  const [customDomain, setCustomDomain] = useState("");
  const [synthesisStructure, setSynthesisStructure] = useState<DraftSynthesisStructure>("thematic");
  const [researchQuestion, setResearchQuestion] = useState("");
  const [error, setError] = useState("");

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    handleFiles(droppedFiles);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      handleFiles(selectedFiles);
    }
  };

  const handleFiles = (newFiles: File[]) => {
    setError("");
    const validExtensions = [".pdf", ".docx", ".epub", ".txt"];
    const maxSize = 50 * 1024 * 1024; // 50MB

    const processedFiles: UploadedFile[] = [];
    const errors: string[] = [];

    newFiles.forEach(file => {
      const ext = "." + file.name.split(".").pop()?.toLowerCase();
      if (!validExtensions.includes(ext)) {
        errors.push(`${file.name}: định dạng không hỗ trợ`);
        return;
      }
      if (file.size > maxSize) {
        errors.push(`${file.name}: vượt quá 50MB`);
        return;
      }
      processedFiles.push({
        id: Math.random().toString(36),
        file,
        name: file.name,
        size: file.size,
      });
    });

    if (errors.length > 0) {
      setError(errors.join(", "));
    }

    setFiles(prev => [...prev, ...processedFiles]);
  };

  const removeFile = (id: string) => {
    setFiles(files.filter(f => f.id !== id));
  };

  const handleSubmit = () => {
    if (files.length === 0) {
      setError("Vui lòng upload ít nhất 1 file");
      return;
    }
    if (!taskType) {
      setError("Vui lòng chọn loại công việc");
      return;
    }
    if (!domain) {
      setError("Vui lòng chọn lĩnh vực");
      return;
    }
    if (domain === "custom" && !customDomain.trim()) {
      setError("Vui lòng mô tả lĩnh vực tùy chỉnh");
      return;
    }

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
      synthesisStructure: synthesisStructure || "thematic",
      researchQuestion,
    });

    navigate(`/preview/${draft.id}`);
  };

  // Auto-suggest task based on file count
  const suggestedTask = files.length === 0 ? "" : files.length === 1 ? "translate" : "summarize_multi";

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
            ← Quay lại trang chủ
          </a>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Upload tài liệu</h1>
          <p className="text-muted-foreground">
            Kéo thả file hoặc click để chọn. Hỗ trợ PDF, DOCX, EPUB, TXT (tối đa 50MB/file)
          </p>
        </div>

        {/* Upload Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-12 text-center transition ${
            isDragging
              ? "border-primary bg-accent"
              : "border-border bg-card hover:border-primary/50"
          }`}
        >
          <input
            type="file"
            id="file-input"
            multiple
            accept=".pdf,.docx,.epub,.txt"
            onChange={handleFileInput}
            className="hidden"
          />
          <label htmlFor="file-input" className="cursor-pointer">
            <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              Kéo thả file vào đây hoặc click để chọn
            </p>
            <p className="text-sm text-muted-foreground">
              PDF, DOCX, EPUB, TXT • Tối đa 50MB/file • Tối đa 50 files
            </p>
          </label>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 bg-destructive/10 text-destructive px-4 py-3 rounded-lg">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* File List */}
        {files.length > 0 && (
          <div className="mt-6 bg-card border border-border rounded-xl p-6">
            <h3 className="font-semibold mb-4">Files đã upload ({files.length})</h3>
            <div className="space-y-2">
              {files.map(file => (
                <div
                  key={file.id}
                  className="flex items-center justify-between bg-muted p-3 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-primary" />
                    <div>
                      <div className="text-sm font-medium">{file.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatFileSize(file.size)}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFile(file.id)}
                    className="text-muted-foreground hover:text-destructive transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Task Configuration */}
        {files.length > 0 && (
          <div className="mt-6 bg-card border border-border rounded-xl p-6">
            <h3 className="font-semibold mb-6">Cấu hình công việc</h3>

            {/* Task Type */}
            <div className="mb-6">
              <label className="block mb-3">
                Loại công việc <span className="text-destructive">*</span>
              </label>
              {suggestedTask && (
                <div className="text-xs text-muted-foreground mb-2">
                  💡 Gợi ý: {suggestedTask === "translate" ? "Dịch tài liệu" : "Tóm tắt tổng hợp"}
                </div>
              )}
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-4 border border-border rounded-lg cursor-pointer hover:bg-muted transition">
                  <input
                    type="radio"
                    name="taskType"
                    value="translate"
                    checked={taskType === "translate"}
                    onChange={e => setTaskType(e.target.value as DraftTaskType)}
                    className="w-4 h-4"
                  />
                  <div>
                    <div className="font-medium">Dịch tài liệu</div>
                    <div className="text-sm text-muted-foreground">
                      Dịch EN → VN, giữ nguyên cấu trúc
                    </div>
                  </div>
                </label>
                <label className="flex items-center gap-3 p-4 border border-border rounded-lg cursor-pointer hover:bg-muted transition">
                  <input
                    type="radio"
                    name="taskType"
                    value="summarize_single"
                    checked={taskType === "summarize_single"}
                    onChange={e => setTaskType(e.target.value as DraftTaskType)}
                    className="w-4 h-4"
                    disabled={files.length > 1}
                  />
                  <div>
                    <div className="font-medium">Tóm tắt 1 file</div>
                    <div className="text-sm text-muted-foreground">
                      Tóm tắt thành báo cáo có cấu trúc
                    </div>
                  </div>
                </label>
                <label className="flex items-center gap-3 p-4 border border-border rounded-lg cursor-pointer hover:bg-muted transition">
                  <input
                    type="radio"
                    name="taskType"
                    value="summarize_multi"
                    checked={taskType === "summarize_multi"}
                    onChange={e => setTaskType(e.target.value as DraftTaskType)}
                    className="w-4 h-4"
                    disabled={files.length < 2}
                  />
                  <div>
                    <div className="font-medium">Tổng hợp nhiều file</div>
                    <div className="text-sm text-muted-foreground">
                      Tổng hợp 2-50 files thành 1 báo cáo
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Domain */}
            <div className="mb-6">
              <label className="block mb-3">
                Lĩnh vực <span className="text-destructive">*</span>
              </label>
              <select
                value={domain}
                onChange={e => setDomain(e.target.value as DraftDomain)}
                className="w-full px-4 py-3 border border-border rounded-lg bg-input-background focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">-- Chọn lĩnh vực --</option>
                <option value="academic">Academic (Học thuật)</option>
                <option value="general">General (Tổng quát)</option>
                <option value="custom">Khác (Tự nhập)</option>
              </select>
            </div>

            {domain === "custom" && (
              <div className="mb-6">
                <label className="block mb-3">Mô tả lĩnh vực (tối đa 200 từ)</label>
                <textarea
                  value={customDomain}
                  onChange={e => setCustomDomain(e.target.value)}
                  placeholder="Ví dụ: Y học lâm sàng, tập trung vào điều trị ung thư..."
                  className="w-full px-4 py-3 border border-border rounded-lg bg-input-background focus:outline-none focus:ring-2 focus:ring-ring h-24 resize-none"
                  maxLength={1000}
                />
                <div className="text-xs text-muted-foreground mt-1">
                  {customDomain.split(/\s+/).filter(Boolean).length} / 200 từ
                </div>
              </div>
            )}

            {/* Synthesis Structure (only for multi-doc) */}
            {taskType === "summarize_multi" && (
              <>
                <div className="mb-6">
                  <label className="block mb-3">Cấu trúc báo cáo</label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-4 border border-border rounded-lg cursor-pointer hover:bg-muted transition">
                      <input
                        type="radio"
                        name="synthesis"
                        value="thematic"
                        checked={synthesisStructure === "thematic"}
                        onChange={e =>
                          setSynthesisStructure(e.target.value as DraftSynthesisStructure)
                        }
                        className="w-4 h-4"
                      />
                      <div>
                        <div className="font-medium">Thematic (Theo chủ đề)</div>
                        <div className="text-sm text-muted-foreground">
                          Tổng hợp theo các theme nổi lên từ các tài liệu
                        </div>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 p-4 border border-border rounded-lg cursor-pointer hover:bg-muted transition">
                      <input
                        type="radio"
                        name="synthesis"
                        value="per_paper"
                        checked={synthesisStructure === "per_paper"}
                        onChange={e =>
                          setSynthesisStructure(e.target.value as DraftSynthesisStructure)
                        }
                        className="w-4 h-4"
                      />
                      <div>
                        <div className="font-medium">Per-paper + Meta-analysis</div>
                        <div className="text-sm text-muted-foreground">
                          Phân tích từng paper riêng + tổng hợp
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block mb-3">
                    Research question (tùy chọn)
                  </label>
                  <textarea
                    value={researchQuestion}
                    onChange={e => setResearchQuestion(e.target.value)}
                    placeholder="Ví dụ: Các yếu tố nào ảnh hưởng đến hiệu quả điều trị?"
                    className="w-full px-4 py-3 border border-border rounded-lg bg-input-background focus:outline-none focus:ring-2 focus:ring-ring h-24 resize-none"
                    maxLength={2500}
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    {researchQuestion.split(/\s+/).filter(Boolean).length} / 500 từ
                  </div>
                </div>
              </>
            )}

            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              className="w-full bg-primary text-primary-foreground px-6 py-3 rounded-lg hover:opacity-90 transition"
            >
              Xem giá + Sample miễn phí
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
