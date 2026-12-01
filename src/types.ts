export type SeverityLevel = 'Low' | 'Medium' | 'High';

export interface ComplaintDraft {
  subject: string;
  body: string;
}

export interface AnalysisResult {
  issue_type: string;
  severity: SeverityLevel;
  severity_reason: string;
  responsible_authority: string;
  authority_full_name: string;
  authority_reasoning: string;
  is_uncertain_authority: boolean;
  isElectrical: boolean;
  isDangerous: boolean;
  complaint_bm: ComplaintDraft;
  complaint_en: ComplaintDraft;
}

export type LocationMode = 'idle' | 'locating' | 'gps' | 'manual' | 'error';

export interface LocationData {
  mode: LocationMode;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  manualAddress: string;
  errorMessage: string | null;
}

export type LanguageCode = 'bm' | 'en';
