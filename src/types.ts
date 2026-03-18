export interface VocabularyItem {
  latin: string;
  german: string;
  grammar?: string;
  example?: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  vocabulary: VocabularyItem[];
}

export type AppState = 'home' | 'vocabulary' | 'flashcards' | 'quiz' | 'ai-assistant';
