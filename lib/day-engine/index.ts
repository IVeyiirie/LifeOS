import { listRoutines } from "@/lib/routines/fs";
import { getDailyReview } from "@/lib/review";
import { getEnabledRules } from "@/lib/automation/store";
import { getUnreadCount, createNotificationIfNew } from "@/lib/notifications/store";
import { getPendingInboxCount } from "@/lib/inbox/fs";
import { markRoutineComplete, readDayProgress, writeDayProgress } from "./fs";
import type { DayOverview } from "./schemas";

export { markRoutineComplete };

function getPhase(hour: number): DayOverview["phase"] {
  if (hour < 12) return "morning";
  if (hour >= 17) return "evening";
  return "day";
}

export async function getDayOverview(): Promise<DayOverview> {
  const now = new Date();
  const date = now.toISOString().split("T")[0]!;
  const phase = getPhase(now.getHours());
  const progress = readDayProgress(date);

  const [routines, review, rules] = await Promise.all([
    listRoutines(),
    getDailyReview(),
    Promise.resolve(getEnabledRules()),
  ]);

  const enabledRoutines = routines.filter((r) => r.enabled);
  const morningRoutine = enabledRoutines.find((r) => r.schedule === "morning");
  const eveningRoutine = enabledRoutines.find((r) => r.schedule === "evening");

  const morningDone =
    !morningRoutine || progress.completedRoutineIds.includes(morningRoutine.id);
  const eveningDone =
    !eveningRoutine || progress.completedRoutineIds.includes(eveningRoutine.id);

  let routineStatus: DayOverview["modules"]["routines"]["status"] = "idle";
  let routineDetail = "No routines configured";

  if (phase === "morning" && morningRoutine && !morningDone) {
    routineStatus = "suggested";
    routineDetail = `${morningRoutine.name} ready`;
  } else if (phase === "evening" && eveningRoutine && !eveningDone) {
    routineStatus = "suggested";
    routineDetail = `${eveningRoutine.name} ready`;
  } else if (morningRoutine && eveningRoutine && morningDone && eveningDone) {
    routineStatus = "done";
    routineDetail = "Morning & evening complete";
  } else if (morningDone || eveningDone) {
    routineStatus = "pending";
    routineDetail = morningDone ? "Evening routine pending" : "Morning routine pending";
  } else if (enabledRoutines.length > 0) {
    routineStatus = "pending";
    routineDetail = `${enabledRoutines.length} routine${enabledRoutines.length !== 1 ? "s" : ""} available`;
  }

  const reviewPending =
    review.dueCards.length > 0 || review.remainingHabits.length > 0;
  const reviewStatus: DayOverview["modules"]["review"]["status"] = reviewPending
    ? "suggested"
    : "done";
  const reviewParts: string[] = [];
  if (review.dueCards.length > 0) reviewParts.push(`${review.dueCards.length} cards`);
  if (review.remainingHabits.length > 0) {
    reviewParts.push(`${review.remainingHabits.length} habits`);
  }
  const reviewDetail = reviewPending
    ? reviewParts.join(", ")
    : "All caught up";

  const automationRunsToday = rules.filter(
    (r) => r.lastRunAt && r.lastRunAt.startsWith(date),
  ).length;
  const automationStatus: DayOverview["modules"]["automation"]["status"] =
    rules.length === 0 ? "idle" : automationRunsToday > 0 ? "done" : "pending";
  const automationDetail =
    rules.length === 0
      ? "No rules enabled"
      : `${rules.length} active · ${automationRunsToday} ran today`;

  const unread = getUnreadCount();
  const notificationStatus: DayOverview["modules"]["notifications"]["status"] =
    unread > 0 ? "pending" : "done";
  const notificationDetail = unread > 0 ? `${unread} unread` : "Inbox clear";

  const inboxPending = getPendingInboxCount();

  const suggestions: DayOverview["suggestions"] = [];
  if (routineStatus === "suggested") {
    suggestions.push({
      title: "Start your routine",
      body: routineDetail,
      href: "/dashboard/routines",
    });
  }
  if (reviewStatus === "suggested") {
    suggestions.push({
      title: "Daily review waiting",
      body: reviewDetail,
      href: "/dashboard/review",
    });
  }
  if (inboxPending > 0) {
    suggestions.push({
      title: "Process captures",
      body: `${inboxPending} item${inboxPending !== 1 ? "s" : ""} in inbox`,
      href: "/dashboard/inbox",
    });
  }

  return {
    date,
    phase,
    inboxPending,
    suggestions,
    modules: {
      routines: {
        label: "Routines",
        href: "/dashboard/routines",
        status: routineStatus,
        detail: routineDetail,
      },
      review: {
        label: "Daily Review",
        href: "/dashboard/review",
        status: reviewStatus,
        detail: reviewDetail,
      },
      automation: {
        label: "Automation",
        href: "/dashboard/automation",
        status: automationStatus,
        detail: automationDetail,
      },
      notifications: {
        label: "Notifications",
        href: "/dashboard/notifications",
        status: notificationStatus,
        detail: notificationDetail,
      },
    },
  };
}

/** Proactive check — creates notifications that deep-link to the four UIs (does not merge them). */
export async function runDayEngineCheck(): Promise<{ created: number }> {
  const overview = await getDayOverview();
  let created = 0;

  const maybeCreate = (title: string, body: string, href: string) => {
    const n = createNotificationIfNew({ title, body, href, source: "day-engine" });
    if (n) created++;
  };

  if (overview.modules.routines.status === "suggested") {
    maybeCreate(
      overview.modules.routines.label,
      overview.modules.routines.detail,
      overview.modules.routines.href,
    );
  }

  if (overview.modules.review.status === "suggested") {
    maybeCreate(
      "Daily review",
      overview.modules.review.detail,
      overview.modules.review.href,
    );
  }

  if (overview.inboxPending >= 3) {
    maybeCreate(
      "Inbox backlog",
      `${overview.inboxPending} captures waiting to be triaged`,
      "/dashboard/inbox",
    );
  }

  const progress = readDayProgress(overview.date);
  progress.lastCheckAt = new Date().toISOString();
  writeDayProgress(progress);

  return { created };
}
