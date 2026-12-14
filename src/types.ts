export type SectionKey =
  | 'background'
  | 'technology'
  | 'market'
  | 'team'
  | 'suggestions';

export interface ApplicationInput {
  companyName: string;
  industry: string;
  applicationType: string;
  advantages: string;
  supplement: string;
}

export interface MaterialSection {
  key: SectionKey;
  heading: string;
  summary: string;
  points: string[];
}

export interface NextStep {
  label: string;
  detail: string;
}

export interface MaterialResult {
  title: string;
  positioning: string;
  sections: MaterialSection[];
  keywords: string[];
  nextSteps: NextStep[];
}

export interface GenerationRecord {
  id: string;
  createdAt: string;
  provider: string;
  model: string;
  input: ApplicationInput;
  result: MaterialResult;
}

export type GenerationPhase = 'idle' | 'loading' | 'success' | 'error';

export type FormErrors = Partial<Record<keyof ApplicationInput, string>>;

export const SECTION_KEYS: SectionKey[] = [
  'background',
  'technology',
  'market',
  'team',
  'suggestions',
];
