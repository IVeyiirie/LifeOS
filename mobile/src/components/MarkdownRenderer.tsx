import React, { useCallback } from "react";
import { Text, Linking, StyleSheet } from "react-native";
import Markdown, { RenderRules } from "react-native-markdown-display";
import { theme } from "../theme";

interface MarkdownRendererProps {
  content: string;
  onWikilinkTap?: (slug: string) => void;
}

const WIKILINK_RE = /\[\[([^\]]+)\]\]/g;

function renderTextWithWikilinks(
  content: string,
  onWikilinkTap?: (slug: string) => void,
  baseKey?: string,
): React.ReactNode {
  const parts: string[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  // Reset regex state
  WIKILINK_RE.lastIndex = 0;

  while ((match = WIKILINK_RE.exec(content)) !== null) {
    // Push text before the wikilink
    if (match.index > lastIndex) {
      parts.push(content.slice(lastIndex, match.index));
    }
    // Push the full wikilink token so we can identify it in the rendering
    parts.push(match[0]);
    lastIndex = match.index + match[0].length;
  }

  // Push remaining text
  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }

  if (parts.length === 0) return null;
  if (parts.length === 1 && !parts[0]?.startsWith("[[")) {
    // No wikilinks — return plain text
    return (
      <Text key={baseKey} style={styles.bodyText}>
        {content}
      </Text>
    );
  }

  return (
    <Text key={baseKey}>
      {parts.map((part, i) => {
        if (part.startsWith("[[") && part.endsWith("]]")) {
          const slug = part.slice(2, -2);
          return (
            <Text
              key={`${baseKey}-wl-${i}`}
              style={styles.wikilink}
              onPress={() => onWikilinkTap?.(slug)}
            >
              {slug}
            </Text>
          );
        }
        return (
          <Text key={`${baseKey}-t-${i}`} style={styles.bodyText}>
            {part}
          </Text>
        );
      })}
    </Text>
  );
}

const markdownStyles: Record<string, any> = {
  body: { color: theme.colors.text, fontSize: theme.fontSize.md, lineHeight: 24 },
  heading1: {
    color: theme.colors.text,
    fontSize: theme.fontSize.xxl,
    fontWeight: "700" as const,
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.lg,
  },
  heading2: {
    color: theme.colors.text,
    fontSize: theme.fontSize.xl,
    fontWeight: "600" as const,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.lg,
  },
  heading3: {
    color: theme.colors.text,
    fontSize: theme.fontSize.lg,
    fontWeight: "600" as const,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  heading4: {
    color: theme.colors.text,
    fontSize: theme.fontSize.md,
    fontWeight: "600" as const,
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.md,
  },
  link: {
    color: theme.colors.primary,
    textDecorationLine: "underline" as const,
  },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
    paddingLeft: theme.spacing.md,
    marginVertical: theme.spacing.sm,
    opacity: 0.8,
  },
  code_inline: {
    backgroundColor: "rgba(255,255,255,0.08)",
    color: "#e2e8f0",
    fontFamily: "monospace",
    fontSize: theme.fontSize.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  code_block: {
    backgroundColor: "rgba(255,255,255,0.05)",
    color: "#e2e8f0",
    fontFamily: "monospace",
    fontSize: theme.fontSize.sm,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    marginVertical: theme.spacing.sm,
  },
  fence: {
    backgroundColor: "rgba(255,255,255,0.05)",
    color: "#e2e8f0",
    fontFamily: "monospace",
    fontSize: theme.fontSize.sm,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    marginVertical: theme.spacing.sm,
  },
  hr: {
    backgroundColor: theme.colors.border,
    height: 1,
    marginVertical: theme.spacing.lg,
  },
  bullet_list: { marginVertical: theme.spacing.xs },
  ordered_list: { marginVertical: theme.spacing.xs },
  list_item: { marginVertical: 2 },
  paragraph: { marginVertical: theme.spacing.sm },
};

export default function MarkdownRenderer({
  content,
  onWikilinkTap,
}: MarkdownRendererProps) {
  const handleLinkPress = useCallback((url: string) => {
    if (url.startsWith("wikilink:")) {
      const slug = url.slice(9);
      onWikilinkTap?.(slug);
      return true;
    }
    Linking.openURL(url).catch(() => {});
    return true;
  }, [onWikilinkTap]);

  // Pre-process content outside code blocks to convert [[slug]] to markdown links.
  // This lets the parser create proper link tokens for wikilinks.
  // Code blocks are preserved so [[...]] inside them stays literal.
  const processed = content.replace(
    /```[\s\S]*?```|`[^`]+`|\[\[([^\]]+)\]\]/g,
    (match, slug) => {
      // If the match is a code block or inline code, return it unchanged
      if (match.startsWith("```") || match.startsWith("`")) {
        return match;
      }
      // Convert [[slug]] to a markdown link
      return `[${slug}](wikilink:${slug})`;
    },
  );

  // Build custom render rules to support [[wikilinks]] in text nodes
  // This is a fallback for edge cases the pre-processing might miss
  const rules: RenderRules = {
    text: (node, children, parentNodes, styles) => {
      const textContent = node.content as string;
      if (!textContent || !textContent.includes("[[")) {
        return (
          <Text key={node.key} style={styles.body}>
            {textContent}
          </Text>
        );
      }
      return renderTextWithWikilinks(textContent, onWikilinkTap, node.key);
    },
  };

  return (
    <Markdown
      style={markdownStyles}
      rules={rules}
      onLinkPress={handleLinkPress}
      mergeStyle={true}
    >
      {processed}
    </Markdown>
  );
}

const styles = StyleSheet.create({
  bodyText: {
    color: theme.colors.text,
    fontSize: theme.fontSize.md,
    lineHeight: 24,
  },
  wikilink: {
    color: theme.colors.primary,
    textDecorationLine: "underline",
    fontSize: theme.fontSize.md,
    lineHeight: 24,
  },
});
