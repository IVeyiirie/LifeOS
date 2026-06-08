import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createFoodSchema,
  createMealEntrySchema,
  createExerciseSchema,
  createWorkoutLogSchema,
  createWeightLogSchema,
  createMealPresetSchema,
  fitnessSettingsSchema,
  calorieCalculatorInputSchema,
  foodItemSchema,
} from "@/lib/fitness/schemas";
import {
  createFood,
  createMealEntry,
  createMealEntriesBatch,
  createWorkoutLog,
  createWeightLog,
  createExercise,
  deleteFood,
  deleteExercise,
  deleteMealEntry,
  deleteWorkoutLog,
  deleteWeightLog,
  updateFood,
  writeFitnessSettings,
  listMealPresets,
  createMealPreset,
  deleteMealPreset,
  ensureDefaultPresets,
  presetToMealEntries,
  importCatalogFoods,
  calculateCalories,
} from "@/lib/fitness";
import { getFitnessOverview } from "@/lib/fitness/overview";

export async function GET(request: NextRequest) {
  try {
    const date =
      request.nextUrl.searchParams.get("date") ??
      new Date().toISOString().split("T")[0]!;

    return NextResponse.json(await getFitnessOverview(date));
  } catch (error) {
    console.error("Fitness overview error:", error);
    return NextResponse.json({ error: "Failed to load fitness data" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = fitnessSettingsSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const settings = await writeFitnessSettings(parsed.data);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Fitness settings error:", error);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const type = body.type as string;

    switch (type) {
      case "import_catalog": {
        const result = await importCatalogFoods();
        await ensureDefaultPresets();
        return NextResponse.json(result);
      }
      case "food": {
        const parsed = createFoodSchema.safeParse(body.data);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Invalid food", details: parsed.error.flatten() },
            { status: 400 },
          );
        }
        const food = await createFood(parsed.data);
        return NextResponse.json({ food }, { status: 201 });
      }
      case "food_favorite": {
        const { id, favorite } = body.data as { id?: string; favorite?: boolean };
        if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
        const food = await updateFood(id, { favorite: favorite ?? true });
        if (!food) return NextResponse.json({ error: "Not found" }, { status: 404 });
        return NextResponse.json({ food });
      }
      case "food_update": {
        const { id, ...patch } = body.data as { id?: string } & Record<string, unknown>;
        if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
        const parsed = foodItemSchema.partial().omit({ id: true, created: true }).safeParse(patch);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Invalid food update", details: parsed.error.flatten() },
            { status: 400 },
          );
        }
        const food = await updateFood(id, parsed.data);
        if (!food) return NextResponse.json({ error: "Not found" }, { status: 404 });
        return NextResponse.json({ food });
      }
      case "calculate_calories": {
        const parsed = calorieCalculatorInputSchema.safeParse(body.data);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Invalid calculator input", details: parsed.error.flatten() },
            { status: 400 },
          );
        }
        const result = calculateCalories(parsed.data);
        const saveToSettings = body.data?.saveToSettings === true;
        if (saveToSettings) {
          const settings = await writeFitnessSettings({
            ...parsed.data,
            calorieTarget: result.calorieTarget,
            proteinTargetG: result.proteinTargetG,
            calculatorResult: result,
          });
          return NextResponse.json({ result, settings });
        }
        return NextResponse.json({ result });
      }
      case "meal": {
        const parsed = createMealEntrySchema.safeParse(body.data);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Invalid meal entry", details: parsed.error.flatten() },
            { status: 400 },
          );
        }
        const entry = await createMealEntry(parsed.data);
        return NextResponse.json({ entry }, { status: 201 });
      }
      case "meals_batch": {
        const items = z.array(createMealEntrySchema).safeParse(body.data);
        if (!items.success) {
          return NextResponse.json(
            { error: "Invalid batch", details: items.error.flatten() },
            { status: 400 },
          );
        }
        const entries = await createMealEntriesBatch(items.data);
        return NextResponse.json({ entries }, { status: 201 });
      }
      case "log_preset": {
        const { presetId, date } = body.data as { presetId?: string; date?: string };
        if (!presetId) return NextResponse.json({ error: "presetId required" }, { status: 400 });
        const presets = await listMealPresets();
        const preset = presets.find((p) => p.id === presetId);
        if (!preset) return NextResponse.json({ error: "Preset not found" }, { status: 404 });
        const d = date ?? new Date().toISOString().split("T")[0]!;
        const entries = await createMealEntriesBatch(presetToMealEntries(preset, d));
        return NextResponse.json({ entries, preset: preset.name }, { status: 201 });
      }
      case "preset": {
        const parsed = createMealPresetSchema.safeParse(body.data);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Invalid preset", details: parsed.error.flatten() },
            { status: 400 },
          );
        }
        const preset = await createMealPreset(parsed.data);
        return NextResponse.json({ preset }, { status: 201 });
      }
      case "exercise": {
        const parsed = createExerciseSchema.safeParse(body.data);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Invalid exercise", details: parsed.error.flatten() },
            { status: 400 },
          );
        }
        const exercise = await createExercise(parsed.data);
        return NextResponse.json({ exercise }, { status: 201 });
      }
      case "workout": {
        const parsed = createWorkoutLogSchema.safeParse(body.data);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Invalid workout", details: parsed.error.flatten() },
            { status: 400 },
          );
        }
        const log = await createWorkoutLog(parsed.data);
        return NextResponse.json({ log }, { status: 201 });
      }
      case "weight": {
        const parsed = createWeightLogSchema.safeParse(body.data);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Invalid weight log", details: parsed.error.flatten() },
            { status: 400 },
          );
        }
        const log = await createWeightLog(parsed.data);
        return NextResponse.json({ log }, { status: 201 });
      }
      default:
        return NextResponse.json({ error: "Unknown type" }, { status: 400 });
    }
  } catch (error) {
    console.error("Fitness create error:", error);
    return NextResponse.json({ error: "Failed to create entry" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, id } = body as { type?: string; id?: string };
    if (!type || !id) {
      return NextResponse.json({ error: "type and id required" }, { status: 400 });
    }

    const ok =
      type === "food"
        ? await deleteFood(id)
        : type === "meal"
          ? await deleteMealEntry(id)
          : type === "exercise"
            ? await deleteExercise(id)
            : type === "workout"
              ? await deleteWorkoutLog(id)
              : type === "weight"
                ? await deleteWeightLog(id)
                : type === "preset"
                  ? await deleteMealPreset(id)
                  : false;

    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Fitness delete error:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
