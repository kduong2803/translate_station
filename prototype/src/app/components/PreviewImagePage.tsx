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
          Trang xem thử {pageNumber}/2 • Chỉ để xem, không phải file đầy đủ
        </div>
      </div>
    </div>
  );
}
