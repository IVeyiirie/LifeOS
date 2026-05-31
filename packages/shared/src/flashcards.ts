/** A flashcard with SM-2 scheduling metadata */
export interface Flashcard {
  id: string;
  deck: string;
  front: string;
  back: string;
  due: string;
  interval: number;
  ease: number;
  reps: number;
}

/** Result of reviewing a single card (SM-2 quality 0-5) */
export interface ReviewResult {
  cardId: string;
  quality: number;
}
