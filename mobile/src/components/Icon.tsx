import React from "react";
import * as LucideIcons from "lucide-react-native";

type IconNames = keyof typeof LucideIcons;

interface IconProps {
  name: IconNames;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/**
 * Lucide icon wrapper that works around type definition limitations.
 * All real lucide-react-native icons accept `color`, `size`, and `strokeWidth`.
 */
export default function Icon({ name, size = 24, color = "#ffffff", strokeWidth = 2 }: IconProps) {
  const LucideIcon = LucideIcons[name] as React.ComponentType<any>;
  if (!LucideIcon) return null;
  return <LucideIcon width={size} height={size} stroke={color} strokeWidth={strokeWidth} />;
}

// Re-export for convenience
export { LucideIcons };
