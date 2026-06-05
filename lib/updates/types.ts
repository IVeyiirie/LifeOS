export type UpdateTag = "feature" | "improvement" | "fix";

export interface UpdateItem {
  tag: UpdateTag;
  text: string;
}

export interface AppUpdate {
  id: string;
  date: string;
  version?: string;
  title: string;
  summary: string;
  items: UpdateItem[];
}
