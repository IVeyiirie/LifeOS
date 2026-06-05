"use client";

import { motion } from "framer-motion";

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
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none snap-x snap-mandatory">
      {templates.map((tpl, i) => {
        const selected = selectedId === tpl.id;
        return (
          <motion.button
            key={tpl.id}
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelect(tpl.id)}
            className={`snap-start shrink-0 flex flex-col items-start gap-1.5 p-3.5 rounded-2xl border text-left transition-all min-w-[132px] max-w-[160px] ${
              selected
                ? "border-primary/50 bg-primary/10 ring-2 ring-primary/25 shadow-lg shadow-primary/10"
                : "border-border/40 bg-card/30 hover:border-primary/30 hover:bg-card/50"
            }`}
          >
            <span className="text-2xl leading-none">{tpl.icon}</span>
            <span className="text-xs font-semibold leading-tight">{tpl.name}</span>
            <span className="text-[10px] text-muted-foreground leading-snug line-clamp-2">
              {tpl.description}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
