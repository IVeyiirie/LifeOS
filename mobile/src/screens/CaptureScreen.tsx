import { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "../theme";
import { createNote } from "../services/api/notes";
import type { CreateNoteInput } from "@lifeos/shared";

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

interface Template {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

const TEMPLATES: Template[] = [
  { id: "blank", name: "Blank", emoji: "\u{1F4DD}", description: "A blank note to capture anything" },
  { id: "daily-journal", name: "Daily Journal", emoji: "\u{1F4C5}", description: "Today\u2019s Highlights, Reflections, Gratitude" },
  { id: "book-notes", name: "Book Notes", emoji: "\u{1F4DA}", description: "Author, Pages, Key Takeaways" },
  { id: "meeting-notes", name: "Meeting Notes", emoji: "\u{1F91D}", description: "Agenda, Discussion, Decisions" },
  { id: "project-idea", name: "Project Idea", emoji: "\u{1F4A1}", description: "Problem, Solution, Features, Tech Stack" },
  { id: "weekly-review", name: "Weekly Review", emoji: "\u{1F504}", description: "Wins, Challenges, Habits, Priorities" },
];

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const s = {
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: 100,
  },
  sectionLabel: {
    fontSize: theme.fontSize.xs,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.lg,
  } as const,
  chipScroll: {
    flexDirection: "row" as const,
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
  },
  chip: (selected: boolean) =>
    ({
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: selected ? "rgba(59,130,246,0.12)" : theme.colors.muted,
      borderWidth: 1.5,
      borderColor: selected ? theme.colors.primary : theme.colors.border,
    } as const),
  chipEmoji: {
    fontSize: 16,
  } as const,
  chipLabel: (selected: boolean) =>
    ({
      fontSize: theme.fontSize.sm,
      fontWeight: "500",
      color: selected ? theme.colors.primary : theme.colors.textSecondary,
    } as const),
  templateDesc: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    fontStyle: "italic",
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
  } as const,
  titleInput: {
    fontSize: theme.fontSize.xl,
    fontWeight: "600",
    color: theme.colors.text,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.md,
  } as const,
  contentInput: (monospace: boolean) =>
    ({
      fontSize: theme.fontSize.md,
      color: theme.colors.text,
      lineHeight: 24,
      fontFamily: monospace ? Platform.select({ ios: "Menlo", android: "monospace" }) : undefined,
      minHeight: 160,
      maxHeight: 400,
      textAlignVertical: "top",
      paddingVertical: theme.spacing.md,
    } as const),
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    paddingBottom: Platform.OS === "ios" ? 34 : theme.spacing.md,
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  } as const,
  charCount: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
  } as const,
  saveButton: (disabled: boolean) =>
    ({
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm + 2,
      borderRadius: theme.borderRadius.md,
      backgroundColor: disabled ? theme.colors.muted : theme.colors.primary,
      opacity: disabled ? 0.5 : 1,
    } as const),
  saveText: {
    fontSize: theme.fontSize.sm,
    fontWeight: "600",
    color: theme.colors.text,
  } as const,
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(239,68,68,0.12)",
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    marginTop: theme.spacing.sm,
  } as const,
  errorText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.error,
    flex: 1,
    marginRight: theme.spacing.sm,
  } as const,
  retryLink: {
    fontSize: theme.fontSize.sm,
    fontWeight: "600",
    color: theme.colors.error,
  } as const,
  savedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: "rgba(34,197,96,0.12)",
    borderWidth: 1,
    borderColor: theme.colors.success,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    marginBottom: theme.spacing.md,
  } as const,
  savedText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.success,
    fontWeight: "500",
  } as const,
  createAnother: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    fontWeight: "600",
  } as const,
  monoToggle: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.muted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignSelf: "flex-end",
    marginBottom: theme.spacing.xs,
  } as const,
  monoToggleText: (active: boolean) =>
    ({
      fontSize: theme.fontSize.xs,
      fontWeight: "500",
      color: active ? theme.colors.primary : theme.colors.textSecondary,
    } as const),
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

type FormStatus = "idle" | "saving" | "saved" | "error";

export default function CaptureScreen() {
  const [templateId, setTemplateId] = useState<string>("blank");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [monospace, setMonospace] = useState(false);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [savedTitle, setSavedTitle] = useState("");

  const contentRef = useRef<TextInput>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const selectedTemplate = TEMPLATES.find((t) => t.id === templateId);

  const canSave = title.trim().length > 0 && status !== "saving";

  // ---- Submit -----------------------------------------------------------

  const handleSave = useCallback(async () => {
    if (!canSave) return;

    setStatus("saving");
    setErrorMsg("");

    try {
      const input: CreateNoteInput = {
        title: title.trim(),
        content: content.trim(),
        templateId: templateId === "blank" ? undefined : templateId,
      };

      const result = await createNote(input);
      setSavedTitle(result.note.title);
      setStatus("saved");

      // Fade in the saved banner
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();

      // Auto-reset after 2.5s
      setTimeout(() => {
        resetForm();
      }, 2500);
    } catch (err: unknown) {
      setStatus("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save note",
      );
    }
  }, [canSave, title, content, templateId, fadeAnim]);

  const resetForm = useCallback(() => {
    setTitle("");
    setContent("");
    setTemplateId("blank");
    setStatus("idle");
    setErrorMsg("");
    setSavedTitle("");
    fadeAnim.setValue(0);
  }, [fadeAnim]);

  // ---- Render -----------------------------------------------------------

  const renderTemplateDesc = () => {
    if (!selectedTemplate) return null;
    return (
      <Text style={s.templateDesc}>
        {selectedTemplate.description}
      </Text>
    );
  };

  return (
    <SafeAreaView style={s.container} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <ScrollView
          contentContainerStyle={s.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* ---- Saved banner ---- */}
          {status === "saved" && (
            <Animated.View style={[s.savedBanner, { opacity: fadeAnim }]}>
              <Text style={s.savedText}>
                Saved &quot;{savedTitle}&quot;
              </Text>
              <TouchableOpacity onPress={resetForm}>
                <Text style={s.createAnother}>Create another</Text>
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* ---- Template selector ---- */}
          <Text style={s.sectionLabel}>Template</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.chipScroll}
          >
            {TEMPLATES.map((t) => {
              const selected = t.id === templateId;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={s.chip(selected)}
                  activeOpacity={0.7}
                  onPress={() => {
                    setTemplateId(t.id);
                    setContent((prev) => prev); // keep existing content
                  }}
                >
                  <Text style={s.chipEmoji}>{t.emoji}</Text>
                  <Text style={s.chipLabel(selected)}>{t.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          {renderTemplateDesc()}

          {/* ---- Title ---- */}
          <TextInput
            style={s.titleInput}
            placeholder="Note title..."
            placeholderTextColor={theme.colors.textSecondary}
            value={title}
            onChangeText={setTitle}
            editable={status !== "saving"}
            autoFocus={false}
            returnKeyType="next"
            onSubmitEditing={() => contentRef.current?.focus()}
            blurOnSubmit
          />

          {/* ---- Monospace toggle ---- */}
          <TouchableOpacity
            style={s.monoToggle}
            activeOpacity={0.6}
            onPress={() => setMonospace((m) => !m)}
          >
            <Text style={s.monoToggleText(monospace)}>
              {monospace ? "Monospace" : "Code"}
            </Text>
          </TouchableOpacity>

          {/* ---- Content ---- */}
          <TextInput
            ref={contentRef}
            style={s.contentInput(monospace)}
            placeholder={
              selectedTemplate
                ? `${selectedTemplate.name} content...`
                : "Start writing..."
            }
            placeholderTextColor={theme.colors.textSecondary}
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            editable={status !== "saving"}
            scrollEnabled
          />

          {/* ---- Error banner ---- */}
          {status === "error" && (
            <View style={s.errorBanner}>
              <Text style={s.errorText}>{errorMsg}</Text>
              <TouchableOpacity onPress={handleSave}>
                <Text style={s.retryLink}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* ---- Bottom bar ---- */}
        <View style={s.bottomBar}>
          <Text style={s.charCount}>
            {content.length} character{content.length !== 1 ? "s" : ""}
          </Text>

          <TouchableOpacity
            style={s.saveButton(!canSave)}
            activeOpacity={0.8}
            disabled={!canSave}
            onPress={handleSave}
          >
            {status === "saving" ? (
              <ActivityIndicator size="small" color={theme.colors.text} />
            ) : null}
            <Text style={s.saveText}>
              {status === "saving" ? "Saving..." : "Save Note"}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
