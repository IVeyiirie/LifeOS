"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import CreateCardForm from "@/components/flashcards/create-card-form";

export default function NewCardPage() {
  const router = useRouter();
  return (
    <div className="space-y-6 animate-fade-in max-w-lg mx-auto">
      <Link
        href="/dashboard/flashcards"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to flashcards
      </Link>
      <CreateCardForm
        inline
        onClose={() => router.push("/dashboard/flashcards")}
      />
    </div>
  );
}
