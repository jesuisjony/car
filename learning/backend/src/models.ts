export type FlowStep = {
  label: string;
  file: string;
  explanation: string;
};

export type CodeExample = {
  title: string;
  language: 'ts' | 'tsx' | 'text';
  code: string;
  explanation: string[];
};

export type QuizQuestion = {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

export type Lesson = {
  id: string;
  level: 'foundation' | 'backend' | 'frontend' | 'architecture' | 'practice';
  title: string;
  goal: string;
  mentalModel: string;
  carFiles: string[];
  flow: FlowStep[];
  codeExamples: CodeExample[];
  exercise: string;
  quiz: QuizQuestion;
};

export type LessonSummary = Pick<Lesson, 'id' | 'level' | 'title' | 'goal'>;

export type Concept = {
  term: string;
  plainEnglish: string;
  whyItMatters: string;
  carExample: string;
  tinyExample: string;
};

export type ApiError = {
  error: string;
};
