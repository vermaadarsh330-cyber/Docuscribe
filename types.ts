export enum Language {
  ENGLISH = 'English',
  HINDI = 'Hindi',
  AUTO = 'Auto-Detect',
}

export interface ProcessingState {
  status: 'idle' | 'uploading' | 'processing' | 'success' | 'error';
  message?: string;
}

export interface AnalyzedContent {
  originalText: string;
  translatedText: string;
  detectedLanguage?: string;
}

export type HandwritingStyle = 'Neat' | 'Casual' | 'Cursive' | 'Messy';
export type InkColor = 'Blue' | 'Black' | 'Red' | 'Green';

export interface HistoryItem {
  id: string;
  filename: string;
  timestamp: string;
  text: string;
  targetLanguage: Language;
}
