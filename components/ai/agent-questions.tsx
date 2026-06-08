"use client";

import { useState } from "react";
import { Loader2, MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  AgentQuestion,
  ResolvedAgentQuestion,
} from "@/lib/agents/harness/chat-interaction";

interface AgentQuestionsProps {
  questions: AgentQuestion[];
  disabled?: boolean;
  onSubmit: (answers: ResolvedAgentQuestion[]) => void | Promise<void>;
}

export function AgentQuestions({
  questions,
  disabled,
  onSubmit,
}: AgentQuestionsProps) {
  const [pending, setPending] = useState(false);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [customTexts, setCustomTexts] = useState<Record<string, string>>({});
  const [showCustom, setShowCustom] = useState<Record<string, boolean>>({});

  if (questions.length === 0) return null;

  function toggleOption(question: AgentQuestion, optionId: string) {
    setSelections((prev) => {
      const current = prev[question.id] ?? [];
      if (question.allowMultiple) {
        const next = current.includes(optionId)
          ? current.filter((id) => id !== optionId)
          : [...current, optionId];
        return { ...prev, [question.id]: next };
      }
      return { ...prev, [question.id]: [optionId] };
    });
    setShowCustom((prev) => ({ ...prev, [question.id]: false }));
  }

  async function handleSubmit() {
    setPending(true);
    try {
      const answers: ResolvedAgentQuestion[] = questions.map((q) => ({
        questionId: q.id,
        selectedOptionIds: selections[q.id] ?? [],
        customText: showCustom[q.id] ? customTexts[q.id]?.trim() : undefined,
      }));
      await onSubmit(answers);
    } finally {
      setPending(false);
    }
  }

  const canSubmit = questions.every((q) => {
    if (showCustom[q.id] && customTexts[q.id]?.trim()) return true;
    return (selections[q.id]?.length ?? 0) > 0;
  });

  return (
    <div className="space-y-4 mt-3">
      {questions.map((question) => {
        const selected = selections[question.id] ?? [];
        const customOpen = showCustom[question.id];

        return (
          <div
            key={question.id}
            className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2.5"
          >
            <p className="text-sm font-medium leading-snug">{question.prompt}</p>
            <div className="flex flex-wrap gap-1.5">
              {question.options.map((option) => {
                const active = selected.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={disabled || pending}
                    onClick={() => toggleOption(question, option.id)}
                    className={`text-left text-xs px-3 py-2 rounded-lg border transition-colors max-w-full ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border/60 bg-background/80 hover:bg-muted/60"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            {question.allowCustom !== false && (
              <div className="space-y-2">
                {!customOpen ? (
                  <button
                    type="button"
                    disabled={disabled || pending}
                    onClick={() => {
                      setShowCustom((prev) => ({ ...prev, [question.id]: true }));
                      setSelections((prev) => ({ ...prev, [question.id]: [] }));
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    {question.customLabel ?? "Explain it yourself…"}
                  </button>
                ) : (
                  <textarea
                    value={customTexts[question.id] ?? ""}
                    onChange={(e) =>
                      setCustomTexts((prev) => ({
                        ...prev,
                        [question.id]: e.target.value,
                      }))
                    }
                    placeholder={question.customLabel ?? "Explain it yourself…"}
                    disabled={disabled || pending}
                    rows={2}
                    className="w-full text-xs rounded-lg border border-border/50 bg-background px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
      <Button
        size="sm"
        disabled={disabled || pending || !canSubmit}
        onClick={handleSubmit}
        className="h-8"
      >
        {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
        Continue
      </Button>
    </div>
  );
}
