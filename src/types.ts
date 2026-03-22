export interface NewsPost {
  id: string;
  content: string;
  language: string;
  timestamp: Date;
  source: string;
  status: 'TRUE' | 'FALSE';
  confidence?: number;
  credibility_score?: number;
  verdict?: string;
  link?: string;
  category?: string;
  location?: string;
  frequency?: number;
  explanation?: string;
  metadata?: {
    toxicityScore?: number;
    priority?: number;
    sentiment?: 'positive' | 'negative' | 'neutral';
    isRss?: boolean;
    originalTitle?: string;
    originalDescription?: string;
    factCheckSource?: string;
    factCheckUrl?: string;
  };
}

export interface Fact {
  id: string;
  claim: string;
  truthValue: boolean;
  source: string;
  dateVerified: Date;
  category: string;
}

export interface UserReport {
  id: string;
  postId: string;
  postText: string;
  status: 'Pending' | 'Reviewed' | 'Dismissed';
  reportedAt: Date;
}

export interface ManualHistoryItem {
  id: string;
  claim: string;
  timestamp: Date;
  result: VerificationResult;
}

export interface VerificationResult {
  postId: string;
  isMisinformation: boolean;
  confidence: number;
  reasoning: string;
  originalClaims: string[];
  optimizedClaims: string[];
  matchedFacts: string[];
  sources?: { title: string; url: string }[];
}

export interface PipelineStats {
  processedToday: number;
  misinformationDetected: number;
  avgProcessingTime: number;
}

export type PageType = 
  | 'Live Post Feed' 
  | 'Manual Fact Check';
