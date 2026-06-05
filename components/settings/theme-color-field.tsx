"use client";

import { useEffect, useState } from "react";
import {
  cssColorToHex,
  hexToRgbString,
  isValidCssColor,
  normalizeColorInput,
} from "@/lib/themes/color-utils";
import { NAMED_COLOR_GROUPS } from "@/lib/themes/named-colors";

interface ThemeColorFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Non-color token (e.g. glass blur). */
  dimension?: boolean;
}

export function ThemeColorField({
  label,
  value,
  onChange,
  dimension = false,
}: ThemeColorFieldProps) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [showPalette, setShowPalette] = useState(false);

  useEffect(() => {
    setDraft(value);
    setError(null);
  }, [value]);

  const swatchValid = !dimension && isValidCssColor(value);
  const pickerHex = dimension ? null : cssColorToHex(value);

  function commit(next: string) {
    const normalized = normalizeColorInput(next);
    if (dimension) {
      onChange(normalized || "16px");
      setDraft(normalized || "16px");
      setError(null);
      return;
    }
    if (!normalized) {
      setError("Enter a color");
      return;
    }
    if (!isValidCssColor(normalized)) {
      setError("Use hex, rgb(), or a CSS color name");
      return;
    }
    onChange(normalized);
    setDraft(normalized);
    setError(null);
  }

  function pickNamed(namedValue: string) {
    onChange(namedValue);
    setDraft(namedValue);
    setError(null);
    setShowPalette(false);
  }

  if (dimension) {
    return (
      <div>
        <label className="text-xs text-muted-foreground">{label}</label>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commit(draft)}
          placeholder="16px"
          className="w-full mt-1 px-2 py-1.5 rounded-lg border border-border/50 bg-background/50 text-xs"
        />
      </div>
    );
  }

  return (
    <div>
      <label className="text-xs text-muted-foreground">{label}</label>
      <div className="mt-1 flex items-center gap-2">
        <div
          className="w-9 h-9 rounded-lg border border-border/40 shrink-0"
          style={{ background: swatchValid ? value : "transparent" }}
          title={value}
        />
        <input
          type="color"
          value={pickerHex ?? "#808080"}
          onChange={(e) => {
            const rgb = hexToRgbString(e.target.value);
            onChange(rgb);
            setDraft(rgb);
            setError(null);
          }}
          className="w-9 h-9 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
          aria-label={`${label} picker`}
        />
        <input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
          onBlur={() => commit(draft)}
          onKeyDown={(e) => e.key === "Enter" && commit(draft)}
          placeholder="navy, crimson, rgb(…), #hex"
          className={`flex-1 min-w-0 px-2 py-1.5 rounded-lg border bg-background/50 text-xs ${
            error ? "border-destructive/60" : "border-border/50"
          }`}
        />
        <button
          type="button"
          onClick={() => setShowPalette((v) => !v)}
          className="text-[10px] px-2 py-1.5 rounded-lg border border-border/50 bg-background/50 text-muted-foreground hover:text-foreground shrink-0"
        >
          {showPalette ? "Hide" : "Palette"}
        </button>
      </div>
      {error && <p className="text-[10px] text-destructive mt-0.5">{error}</p>}
      {showPalette && (
        <div className="mt-2 rounded-lg border border-border/40 bg-background/40 p-2 max-h-44 overflow-y-auto space-y-2">
          {NAMED_COLOR_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="text-[10px] font-medium text-muted-foreground mb-1">{group.title}</p>
              <div className="flex flex-wrap gap-1">
                {group.colors.map((color) => (
                  <button
                    key={`${group.title}-${color.name}`}
                    type="button"
                    title={`${color.name} (${color.value})`}
                    onClick={() => pickNamed(color.value)}
                    className="w-6 h-6 rounded-md border border-border/30 hover:scale-110 transition-transform"
                    style={{ background: color.value }}
                    aria-label={color.name}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
