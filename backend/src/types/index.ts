// User Types
export interface User {
  id: number;
  username: string;
  email: string | null;
  role: 'admin' | 'host' | 'speaker' | 'viewer';
  avatar: string;
  sso_id: string | null;
  is_active: boolean;
  created_at: Date;
}

// Debate Types
export interface Debate {
  id: number;
  title: string;
  mosi: string;
  status: 'scheduled' | 'live' | 'ended';
  session: 'viewer' | 'education' | 'enjoy';
  phase: 'opening' | 'statement' | 'crossfire' | 'challenge' | 'final' | 'voting';
  scheduled_at: Date;
  started_at: Date | null;
  ended_at: Date | null;
  current_speaker_id: number | null;
  viewer_count: number;
  created_by: number | null;
  created_at: Date;
  updated_at: Date;
}

export interface DebateWithSpeakers extends Debate {
  speakers: Speaker[];
  timer: Timer | null;
  vote_summary: VoteSummary | null;
}

// Speaker Types
export interface Speaker {
  id: number;
  debate_id: number;
  name: string;
  role: string | null;
  position: 'pro' | 'kontra';
  avatar: string | null;
  is_active: boolean;
  is_speaking: boolean;
  logical_score: number;
  display_order: number;
}

// Vote Types
export interface Vote {
  id: number;
  debate_id: number;
  user_id: number | null;
  session_id: string | null;
  choice: 'pro' | 'kontra';
  category: 'main' | 'logical' | 'emotional' | 'convincing' | 'data';
  ip_address: string | null;
  created_at: Date;
}

export interface VoteSummary {
  debate_id: number;
  pro_votes: number;
  kontra_votes: number;
  total_votes: number;
  logical_pro: number;
  logical_kontra: number;
  emotional_pro: number;
  emotional_kontra: number;
  convincing_pro: number;
  convincing_kontra: number;
  data_pro: number;
  data_kontra: number;
}

// Comment Types
export interface Comment {
  id: number;
  debate_id: number;
  user_id: number | null;
  username: string;
  content: string;
  likes: number;
  is_moderated: boolean;
  position: 'pro' | 'kontra' | 'neutral' | null;
  created_at: Date;
}

// Media Types
export interface Media {
  id: number;
  debate_id: number;
  type: 'image' | 'video' | 'pdf' | 'article' | 'graph' | 'document';
  title: string;
  url: string;
  thumbnail_url: string | null;
  description: string | null;
  uploaded_by: string;
  is_visible: boolean;
  created_at: Date;
}

// Timer Types
export interface Timer {
  id: number;
  debate_id: number;
  seconds_remaining: number;
  total_seconds: number;
  is_paused: boolean;
  updated_at: Date;
}

// AI Analysis Types
export interface AIAnalysis {
  id: number;
  debate_id: number;
  pro_summary: string | null;
  kontra_summary: string | null;
  conclusion: string | null;
  fallacies: AIFallacy[] | null;
  key_data: AIDataPoint[] | null;
  updated_at: Date;
}

export interface AIFallacy {
  id: number;
  speaker_name: string;
  fallacy_type: string;
  description: string;
  timestamp: string;
  confidence: number;
}

export interface AIDataPoint {
  label: string;
  value: string;
  source: string;
}

// Participant Submission Types
export interface ParticipantSubmission {
  id: number;
  debate_id: number;
  type: 'question' | 'challenge' | 'evidence';
  user_id: number | null;
  username: string;
  content: string;
  target_speaker_id: number | null;
  status: 'pending' | 'approved' | 'rejected' | 'answered';
  answer: string | null;
  created_at: Date;
}

// Typinger Challenge Types
export interface TypingerChallenge {
  id: number;
  debate_id: number;
  challenge_type: 'spam_emoji' | 'pro_vs_kontra' | 'quickest_typing' | 'data_spam' | 'opponent_spam';
  prompt: string;
  target_emoji: string | null;
  is_active: boolean;
  start_time: Date | null;
  end_time: Date | null;
  participant_count: number;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
}

// Request Body Types
export interface CreateDebateBody {
  title: string;
  mosi: string;
  scheduled_at: string;
  speakers?: {
    name: string;
    role: string;
    position: 'pro' | 'kontra';
  }[];
}

export interface CreateVoteBody {
  debate_id: number;
  choice: 'pro' | 'kontra';
  category?: 'main' | 'logical' | 'emotional' | 'convincing' | 'data';
}

export interface CreateCommentBody {
  debate_id: number;
  username: string;
  content: string;
  position?: 'pro' | 'kontra' | 'neutral';
}

export interface CreateMediaBody {
  debate_id: number;
  type: 'image' | 'video' | 'pdf' | 'article' | 'graph' | 'document';
  title: string;
  url: string;
  thumbnail_url?: string;
  description?: string;
  uploaded_by?: string;
}

export interface CreateSubmissionBody {
  debate_id: number;
  type: 'question' | 'challenge' | 'evidence';
  username: string;
  content: string;
  target_speaker_id?: number;
}

export interface TimerAction {
  debate_id: number;
  action: 'start' | 'pause' | 'reset' | 'tick';
  seconds?: number;
}