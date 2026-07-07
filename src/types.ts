/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TicketComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  isOfficial: boolean;
}

export interface CivicIssue {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Submitted' | 'Under Review' | 'Scheduled' | 'In Progress' | 'Resolved';
  createdAt: string;
  upvotes: number;
  comments: TicketComment[];
  officialResponse?: string;
  photoUrl?: string;
}

export interface CivicService {
  id: string;
  name: string;
  category: 'permitting' | 'social' | 'safety' | 'utilities' | 'elections';
  description: string;
  requirements: string[];
  processingTime: string;
  fees: string;
  onlineAction?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  recommendedServices?: string[]; // IDs of services
  suggestedChecklist?: {
    serviceName: string;
    items: { name: string; required: boolean; status: 'pending' | 'supplied' | 'missing' }[];
  };
}

export interface CivicStats {
  totalIssues: number;
  resolvedIssues: number;
  underReviewIssues: number;
  inProgressIssues: number;
  averageDaysToResolve: number;
  categoryDistribution: { [key: string]: number };
}

export interface CivicUser {
  uid: string;
  email: string;
  fullName: string;
  createdAt: string;
}

export interface CivicBooking {
  bookingId: string;
  userId: string;
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  comments?: string;
  status: "pending" | "confirmed" | "completed";
  createdAt: string;
}

export interface ServiceFeedback {
  feedbackId: string;
  userId: string;
  userName: string;
  serviceId: string;
  serviceName: string;
  rating: number;
  comment: string;
  createdAt: string;
}
