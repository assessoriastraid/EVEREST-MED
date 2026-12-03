export type StudyArea =
  | "Geral"
  | "Ciências da Natureza"
  | "Matemática"
  | "Ciências Humanas"
  | "Linguagens"
  | "Inglês"
  | "Redação"
  | "Macetes & Estratégia";

export type SubjectStatus = "Pendente" | "Estudando" | "Revisado" | "Dominado";

export const COMPLEXITY_LEVELS: { [key: number]: string } = {
  1: "Fundamentos Absolutos",
  2: "Fundamentos",
  3: "Básico",
  4: "Básico Avançado",
  5: "Intermediário",
  6: "Intermediário Avançado",
  7: "Avançado",
  8: "Avançado Integrado",
  9: "Especializado",
  10: "Domínio Operacional",
  11: "Mestre ENEM",
};

export type StudyTopic = {
  id: string;
  name: string;
  subjectName: string; // e.g., "Biologia", "Eletrodinâmica", "Geografia"
  area: StudyArea;
  weight?: number;
  complexity?: number;
  prerequisites?: string[];
  incidence: "Alta" | "Média" | "Baixa";
  status: SubjectStatus;
  level: number; // Nível 1 a 10
  lastStudyDate?: string;
  nextReviewDate?: string;
  notes?: string;
  feynmanExplanation?: string;
  questionsSolved?: number;
  questionsCorrect?: number;
  sublevels?: string[];
};

export type ErrorCategory =
  | "Não sabia o conteúdo"
  | "Sabia, mas não consegui aplicar"
  | "Interpretei a questão incorretamente"
  | "Errei por falta de atenção"
  | "Não consegui resolver dentro do tempo"
  | "A classificar"
  | "Erro Conceitual"
  | "Erro de Interpretação"
  | "Erro de Atenção"
  | "Erro de Cálculo"
  | "Erro Estratégico";

export type ErrorEntry = {
  assessmentId?: string;
  flashcard?: boolean;
  source?: string;
  given?: string;
  expected?: string;
  sessionId?: string;
  pacQuestion?: {
    number: number;
    outcome: import("./utils/pacQuestions").PacOutcome;
    reason?: string;
  };
  id: string;
  topicId?: string;
  topicName: string;
  subjectName?: string;
  level?: number;
  area: StudyArea;
  category: ErrorCategory;
  questionContext: string;
  causeAnalysis: string;
  correctionAction: string;
  date: string;
  resolved: boolean;
};

export type FiveStepSession = {
  id: string;
  topicId: string;
  topicName: string;
  date: string;
  feynmanNotes?: string;
  step3Correct: number; // Out of 10
  step4Correct: number; // Out of 10
  step5Correct: number; // Out of 20 (Validation)
  passedValidation: boolean; // step5Correct >= 16 (80%)
  elapsedSeconds?: number;
  answered?: number[];
  stageSeconds?: number[];
  recordedAt?: number;
  reviewIntervals?: number[];
  interrupted?: string;
  promotedLevel?: number;
  pac?: {
    attempt: number;
    stages: import("./utils/pac").PacStageRecord[];
    subjectName?: string;
    pillar?: number;
  };
};

export type DailyDecisionLog = {
  id: string;
  date: string;
  whereIAmToday: string;
  whereIShouldBe: string;
  biggestBottleneck: string;
  highestImpactAction: string;
  whatToDoNow: string;
};

export type EssayDraft = {
  id: string;
  title: string;
  theme: string;
  date: string;
  status: "Rascunho" | "Enviado para Correção" | "Corrigido";
  content: string;
  imageUrl?: string; // Optional uploaded image of handwritten essay
  score?: number; // 0 - 1000
  feedbackC1?: number; // Norma culta
  feedbackC2?: number; // Compreensão da proposta
  feedbackC3?: number; // Organização das ideias
  feedbackC4?: number; // Coesão
  feedbackC5?: number; // Proposta de intervenção
  feedbackDetails?: string;
};

export type SubjectScoreDetail = {
  correct: number;
  total: number;
};

export type MockTest = {
  id: string;
  title: string; // e.g., "Simulado Bernoulli #1", "ENEM 2025"
  date: string;
  correctLinguagens: number; // Max 45
  correctHumanas: number; // Max 45
  correctNatureza: number; // Max 45
  correctMatematica: number; // Max 45
  essayScore: number; // Max 1000
  estimatedTriScore?: number; // Computed weighting
  subjectBreakdown?: {
    biologia?: SubjectScoreDetail;
    quimica?: SubjectScoreDetail;
    fisica?: SubjectScoreDetail;
    historia?: SubjectScoreDetail;
    geografia?: SubjectScoreDetail;
    filosofiaSociologia?: SubjectScoreDetail;
    portuguesLiteratura?: SubjectScoreDetail;
    matematica?: SubjectScoreDetail;
  };
};

export type ScheduleTask = {
  id: string;
  time: string; // e.g. "08:00 - 10:00"
  subject: string; // e.g. "Biologia"
  topic: string; // e.g. "Citologia & Método Científico"
  area: StudyArea;
  completed: boolean;
};

export type DaySchedule = {
  dayId: "seg" | "ter" | "qua" | "qui" | "sex" | "sab" | "dom";
  dayName: string; // e.g. "Segunda-feira"
  shortName: string; // e.g. "SEG"
  tasks: ScheduleTask[];
};

export type WeeklySchedule = DaySchedule[];

export type Flashcard = {
  id: string;
  front: string;
  back: string;
  imageUrlFront?: string;
  imageUrlBack?: string;
  topicId?: string;
  deckName?: string; // e.g. "Matemática", "Biologia"
  area?: StudyArea;
  level?: number; // Nível 1 a 11
  nextReviewDate: string; // ISO string
  box: number; // Leitner box (1 to 5)
  intervalDays: number;
};

export type StudySession = {
  id: string;
  topicId: string;
  topicName: string;
  date: string;
  durationMinutes: number;
  focusScore?: number; // 1-5
};

export type ActiveTab =
  | "dashboard"
  | "analytics"
  | "method"
  | "pillars"
  | "subjects"
  | "errors"
  | "achievements"
  | "rewards"
  | "calendar"
  | "questions"
  | "essays"
  | "mocks"
  | "reviews"
  | "user";
