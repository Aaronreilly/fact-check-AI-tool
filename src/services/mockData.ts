import { NewsPost, Fact, UserReport } from '../types';

export const VERIFIED_FACTS: Fact[] = [
  {
    id: 'f1',
    claim: 'The Indian government has not announced any nationwide lockdown for March 2026.',
    truthValue: true,
    source: 'Ministry of Health',
    dateVerified: new Date('2026-03-01'),
    category: 'Public Health',
  },
  {
    id: 'f2',
    claim: 'The Reserve Bank of India (RBI) has not issued any notice regarding the withdrawal of 500 rupee notes.',
    truthValue: true,
    source: 'RBI Official',
    dateVerified: new Date('2026-02-15'),
    category: 'Finance',
  },
  {
    id: 'f3',
    claim: 'The official recruitment for the Indian Railways is only conducted through RRB websites.',
    truthValue: true,
    source: 'Railway Board',
    dateVerified: new Date('2026-03-10'),
    category: 'Employment',
  },
  {
    id: 'f4',
    claim: 'Drinking boiled garlic water does not cure COVID-19.',
    truthValue: true,
    source: 'WHO',
    dateVerified: new Date('2026-01-20'),
    category: 'Health',
  },
  {
    id: 'f5',
    claim: 'The Indian government is currently drafting an AI regulation framework for release in late 2026.',
    truthValue: true,
    source: 'Ministry of Electronics and IT',
    dateVerified: new Date('2026-03-15'),
    category: 'Technology',
  },
  {
    id: 'f6',
    claim: 'There is no official ban on all digital currencies by the RBI as of March 2026.',
    truthValue: true,
    source: 'RBI',
    dateVerified: new Date('2026-03-16'),
    category: 'Finance',
  },
  {
    id: 'f7',
    claim: 'Neem water has medicinal properties but is not a cure for all viral infections.',
    truthValue: true,
    source: 'Ministry of AYUSH',
    dateVerified: new Date('2026-02-10'),
    category: 'Health',
  },
  {
    id: 'f8',
    claim: 'The Mumbai-Ahmedabad High Speed Rail project is approximately 80% complete as of early 2026.',
    truthValue: true,
    source: 'NHSRCL',
    dateVerified: new Date('2026-03-01'),
    category: 'Infrastructure',
  },
  {
    id: 'f9',
    claim: 'The government laptop distribution scheme is currently limited to specific merit-based scholarships, not all students.',
    truthValue: true,
    source: 'Ministry of Education',
    dateVerified: new Date('2026-03-12'),
    category: 'Education',
  },
];

export const MOCK_REPORTS: UserReport[] = [
  {
    id: 'r1',
    postId: 'p101',
    postText: 'Free electricity for all citizens starting next month!',
    status: 'Pending',
    reportedAt: new Date(),
  },
  {
    id: 'r2',
    postId: 'p102',
    postText: 'New currency notes with GPS chips are being released.',
    status: 'Reviewed',
    reportedAt: new Date(Date.now() - 86400000),
  }
];

const VERNACULAR_POSTS = [
  {
    content: 'ब्रेकिंग: भारत सरकार ने कल से पूरे देश में 15 दिनों के लॉकडाउन की घोषणा की है।',
    language: 'Hindi',
    source: 'WhatsApp',
    status: 'FALSE' as const,
  },
  {
    content: 'RBI எச்சரிக்கை: 500 ரூபாய் நோட்டுகள் செல்லாது என்று அறிவிக்கப்பட்டுள்ளது.',
    language: 'Tamil',
    source: 'Facebook',
    status: 'FALSE' as const,
  },
  {
    content: 'రైల్వేలో ఉద్యోగాలు! ఈ లింక్ ద్వారా దరఖాస్తు చేసుకోండి.',
    language: 'Telugu',
    source: 'Telegram',
    status: 'TRUE' as const,
  },
  {
    content: 'The weather in Delhi is expected to be sunny tomorrow.',
    language: 'English',
    source: 'News Portal',
    status: 'TRUE' as const,
  }
];

export const generateMockPost = (): NewsPost => {
  const template = VERNACULAR_POSTS[Math.floor(Math.random() * VERNACULAR_POSTS.length)];
  return {
    id: Math.random().toString(36).substring(7),
    content: template.content,
    language: template.language,
    source: template.source,
    timestamp: new Date(),
    status: template.status,
    confidence: Math.random() * 0.4 + 0.6,
  };
};
