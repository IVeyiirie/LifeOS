/** Lightweight note summary returned in list endpoints */
export interface NoteSummary {
  slug: string;
  title: string;
  createdAt?: string;
  updatedAt: string;
}

/** Input shape for creating a new note */
export interface CreateNoteInput {
  title: string;
  content: string;
  templateId?: string;
}

/** Input shape for updating an existing note */
export interface UpdateNoteInput {
  title?: string;
  content?: string;
}

/** Full note with markdown content */
export interface Note extends NoteSummary {
  content: string;
}
