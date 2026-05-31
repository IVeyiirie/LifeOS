"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Loader2, X } from "lucide-react";

interface CreateCardFormProps {
  onClose: () => void;
  inline?: boolean;
}

export default function CreateCardForm({ onClose, inline }: CreateCardFormProps) {
  const router = useRouter();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [deck, setDeck] = useState("default");
  const [tags, setTags] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;

    setCreating(true);
    setError(null);

    try {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          front: front.trim(),
          back: back.trim(),
          deck: deck.trim() || "default",
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });

      if (res.ok) {
        router.refresh();
        onClose();
      } else {
        const data = await res.json();
        setError(data.error ?? "Failed to create card");
      }
    } catch {
      setError("Network error");
    } finally {
      setCreating(false);
    }
  };

  const formContent = (
    <form
      onSubmit={handleSubmit}
      className={`border border-border/50 rounded-2xl p-6 w-full space-y-4 ${
        inline ? "max-w-lg mx-auto bg-card" : "max-w-lg mx-4 bg-card shadow-2xl"
      }`}
    >
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-lg">New Flashcard</h2>
        {!inline && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-muted/60 transition-colors"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Front</label>
        <textarea
          value={front}
          onChange={(e) => setFront(e.target.value)}
          placeholder="Question or prompt..."
          rows={3}
          className="w-full px-3 py-2 rounded-lg border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
          autoFocus
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Back</label>
        <textarea
          value={back}
          onChange={(e) => setBack(e.target.value)}
          placeholder="Answer or explanation..."
          rows={4}
          className="w-full px-3 py-2 rounded-lg border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Deck</label>
          <input
            type="text"
            value={deck}
            onChange={(e) => setDeck(e.target.value)}
            placeholder="default"
            className="w-full px-3 py-2 rounded-lg border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Tags (comma-separated)</label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="german, vocabulary"
            className="w-full px-3 py-2 rounded-lg border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={creating || !front.trim() || !back.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {creating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          Create Card
        </button>
      </div>
    </form>
  );

  if (inline) {
    return <div className="py-8">{formContent}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {formContent}
    </motion.div>
  );
}
