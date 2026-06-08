import { NextRequest, NextResponse } from "next/server";
import { readSettings, writeSettings } from "@/lib/settings/store";

export async function GET() {
  const settings = readSettings();
  // Never expose full API key -- show only masked version
  const masked = {
    ...settings,
    deepseekApiKey: settings.deepseekApiKey
      ? `${settings.deepseekApiKey.slice(0, 8)}...${settings.deepseekApiKey.slice(-4)}`
      : "",
    hasDeepseekKey: !!settings.deepseekApiKey,
  };
  return NextResponse.json(masked);
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      deepseekApiKey,
      learningMode,
      theme,
      activeThemeId,
      displayName,
      digestEnabled,
      briefWebTopics,
      autoSync,
      agentPersona,
      agentCustomInstructions,
      agentContextBudget,
    } = body;

    const update: Record<string, unknown> = {};
    if (typeof deepseekApiKey === "string") update.deepseekApiKey = deepseekApiKey;
    if (typeof learningMode === "boolean") update.learningMode = learningMode;
    if (theme === "dark" || theme === "light" || theme === "system") update.theme = theme;
    if (typeof activeThemeId === "string") update.activeThemeId = activeThemeId;
    if (typeof displayName === "string") update.displayName = displayName;
    if (typeof digestEnabled === "boolean") update.digestEnabled = digestEnabled;
    if (typeof briefWebTopics === "string") update.briefWebTopics = briefWebTopics;
    if (typeof autoSync === "boolean") update.autoSync = autoSync;
    if (
      agentPersona === "default" ||
      agentPersona === "coach" ||
      agentPersona === "concise" ||
      agentPersona === "socratic" ||
      agentPersona === "custom"
    ) {
      update.agentPersona = agentPersona;
    }
    if (typeof agentCustomInstructions === "string") {
      update.agentCustomInstructions = agentCustomInstructions;
    }
    if (
      agentContextBudget === "efficient" ||
      agentContextBudget === "balanced" ||
      agentContextBudget === "thorough"
    ) {
      update.agentContextBudget = agentContextBudget;
    }

    const settings = writeSettings(update as any);
    return NextResponse.json({
      ...settings,
      deepseekApiKey: settings.deepseekApiKey
        ? `${settings.deepseekApiKey.slice(0, 8)}...${settings.deepseekApiKey.slice(-4)}`
        : "",
      hasDeepseekKey: !!settings.deepseekApiKey,
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
