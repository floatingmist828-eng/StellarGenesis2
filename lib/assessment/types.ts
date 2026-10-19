export interface AssessmentSource {
  id: string;
  kind: 'folder' | 'file' | 'course';
  name: string;
  description?: string;
}

export interface AssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  knowledgePoint: string;
  sourceLabel: string;
  difficulty: '基础' | '进阶' | '挑战';
}

export interface AssessmentPaper {
  id: string;
  title: string;
  questions: AssessmentQuestion[];
  createdAt: string;
}

export interface AssessmentReport {
  id: string;
  paperTitle: string;
  score: number;
  correct: number;
  total: number;
  completedAt: string;
  mastery: Array<{ knowledgePoint: string; score: number; correct: number; total: number }>;
  weakPoints: string[];
  reviewSources: string[];
  sourceNames: string[];
}

export const ASSESSMENT_HISTORY_KEY = 'xingyan-assessment-history-v1';

export function readAssessmentHistory(): AssessmentReport[] {
  if (typeof window === 'undefined') return [];
  try {
    const value = JSON.parse(localStorage.getItem(ASSESSMENT_HISTORY_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function saveAssessmentReport(report: AssessmentReport) {
  const next = [report, ...readAssessmentHistory().filter((item) => item.id !== report.id)].slice(
    0,
    30,
  );
  localStorage.setItem(ASSESSMENT_HISTORY_KEY, JSON.stringify(next));
}
