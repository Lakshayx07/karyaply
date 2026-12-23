export type ApplicationStatus = 'saved' | 'applied' | 'oa' | 'interview' | 'offer' | 'rejected';

export interface UserProfile {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  linkedin: string;
  github: string;
  portfolio: string;
  college: string;
  degree: string;
  branch: string;
  graduationYear: string;
  cgpa: string;
  currentCompany: string;
  currentRole: string;
  yearsOfExperience: string;
  skills: string[];
  summary: string;
  workAuthorization: string;
  needsSponsorship: string;
  willingToRelocate: string;
  noticePeriod: string;
  expectedCtc: string;
  resumeFileName: string;
  resumeText: string;
  customAnswers: {
    whyCompany: string;
    proudProject: string;
  };
}

export interface ApplicationRecord {
  id: string;
  company: string;
  role: string;
  url: string;
  location: string;
  status: ApplicationStatus;
  matchScore: number | null;
  notes: string;
  appliedAt: string;
  updatedAt: string;
}

export interface MatchResult {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  bonusSkills: string[];
  keywordCoverage: number;
  cosineSimilarity: number;
  suggestions: string[];
}

export type FieldKey =
  | 'firstName'
  | 'lastName'
  | 'fullName'
  | 'email'
  | 'phone'
  | 'location'
  | 'city'
  | 'state'
  | 'country'
  | 'postalCode'
  | 'linkedin'
  | 'github'
  | 'portfolio'
  | 'college'
  | 'degree'
  | 'branch'
  | 'graduationYear'
  | 'cgpa'
  | 'currentCompany'
  | 'currentRole'
  | 'yearsOfExperience'
  | 'skills'
  | 'summary'
  | 'workAuthorization'
  | 'needsSponsorship'
  | 'willingToRelocate'
  | 'noticePeriod'
  | 'expectedCtc'
  | 'whyCompany'
  | 'coverLetter';

export interface ScannedField {
  id: string;
  label: string;
  tagName: string;
  inputType: string;
  mappedKey: FieldKey;
  confidence: number;
  valuePreview: string;
  selected: boolean;
}

export interface PageContext {
  title: string;
  company: string;
  role: string;
  location: string;
  url: string;
  description: string;
}

export interface AppSettings {
  apiBaseUrl: string;
  aiProvider: 'auto' | 'gemini' | 'openai';
  aiApiKey: string;
  showFloatingPill: boolean;
  authToken: string;
  authUser: { id: string; name: string; email: string } | null;
  lastSyncedAt: string | null;
}

export const EMPTY_PROFILE: UserProfile = {
  firstName: '',
  lastName: '',
  fullName: '',
  email: '',
  phone: '',
  location: '',
  city: '',
  state: '',
  country: 'India',
  postalCode: '',
  linkedin: '',
  github: '',
  portfolio: '',
  college: '',
  degree: 'B.Tech',
  branch: 'Computer Science',
  graduationYear: '2027',
  cgpa: '',
  currentCompany: '',
  currentRole: 'Software Engineering Student',
  yearsOfExperience: '0',
  skills: [],
  summary: '',
  workAuthorization: 'Yes',
  needsSponsorship: 'No',
  willingToRelocate: 'Yes',
  noticePeriod: 'Immediate',
  expectedCtc: '',
  resumeFileName: '',
  resumeText: '',
  customAnswers: {
    whyCompany: '',
    proudProject: '',
  },
};

export const DEFAULT_SETTINGS: AppSettings = {
  apiBaseUrl: 'http://localhost:4000',
  aiProvider: 'auto',
  aiApiKey: '',
  showFloatingPill: true,
  authToken: '',
  authUser: null,
  lastSyncedAt: null,
};
