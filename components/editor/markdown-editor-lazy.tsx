"use client";

import dynamic from "next/dynamic";
import { EditorSkeleton } from "@/components/layout/page-skeletons";

const MarkdownEditor = dynamic(() => import("./markdown-editor"), {
  loading: () => <EditorSkeleton />,
  ssr: false,
});

export default MarkdownEditor;
