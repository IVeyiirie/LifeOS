/**
 * Side-effect imports that register agent handlers with the runtime.
 * Import this module once at process startup (instrumentation / worker).
 */

import "@/lib/agents/wellness";
import "@/lib/agents/learning";
import "@/lib/agents/consolidation";
