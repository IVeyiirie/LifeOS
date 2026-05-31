"use client";

interface TemplateSummary {
  id: string;
  name: string;
  description: string;
  icon: string;
  tags?: string[];
}

interface TemplatePickerProps {
  templates: TemplateSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function TemplatePicker({
  templates,
  selectedId,
  onSelect,
}: TemplatePickerProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {templates.map((tpl) => (
        <button
          key={tpl.id}
          onClick={() => onSelect(tpl.id)}
          className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-center transition-all ${
            selectedId === tpl.id
              ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
              : "border-border/50 hover:border-border hover:bg-muted/30"
          }`}
        >
          <span className="text-xl">{tpl.icon}</span>
          <span className="text-xs font-medium leading-tight">{tpl.name}</span>
          <span className="text-[10px] text-muted-foreground leading-tight line-clamp-2">
            {tpl.description}
          </span>
        </button>
      ))}
    </div>
  );
}
