"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Task } from "@/lib/tasks";
import type { LocalTask } from "@/lib/offline/types";
import {
  createTaskOffline,
  deleteTaskOffline,
  loadTasksWithFallback,
  updateTaskOffline,
} from "@/lib/offline/mutations";
import { SaveIndicator } from "@/components/ui/save-indicator";
import { useDebouncedSave } from "@/hooks/use-debounced-save";

interface TaskListProps {
  initialTasks: Task[];
}

export default function TaskList({ initialTasks }: TaskListProps) {
  const [tasks, setTasks] = useState<LocalTask[]>(initialTasks);
  const [newTitle, setNewTitle] = useState("");

  const reloadTasks = useCallback(async () => {
    const loaded = await loadTasksWithFallback(initialTasks);
    setTasks(loaded);
  }, [initialTasks]);

  useEffect(() => {
    void reloadTasks();
  }, [reloadTasks]);

  useEffect(() => {
    function onRefresh() {
      void reloadTasks();
    }
    window.addEventListener("offline-data-refreshed", onRefresh);
    window.addEventListener("offline-queue-flushed", onRefresh);
    window.addEventListener("offline-data-hydrated", onRefresh);
    return () => {
      window.removeEventListener("offline-data-refreshed", onRefresh);
      window.removeEventListener("offline-queue-flushed", onRefresh);
      window.removeEventListener("offline-data-hydrated", onRefresh);
    };
  }, [reloadTasks]);

  const createTask = useCallback(async (title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return false;
    const task = await createTaskOffline({ title: trimmed });
    setTasks((prev) => [task, ...prev.filter((t) => t.id !== task.id)]);
    setNewTitle("");
    window.dispatchEvent(new Event("offline-data-refreshed"));
    return true;
  }, []);

  const { status: addStatus, schedule: scheduleAdd, flush: flushAdd } = useDebouncedSave(
    () => createTask(newTitle),
    2000,
  );

  useEffect(() => {
    if (newTitle.trim()) scheduleAdd();
  }, [newTitle, scheduleAdd]);

  async function toggleTask(id: string, completed: boolean) {
    const updated = await updateTaskOffline(id, { completed: !completed });
    if (updated) {
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      window.dispatchEvent(new Event("offline-data-refreshed"));
    }
  }

  async function deleteTask(id: string) {
    await deleteTaskOffline(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    window.dispatchEvent(new Event("offline-data-refreshed"));
  }

  async function updateTask(id: string, patch: Partial<Task>) {
    const updated = await updateTaskOffline(id, patch);
    if (!updated) return false;
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    window.dispatchEvent(new Event("offline-data-refreshed"));
    return true;
  }

  const pending = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void flushAdd();
              }
            }}
            placeholder="Add a task — saves automatically after you pause"
            className="flex-1 px-3 py-2 rounded-lg border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <SaveIndicator status={newTitle.trim() ? addStatus : "idle"} />
      </div>

      {pending.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            To do ({pending.length})
          </h2>
          {pending.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onToggle={toggleTask}
              onDelete={deleteTask}
              onUpdate={updateTask}
            />
          ))}
        </div>
      )}

      {done.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Done ({done.length})
          </h2>
          {done.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onToggle={toggleTask}
              onDelete={deleteTask}
              onUpdate={updateTask}
            />
          ))}
        </div>
      )}

      {tasks.length === 0 && !newTitle.trim() && (
        <p className="text-sm text-muted-foreground text-center py-8">
          No tasks yet — start typing above
        </p>
      )}
    </div>
  );
}

function TaskRow({
  task,
  onToggle,
  onDelete,
  onUpdate,
}: {
  task: LocalTask;
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, patch: Partial<Task>) => Promise<boolean>;
}) {
  const [title, setTitle] = useState(task.title);
  const taskRef = useRef(task);
  taskRef.current = task;

  useEffect(() => {
    setTitle(task.title);
  }, [task.title]);

  const { status, schedule } = useDebouncedSave(async () => {
    const trimmed = title.trim();
    if (!trimmed || trimmed === taskRef.current.title) return true;
    return onUpdate(taskRef.current.id, { title: trimmed });
  });

  const priorityColor = {
    low: "text-muted-foreground",
    medium: "text-primary",
    high: "text-destructive",
  }[task.priority];

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-border/40 group">
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id, task.completed)}
        className="rounded shrink-0"
      />
      <div className="flex-1 min-w-0 space-y-1">
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            schedule();
          }}
          className={`w-full text-sm bg-transparent border-none outline-none focus:ring-0 ${
            task.completed ? "line-through text-muted-foreground" : ""
          }`}
          aria-label="Task title"
        />
        {task.dueDate && (
          <p className="text-xs text-muted-foreground">Due {task.dueDate}</p>
        )}
        {task._pendingCreate && (
          <p className="text-[10px] text-amber-500">Pending sync</p>
        )}
      </div>
      <SaveIndicator status={status} className="shrink-0 hidden sm:inline-flex" />
      <span className={`text-xs capitalize shrink-0 ${priorityColor}`}>{task.priority}</span>
      <button
        type="button"
        onClick={() => onDelete(task.id)}
        className="text-xs text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
      >
        Delete
      </button>
    </div>
  );
}
