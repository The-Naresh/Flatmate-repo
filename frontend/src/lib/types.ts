export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export interface LifestylePreferences {
  sleepSchedule: 'Early Bird' | 'Night Owl' | 'Flexible';
  cleanliness: 'Neat Freak' | 'Tidy' | 'Relaxed';
  smoking: 'Non-smoker' | 'Occasional' | 'Smoker';
  pets: 'No Pets' | 'Pet Friendly' | 'Has Pets';
}

export interface LocationInfo {
  city: string;
  area: string;
  address?: string;
  lat?: number;
  lng?: number;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  avatar?: string;
  phone?: string;
  bio?: string;
  location?: LocationInfo;
  budget?: { min: number; max: number };
  lifestyle?: LifestylePreferences;
  lookingForFlatmate?: boolean;
  verification?: {
    status: VerificationStatus;
    documentType?: string;
    documentUrl?: string;
    submittedAt?: string;
    reviewedAt?: string;
    reviewNote?: string;
  };
  createdAt?: string;
}

export interface ProfileCompletion {
  percentage: number;
  completed: string[];
  missing: string[];
}

export interface FlatmateCandidate extends User {
  compatibilityScore: number;
  matchedTraits: string[];
  interestStatus: 'none' | 'sent' | 'received' | 'mutual';
}

export interface RoomListing {
  _id: string;
  owner: {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
    phone?: string;
    verification?: { status: VerificationStatus };
    location?: LocationInfo;
  } | null;
  title: string;
  description: string;
  location: LocationInfo;
  rent: number;
  deposit: number;
  roomType: 'Private Room' | 'Shared Room' | 'Studio' | 'Entire Flat';
  facilities: string[];
  photos: string[];
  availableFrom?: string;
  isAvailable: boolean;
  status: 'active' | 'inactive';
  createdAt?: string;
}
