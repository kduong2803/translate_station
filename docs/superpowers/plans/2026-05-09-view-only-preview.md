# View-Only Preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Change prototype free preview from copyable text into view-only A4 image-like preview pages with watermark and copy friction.

**Architecture:** Keep current mocked prototype flow. Add a focused `PreviewImagePage` component that renders sample text into non-selectable, non-draggable A4 cards that visually represent generated preview images. In production this maps to backend-rendered PNG/JPEG files; in prototype it remains DOM-based but styled/guarded as image preview.

**Tech Stack:** React 18, Vite 6, TypeScript, Tailwind CSS, existing mockFlow data.

---

## File Structure

- Create: `prototype/src/app/components/PreviewImagePage.tsx`
  - Renders one A4-like view-only preview page with watermark, right-click block, drag block, selection block.
- Modify: `prototype/src/app/pages/PreviewPage.tsx`
  - Replaces sample text block with one or two `PreviewImagePage` cards, changes copy to “Bản xem thử miễn phí”.
- Modify: `prototype/src/app/lib/mockFlow.ts`
  - Updates sample copy to refer to 1-2 page preview instead of 500 words.

---

### Task 1: Add view-only preview page component

**Files:**
- Create: `prototype/src/app/components/PreviewImagePage.tsx`

- [ ] **Step 1: Create component file**

```typescript
interface PreviewImagePageProps {
  content: string;
  pageNumber: number;
  watermark: string;
}

export function PreviewImagePage({ content, pageNumber, watermark }: PreviewImagePageProps) {
  const lines = content.split("\n").filter(line => line.trim().length > 0);

  const blockContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
  };

  return (
    <div className="space-y-2">
      <div
        role="img"
        aria-label={`Bản xem thử trang ${pageNumber}`}
        onContextMenu={blockContextMenu}
        onDragStart={event => event.preventDefault()}
        className="relative mx-auto aspect-[1/1.414] w-full max-w-[520px] overflow-hidden rounded-lg border border-border bg-white p-8 shadow-lg select-none"
        style={{ userSelect: "none", WebkitUserSelect: "none" }}
      >
        <div className="pointer-events-none absolute inset-0 flex rotate-[-28deg] items-center justify-center text-4xl font-bold text-primary/10">
          {watermark}
        </div>
        <div className="pointer-events-none relative z-10 space-y-3 text-[13px] leading-6 text-slate-800">
          {lines.map((line, index) => {
            if (line.startsWith("# ")) {
              return (
                <h3 key={index} className="text-lg font-bold text-slate-950">
                  {line.replace(/^# /, "")}
                </h3>
              );
            }

            if (line.startsWith("## ")) {
              return (
                <h4 key={index} className="pt-2 text-base font-semibold text-slate-900">
                  {line.replace(/^## /, "")}
                </h4>
              );
            }

            if (line.startsWith("- ")) {
              return (
                <div key={index} className="pl-4">
                  • {line.replace(/^- /, "")}
                </div>
              );
            }

            return <p key={index}>{line.replace(/\*\*/g, "")}</p>;
          })}
        </div>
        <div className="pointer-events-none absolute bottom-4 left-0 right-0 text-center text-[10px] text-muted-foreground">
          Trang xem thử {pageNumber} • Chỉ để xem, không phải file đầy đủ
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Build**

Run: `PowerShell -Command "npm run build"`

Expected: build passes.

---

### Task 2: Update sample copy in mock data

**Files:**
- Modify: `prototype/src/app/lib/mockFlow.ts`

- [ ] **Step 1: Replace preview wording inside `createSampleText`**

Replace phrases:

```typescript
"# Bản dịch mẫu"
```

with:

```typescript
"# Bản xem thử miễn phí"
```

Replace:

```typescript
"Đây là phần dịch thử 500 từ đầu tiên"
```

with:

```typescript
"Đây là phần xem thử 1-2 trang đầu"
```

Replace:

```typescript
"# Tóm tắt mẫu"
```

with:

```typescript
"# Bản xem thử miễn phí"
```

Replace:

```typescript
"# Tổng hợp mẫu"
```

with:

```typescript
"# Bản xem thử miễn phí"
```

- [ ] **Step 2: Build**

Run: `PowerShell -Command "npm run build"`

Expected: build passes.

---

### Task 3: Render preview as view-only image pages

**Files:**
- Modify: `prototype/src/app/pages/PreviewPage.tsx`

- [ ] **Step 1: Import `PreviewImagePage`**

Add:

```typescript
import { PreviewImagePage } from "../components/PreviewImagePage";
```

- [ ] **Step 2: Add page splitting helper inside `PreviewPage` before return**

```typescript
const previewPages = sample
  ? [sample, "## Trang 2\n\nĐây là trang xem thử bổ sung để mô phỏng 1-2 trang đầu của tài liệu. Bản đầy đủ sẽ được tạo sau khi thanh toán và gửi qua email nhận hóa đơn & kết quả."].slice(0, 2)
  : [];
const watermark = email || "TRẠM DỊCH PREVIEW";
```

- [ ] **Step 3: Change section heading**

Replace:

```tsx
<h2 className="text-xl font-semibold mb-4">Sample 500 từ đầu tiên</h2>
```

with:

```tsx
<h2 className="text-xl font-semibold mb-2">Bản xem thử miễn phí</h2>
<p className="text-sm text-muted-foreground mb-4">
  Hiển thị dạng hình ảnh view-only 1-2 trang đầu. Bản đầy đủ sẽ gửi qua email sau khi thanh toán.
</p>
```

- [ ] **Step 4: Replace text sample renderer**

Replace the current sample display block:

```tsx
<div className="prose prose-sm max-w-none">
  <div className="bg-muted p-4 rounded-lg text-sm whitespace-pre-wrap font-mono leading-relaxed max-h-96 overflow-y-auto">
    {sample}
  </div>
  <p className="text-xs text-muted-foreground mt-4">
    ✓ Đây là 500 từ đầu tiên của bản dịch. Kết quả đầy đủ sẽ được gửi qua email sau khi thanh toán.
  </p>
</div>
```

with:

```tsx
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
```

- [ ] **Step 5: Build**

Run: `PowerShell -Command "npm run build"`

Expected: build passes.

---

### Task 4: Manual verification

**Files:**
- Verify running prototype.

- [ ] **Step 1: Start dev server if not running**

Run: `PowerShell -Command "npm run dev -- --host 127.0.0.1"`

Expected: local URL prints, usually `http://127.0.0.1:5173/`.

- [ ] **Step 2: Verify preview UX**

Browser steps:
1. Open `/upload`.
2. Upload one `.txt` file.
3. Select task/domain.
4. Click `Xem giá + Sample miễn phí`.
5. Confirm preview section says `Bản xem thử miễn phí`.
6. Confirm content appears as A4-like pages with watermark.
7. Try selecting text inside preview: selection should not work.
8. Right click inside preview: browser menu should not open.
9. Drag inside preview: no drag ghost should appear.

Expected: preview feels image-like and view-only.

---

## Self-Review

**Spec coverage:** Plan implements recommended MVP view-only preview approach: image-like page cards, watermark, right-click/drag/select friction, updated copy. It does not claim true backend PNG generation in prototype.

**Placeholder scan:** No placeholders remain.

**Type consistency:** `PreviewImagePage` props are defined in component and used exactly in `PreviewPage`.
