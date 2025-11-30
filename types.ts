export interface Pillar {
  id: number;
  title: string;
  description: string;
}

export interface Variation {
  id: number;
  title: string;
  objective: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface CourseModule {
  title: string;
  content: string; // Markdown
  imagePrompt: string;
  imageUrl?: string; // Populated after image generation
  quiz: QuizQuestion;
}

export interface Course {
  title: string;
  description: string;
  primaryColor: string; // Hex code
  modules: CourseModule[];
}

export enum AppStep {
  INPUT_TOPIC = 0,
  SELECT_PILLAR = 1,
  SELECT_VARIATION = 2,
  VIEW_COURSE = 3
}