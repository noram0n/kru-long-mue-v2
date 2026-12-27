/**
 * Data contract — mirrors the 9-table Supabase/PostgreSQL schema 1:1.
 * Field names are snake_case so rows map directly to DB columns.
 * Extension tables (notifications, follows, bookmarks, reports, activity_stats)
 * are marked "ext" and can become extra tables later without touching UI code.
 */

export type ISODate = string; // timestamptz as ISO string
export type UUID = string;

export type Role = 'teacher' | 'creator' | 'admin';
export type Subject = 'math' | 'science' | 'thai' | 'english' | 'social' | 'art';
export type Grade = 1 | 2 | 3 | 4 | 5 | 6;
export type CategoryType = 'worksheet' | 'media' | 'handson';
export type ActivityStatus = 'published' | 'draft' | 'archived' | 'hidden';
export type LocalMaterial = 'plastic_bottle' | 'bamboo' | 'clay' | 'fabric' | 'cardboard' | 'leaf_seed';
export type Purpose = 'find_media' | 'find_activity' | 'find_worksheet' | 'share_earn';

/* 1. users */
export interface User {
  id: UUID;
  email: string;
  name: string;
  school_name: string;
  role: Role;
  target_grades: Grade[];
  target_subjects: Subject[];
  free_coins_balance: number;
  paid_coins_balance: number;
  created_at: ISODate;
  // profile extras (nullable columns)
  avatar_color?: string;
  purposes?: Purpose[];
  onboarded?: boolean;
  bio?: string;
}

/* 2. activities */
export interface Activity {
  id: UUID;
  creator_id: UUID;
  title: string;
  description: string;
  category_type: CategoryType;
  price_paid_coins: number; // 0 = free
  allow_free_coins: boolean;
  price_free_coins: number | null;
  is_multigrade: boolean;
  grade_levels: Grade[];
  subjects: Subject[];
  local_materials: LocalMaterial[];
  status: ActivityStatus;
  created_at: ISODate;
  // content columns (jsonb / text) used by detail view
  cover_hue?: number;
  cover_emoji?: string;
  duration_minutes?: number;
  objectives?: string[];
  steps?: string[];
  multigrade_tips?: string;
  indicators?: string[];
  view_count?: number;
}

/* 3. activity_files */
export type FileType = 'pdf' | 'ppt' | 'image' | 'video' | 'canva';
export interface ActivityFile {
  id: UUID;
  activity_id: UUID;
  file_type: FileType;
  file_url: string;
  preview_url: string | null;
  canva_link: string | null;
  is_verified: boolean;
  created_at: ISODate;
  file_name?: string;
}

/* 4. weekly_missions */
export type MissionKind = 'review' | 'share_idea' | 'answer_qa' | 'bookmark' | 'ask_qa' | 'unlock';
export interface WeeklyMission {
  id: UUID;
  week_id: string; // e.g. 2026-W50
  title: string;
  description: string;
  reward_free_coins: number;
  target_count: number;
  is_active: boolean;
  created_at: ISODate;
  kind: MissionKind; // which action advances it
  slot: number; // 0..5 position on the shelf
}

/* 5. reviews */
export interface ReviewChecklist {
  taught_for_real: boolean;
  multigrade: boolean;
  local_material: boolean;
}
export type ReviewStatus = 'visible' | 'hidden' | 'flagged';
export interface Review {
  id: UUID;
  user_id: UUID;
  activity_id: UUID;
  mission_id: UUID | null;
  week_id: string;
  rating: number;
  checklist_data: ReviewChecklist;
  observation_note: string;
  image_evidence_urls: string[];
  photo_hash: string | null;
  status: ReviewStatus;
  created_at: ISODate;
}

/* 6. user_library */
export type AccessType = 'free' | 'paid_coins' | 'free_coins';
export interface UserLibraryItem {
  id: UUID;
  user_id: UUID;
  activity_id: UUID;
  access_type: AccessType;
  unlocked_at: ISODate;
}

/* 7. coin_transactions */
export type CoinType = 'free' | 'paid';
export type TransactionType =
  | 'topup'
  | 'unlock'
  | 'mission_reward'
  | 'creator_earning'
  | 'refund'
  | 'payout'
  | 'demo_grant'
  | 'signup_bonus'
  | 'earning_reversal'
  | 'payout_reversal';
export interface CoinTransaction {
  id: UUID;
  user_id: UUID;
  coin_type: CoinType;
  transaction_type: TransactionType;
  amount: number; // signed
  balance_after: number;
  reference_id: string | null;
  created_at: ISODate;
  note?: string;
}

/* 8. qa_posts (thread root: parent_id = null; answers: parent_id = root id) */
export type QACategory = 'multigrade' | 'local_material' | 'recommend' | 'support';
export interface QAPost {
  id: UUID;
  author_id: UUID;
  parent_id: UUID | null;
  category: QACategory;
  title: string | null;
  body_text: string;
  upvotes_count: number;
  is_best_answer: boolean;
  created_at: ISODate;
  subjects?: Subject[];
  grade_levels?: Grade[];
}

/* 9. payout_requests */
export type PayoutStatus = 'pending' | 'approved' | 'rejected';
export interface PayoutRequest {
  id: UUID;
  creator_id: UUID;
  coin_amount: number;
  cash_amount: number;
  fee_amount: number;
  bank_account_details: { bank: string; account_no: string; account_name: string };
  status: PayoutStatus;
  processed_at: ISODate | null;
  created_at: ISODate;
}

/* ---- ext tables ---- */
export type NotificationKind = 'qa_answer' | 'review' | 'unlock' | 'mission' | 'system' | 'refund';
export interface AppNotification {
  id: UUID;
  user_id: UUID;
  kind: NotificationKind;
  text: string;
  link: string; // hash route
  is_read: boolean;
  created_at: ISODate;
}
export interface Follow { id: UUID; follower_id: UUID; creator_id: UUID; created_at: ISODate }
export interface Bookmark { id: UUID; user_id: UUID; activity_id: UUID; created_at: ISODate }
export type ReportTarget = 'activity' | 'review' | 'qa';
export type ReportStatus = 'open' | 'resolved' | 'refunded' | 'dismissed';
export interface ContentReport {
  id: UUID;
  reporter_id: UUID;
  target_type: ReportTarget;
  target_id: UUID;
  reason: string;
  detail: string;
  request_refund: boolean;
  status: ReportStatus;
  created_at: ISODate;
}
export interface QAVote { id: UUID; user_id: UUID; post_id: UUID }
export interface MissionClaim { id: UUID; user_id: UUID; mission_id: UUID; week_id: string; claimed_at: ISODate }
/** progress events per user/week — each increments a mission kind counter. Never deleted, kept per week_id. */
export interface MissionEvent { id: UUID; user_id: UUID; week_id: string; kind: MissionKind; reference_id: string; created_at: ISODate }

export interface DB {
  users: User[];
  activities: Activity[];
  activity_files: ActivityFile[];
  weekly_missions: WeeklyMission[];
  reviews: Review[];
  user_library: UserLibraryItem[];
  coin_transactions: CoinTransaction[];
  qa_posts: QAPost[];
  payout_requests: PayoutRequest[];
  // ext
  notifications: AppNotification[];
  follows: Follow[];
  bookmarks: Bookmark[];
  reports: ContentReport[];
  qa_votes: QAVote[];
  mission_claims: MissionClaim[];
  mission_events: MissionEvent[];
}
