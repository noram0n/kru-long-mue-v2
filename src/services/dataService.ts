/**
 * Data layer (Repository pattern). The UI talks ONLY to `dataService` (the
 * DataRepository interface). Phase 1 = LocalStorageRepository (mock-first).
 * Phase 2 = drop in a SupabaseRepository implementing the same interface:
 * every method maps to a table in the 9-table schema (see src/types.ts and
 * supabase/schema.sql) so no UI code needs to change.
 */
import type {
  Activity, ActivityFile, AppNotification, CoinTransaction, CoinType, ContentReport, DB, Grade, MissionKind,
  NotificationKind, PayoutRequest, Purpose, QACategory, QAPost, Review, ReviewChecklist, Role, Subject, TransactionType, User, WeeklyMission, FileType, ReportTarget,
} from '../types';
import { buildSeed, DEMO_USER_IDS } from './seed';
import { normalizePrice, payoutBreakdown } from '../lib/coins';
import { getWeekId } from '../lib/week';
import { generateWeeklyMissions } from '../lib/missions';
import { hashString, uid } from '../lib/format';

export class AppError extends Error {}

export interface MissionProgress { mission: WeeklyMission; count: number; done: boolean; claimed: boolean }
export interface ActivityStats { bookmarks: number; reviews: number; avgRating: number; unlocks: number; earnings: number; views: number }

export interface ActivityInput {
  id?: string; title: string; description: string; category_type: Activity['category_type'];
  price_paid_coins: number; allow_free_coins: boolean; is_multigrade: boolean; grade_levels: Grade[];
  subjects: Subject[]; local_materials: Activity['local_materials']; multigrade_tips: string; objectives: string[]; steps: string[];
  duration_minutes: number; cover_emoji: string; cover_hue: number;
  files: { file_type: FileType; file_name: string; canva_link?: string | null }[];
}
export interface ReviewInput { activity_id: string; rating: number; checklist: ReviewChecklist; note: string; images: { name: string; dataUrl: string }[]; mission_id?: string | null }

export interface DataRepository {
  // read
  getData(): Promise<DB>;
  getCurrentUserId(): Promise<string | null>;
  // auth
  login(input: { email: string; name?: string; school_name?: string }): Promise<{ user: User; isNew: boolean }>;
  quickLogin(role: Role): Promise<User>;
  logout(): Promise<void>;
  completeOnboarding(userId: string, data: { purposes: Purpose[]; grades: Grade[]; subjects: Subject[] }): Promise<void>;
  // activities
  recordView(activityId: string): Promise<void>;
  unlockActivity(userId: string, activityId: string, method: CoinType | 'free'): Promise<void>;
  toggleBookmark(userId: string, activityId: string): Promise<boolean>;
  toggleFollow(userId: string, creatorId: string): Promise<boolean>;
  saveActivity(userId: string, input: ActivityInput, publish: boolean): Promise<Activity>;
  setActivityStatus(userId: string, activityId: string, status: Activity['status']): Promise<void>;
  deleteActivity(userId: string, activityId: string): Promise<void>;
  checkLinkHealth(url: string): Promise<{ ok: boolean; message: string }>;
  // reviews & reports
  submitReview(userId: string, input: ReviewInput): Promise<Review>;
  setReviewStatus(userId: string, reviewId: string, status: Review['status']): Promise<void>;
  report(userId: string, input: { target_type: ReportTarget; target_id: string; reason: string; detail: string; request_refund: boolean }): Promise<void>;
  // Q&A
  createQuestion(userId: string, input: { title: string; body: string; category: QACategory; subjects: Subject[]; grades: Grade[] }): Promise<QAPost>;
  answer(userId: string, parentId: string, body: string): Promise<QAPost>;
  toggleVote(userId: string, postId: string): Promise<void>;
  markBestAnswer(userId: string, answerId: string): Promise<void>;
  // coins & missions
  topUp(userId: string, coins: number, ref: string): Promise<void>;
  ensureWeek(weekId?: string): Promise<void>;
  randomizeMissions(): Promise<void>;
  claimMission(userId: string, missionId: string): Promise<number>;
  // creator payout
  requestPayout(userId: string, coins: number, bank: PayoutRequest['bank_account_details']): Promise<void>;
  // admin
  processPayout(adminId: string, payoutId: string, approve: boolean): Promise<void>;
  resolveReport(adminId: string, reportId: string, action: 'dismiss' | 'hide' | 'refund'): Promise<void>;
  // notifications
  markNotificationRead(userId: string, id: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;
  // demo
  grantDemoCoins(userId: string, paid: number, free: number): Promise<void>;
  resetDemo(): Promise<void>;
}

/* ---------------- pure selectors (shared by UI, independent of storage) ---------------- */
export function missionCountFor(db: DB, userId: string, weekId: string, kind: MissionKind) {
  return db.mission_events.filter((e) => e.user_id === userId && e.week_id === weekId && e.kind === kind).length;
}
export function getMissionProgress(db: DB, userId: string, weekId = getWeekId()): MissionProgress[] {
  return db.weekly_missions
    .filter((m) => m.week_id === weekId && m.is_active)
    .sort((a, b) => a.slot - b.slot)
    .map((mission) => {
      const count = Math.min(mission.target_count, missionCountFor(db, userId, weekId, mission.kind));
      const claimed = db.mission_claims.some((c) => c.user_id === userId && c.mission_id === mission.id);
      return { mission, count, done: count >= mission.target_count, claimed };
    });
}
export function activityStats(db: DB, a: Activity): ActivityStats {
  const rs = db.reviews.filter((r) => r.activity_id === a.id && r.status === 'visible');
  return {
    bookmarks: db.bookmarks.filter((b) => b.activity_id === a.id).length,
    reviews: rs.length,
    avgRating: rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0,
    unlocks: db.user_library.filter((l) => l.activity_id === a.id).length,
    earnings: db.coin_transactions.filter((t) => t.transaction_type === 'creator_earning' && t.reference_id === a.id).reduce((s, t) => s + t.amount, 0),
    views: a.view_count ?? 0,
  };
}
const EARNING_TYPES: TransactionType[] = ['creator_earning', 'payout', 'earning_reversal', 'payout_reversal'];
export function creatorEarningsBalance(db: DB, userId: string) {
  return db.coin_transactions.filter((t) => t.user_id === userId && EARNING_TYPES.includes(t.transaction_type)).reduce((s, t) => s + t.amount, 0);
}
export function hasAccess(db: DB, userId: string | null, a: Activity) {
  if (a.price_paid_coins === 0) return true;
  if (!userId) return false;
  if (a.creator_id === userId) return true;
  return db.user_library.some((l) => l.user_id === userId && l.activity_id === a.id);
}

/* ---------------- LocalStorage implementation ---------------- */
const KEY = 'krulongmue:db:v1';
const SESSION_KEY = 'krulongmue:session:v1';
const SALT_KEY = 'krulongmue:mission-salt:v1';
const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));

class LocalStorageRepository implements DataRepository {
  private db: DB;
  online = true;

  constructor() {
    this.db = this.load();
  }

  private load(): DB {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw) as DB;
    } catch { /* corrupted → reseed */ }
    const seed = buildSeed();
    localStorage.setItem(KEY, JSON.stringify(seed));
    return seed;
  }
  private save() { localStorage.setItem(KEY, JSON.stringify(this.db)); }
  private requireOnline() { if (!this.online) throw new AppError('ตอนนี้ออฟไลน์อยู่ ข้อมูลร่างถูกบันทึกไว้ในเครื่องแล้ว ลองอีกครั้งเมื่อกลับมาออนไลน์'); }
  private user(id: string) { const u = this.db.users.find((x) => x.id === id); if (!u) throw new AppError('ไม่พบผู้ใช้'); return u; }
  private activity(id: string) { const a = this.db.activities.find((x) => x.id === id); if (!a) throw new AppError('ไม่พบผลงาน'); return a; }
  private requireAdmin(id: string) { if (this.user(id).role !== 'admin') throw new AppError('เฉพาะแอดมินเท่านั้น'); }

  private tx(userId: string, coin_type: CoinType, transaction_type: TransactionType, amount: number, reference_id: string | null, note: string) {
    const u = this.user(userId);
    let balance_after: number;
    if (EARNING_TYPES.includes(transaction_type)) {
      balance_after = creatorEarningsBalance(this.db, userId) + amount;
    } else if (coin_type === 'paid') {
      u.paid_coins_balance += amount;
      if (u.paid_coins_balance < 0) throw new AppError('เหรียญเติมไม่พอ');
      balance_after = u.paid_coins_balance;
    } else {
      u.free_coins_balance += amount;
      if (u.free_coins_balance < 0) throw new AppError('เหรียญฟรีไม่พอ');
      balance_after = u.free_coins_balance;
    }
    const t: CoinTransaction = { id: uid('tx'), user_id: userId, coin_type, transaction_type, amount, balance_after, reference_id, created_at: new Date().toISOString(), note };
    this.db.coin_transactions.unshift(t);
  }
  private notify(userId: string, kind: NotificationKind, text: string, link: string) {
    const n: AppNotification = { id: uid('n'), user_id: userId, kind, text, link, is_read: false, created_at: new Date().toISOString() };
    this.db.notifications.unshift(n);
  }
  private event(userId: string, kind: MissionKind, reference_id: string) {
    const week_id = getWeekId();
    const before = getMissionProgress(this.db, userId, week_id).filter((p) => p.done).map((p) => p.mission.id);
    this.db.mission_events.push({ id: uid('ev'), user_id: userId, week_id, kind, reference_id, created_at: new Date().toISOString() });
    getMissionProgress(this.db, userId, week_id).filter((p) => p.done && !p.claimed && !before.includes(p.mission.id))
      .forEach((p) => this.notify(userId, 'mission', `ภารกิจ "${p.mission.title}" สำเร็จแล้ว! กดรับ ${p.mission.reward_free_coins} เหรียญฟรีได้เลย`, '#/missions'));
  }

  async getData() { return structuredClone(this.db); }
  async getCurrentUserId() { return localStorage.getItem(SESSION_KEY); }

  async login({ email, name, school_name }: { email: string; name?: string; school_name?: string }) {
    await delay();
    const e = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new AppError('รูปแบบอีเมลไม่ถูกต้อง');
    let user = this.db.users.find((u) => u.email.toLowerCase() === e);
    let isNew = false;
    if (!user) {
      if (!name?.trim()) throw new AppError('กรุณากรอกชื่อเพื่อสมัครสมาชิก');
      user = { id: uid('u'), email: e, name: name.trim(), school_name: school_name?.trim() || 'ไม่ระบุโรงเรียน', role: 'teacher', target_grades: [], target_subjects: [], free_coins_balance: 0, paid_coins_balance: 0, created_at: new Date().toISOString(), avatar_color: '#0ea5e9', onboarded: false };
      this.db.users.push(user);
      this.tx(user.id, 'paid', 'signup_bonus', 20, null, 'เหรียญต้อนรับสมาชิกใหม่ (ทดลอง)');
      this.tx(user.id, 'free', 'signup_bonus', 15, null, 'เหรียญฟรีต้อนรับสมาชิกใหม่');
      this.notify(user.id, 'system', 'ยินดีต้อนรับสู่ครูลงมือ! รับเหรียญเติม 20 และเหรียญฟรี 15 ไว้ทดลองใช้', '#/');
      isNew = true;
    }
    localStorage.setItem(SESSION_KEY, user.id);
    this.save();
    return { user: structuredClone(user), isNew };
  }
  async quickLogin(role: Role) {
    const id = DEMO_USER_IDS[role];
    localStorage.setItem(SESSION_KEY, id);
    return structuredClone(this.user(id));
  }
  async logout() { localStorage.removeItem(SESSION_KEY); }
  async completeOnboarding(userId: string, data: { purposes: Purpose[]; grades: Grade[]; subjects: Subject[] }) {
    const u = this.user(userId);
    u.purposes = data.purposes; u.target_grades = data.grades; u.target_subjects = data.subjects; u.onboarded = true;
    if (data.purposes.includes('share_earn') && u.role === 'teacher') u.role = 'creator';
    this.save();
  }

  async recordView(activityId: string) {
    const a = this.db.activities.find((x) => x.id === activityId);
    if (a) { a.view_count = (a.view_count ?? 0) + 1; this.save(); }
  }

  async unlockActivity(userId: string, activityId: string, method: CoinType | 'free') {
    this.requireOnline();
    await delay(250);
    const a = this.activity(activityId);
    const u = this.user(userId);
    if (a.status !== 'published' && a.creator_id !== userId) throw new AppError('ผลงานนี้ยังไม่เปิดให้ดาวน์โหลด');
    if (this.db.user_library.some((l) => l.user_id === userId && l.activity_id === activityId)) return;
    if (a.price_paid_coins === 0) {
      this.db.user_library.push({ id: uid('lib'), user_id: userId, activity_id: activityId, access_type: 'free', unlocked_at: new Date().toISOString() });
    } else if (method === 'paid') {
      if (u.paid_coins_balance < a.price_paid_coins) throw new AppError(`เหรียญเติมไม่พอ ต้องการ ${a.price_paid_coins} เหรียญ`);
      this.tx(userId, 'paid', 'unlock', -a.price_paid_coins, a.id, `ปลดล็อก "${a.title}"`);
      this.tx(a.creator_id, 'paid', 'creator_earning', a.price_paid_coins, a.id, `${u.name} ปลดล็อกผลงาน`);
      this.db.user_library.push({ id: uid('lib'), user_id: userId, activity_id: activityId, access_type: 'paid_coins', unlocked_at: new Date().toISOString() });
      this.notify(a.creator_id, 'unlock', `${u.name} ปลดล็อก "${a.title}" (+${a.price_paid_coins} เหรียญเติม)`, `#/activity/${a.id}`);
    } else if (method === 'free') {
      if (!a.allow_free_coins || a.price_free_coins == null) throw new AppError('ผลงานนี้รับเฉพาะเหรียญเติม');
      if (u.free_coins_balance < a.price_free_coins) throw new AppError(`เหรียญฟรีไม่พอ ต้องการ ${a.price_free_coins} เหรียญ`);
      this.tx(userId, 'free', 'unlock', -a.price_free_coins, a.id, `ปลดล็อก "${a.title}" ด้วยเหรียญฟรี`);
      this.db.user_library.push({ id: uid('lib'), user_id: userId, activity_id: activityId, access_type: 'free_coins', unlocked_at: new Date().toISOString() });
      this.notify(a.creator_id, 'unlock', `${u.name} ปลดล็อก "${a.title}" ด้วยเหรียญฟรี`, `#/activity/${a.id}`);
    }
    this.event(userId, 'unlock', a.id);
    this.save();
  }

  async toggleBookmark(userId: string, activityId: string) {
    const i = this.db.bookmarks.findIndex((b) => b.user_id === userId && b.activity_id === activityId);
    let on: boolean;
    if (i >= 0) { this.db.bookmarks.splice(i, 1); on = false; }
    else {
      this.db.bookmarks.push({ id: uid('bm'), user_id: userId, activity_id: activityId, created_at: new Date().toISOString() });
      on = true;
      const week = getWeekId();
      const already = this.db.mission_events.some((e) => e.user_id === userId && e.week_id === week && e.kind === 'bookmark' && e.reference_id === activityId);
      if (!already) this.event(userId, 'bookmark', activityId);
    }
    this.save();
    return on;
  }
  async toggleFollow(userId: string, creatorId: string) {
    if (userId === creatorId) throw new AppError('ติดตามตัวเองไม่ได้นะ');
    const i = this.db.follows.findIndex((f) => f.follower_id === userId && f.creator_id === creatorId);
    if (i >= 0) { this.db.follows.splice(i, 1); this.save(); return false; }
    this.db.follows.push({ id: uid('fo'), follower_id: userId, creator_id: creatorId, created_at: new Date().toISOString() });
    this.notify(creatorId, 'system', `${this.user(userId).name} เริ่มติดตามคุณ`, `#/profile/${userId}`);
    this.save();
    return true;
  }

  async saveActivity(userId: string, input: ActivityInput, publish: boolean) {
    this.requireOnline();
    await delay(200);
    if (!input.title.trim()) throw new AppError('กรุณาตั้งชื่อผลงาน');
    if (publish) {
      if (input.description.trim().length < 20) throw new AppError('คำอธิบายควรยาวอย่างน้อย 20 ตัวอักษร');
      if (!input.grade_levels.length || !input.subjects.length) throw new AppError('เลือกระดับชั้นและวิชาอย่างน้อยอย่างละ 1');
      if (!input.files.length) throw new AppError('แนบไฟล์หรือลิงก์อย่างน้อย 1 รายการ');
    }
    const price = normalizePrice({ price_paid_coins: input.price_paid_coins, allow_free_coins: input.allow_free_coins });
    const existing = input.id ? this.db.activities.find((a) => a.id === input.id) : undefined;
    if (existing && existing.creator_id !== userId) throw new AppError('แก้ไขได้เฉพาะผลงานของตัวเอง');
    const wasPublished = existing?.status === 'published';
    const base: Activity = existing ?? { id: uid('a'), creator_id: userId, created_at: new Date().toISOString(), view_count: 0 } as Activity;
    Object.assign(base, {
      title: input.title.trim(), description: input.description.trim(), category_type: input.category_type,
      price_paid_coins: price.price_paid_coins, allow_free_coins: price.allow_free_coins, price_free_coins: price.price_free_coins,
      is_multigrade: input.is_multigrade, grade_levels: [...input.grade_levels].sort(), subjects: input.subjects, local_materials: input.local_materials,
      multigrade_tips: input.multigrade_tips, objectives: input.objectives.filter(Boolean), steps: input.steps.filter(Boolean),
      duration_minutes: input.duration_minutes, cover_emoji: input.cover_emoji, cover_hue: input.cover_hue,
      indicators: base.indicators ?? [],
      status: publish ? 'published' : existing?.status === 'published' ? 'published' : 'draft',
    });
    if (!existing) this.db.activities.unshift(base);
    this.db.activity_files = this.db.activity_files.filter((f) => f.activity_id !== base.id);
    input.files.forEach((f) => {
      const file: ActivityFile = {
        id: uid('f'), activity_id: base.id, file_type: f.file_type, file_url: f.file_type === 'canva' ? '' : `mock://files/${encodeURIComponent(f.file_name)}`,
        preview_url: `mock://preview/${base.id}`, canva_link: f.canva_link ?? null, is_verified: f.file_type !== 'canva' || /^https:\/\/(www\.)?canva\.com\//.test(f.canva_link ?? ''),
        created_at: new Date().toISOString(), file_name: f.file_name,
      };
      this.db.activity_files.push(file);
    });
    if (publish && !wasPublished) this.event(userId, 'share_idea', base.id);
    const u = this.user(userId);
    if (u.role === 'teacher') u.role = 'creator';
    this.save();
    return structuredClone(base);
  }
  async setActivityStatus(userId: string, activityId: string, status: Activity['status']) {
    const a = this.activity(activityId);
    const u = this.user(userId);
    if (a.creator_id !== userId && u.role !== 'admin') throw new AppError('ไม่มีสิทธิ์จัดการผลงานนี้');
    a.status = status;
    this.save();
  }
  async deleteActivity(userId: string, activityId: string) {
    const a = this.activity(activityId);
    if (a.creator_id !== userId && this.user(userId).role !== 'admin') throw new AppError('ไม่มีสิทธิ์ลบผลงานนี้');
    if (this.db.user_library.some((l) => l.activity_id === activityId && l.access_type !== 'free'))
      throw new AppError('ผลงานนี้มีผู้ซื้อแล้ว ลบไม่ได้เพื่อรักษาสิทธิ์ผู้ซื้อ — ใช้ "ซ่อนชั่วคราว" แทน');
    this.db.activities = this.db.activities.filter((x) => x.id !== activityId);
    this.db.activity_files = this.db.activity_files.filter((x) => x.activity_id !== activityId);
    this.db.bookmarks = this.db.bookmarks.filter((x) => x.activity_id !== activityId);
    this.db.user_library = this.db.user_library.filter((x) => x.activity_id !== activityId);
    this.save();
  }
  async checkLinkHealth(url: string) {
    await delay(600);
    const u = url.trim();
    if (!u) return { ok: false, message: 'ยังไม่ได้ใส่ลิงก์' };
    if (!/^https:\/\//.test(u)) return { ok: false, message: 'ลิงก์ต้องขึ้นต้นด้วย https://' };
    if (/canva\.(com|link)\//.test(u)) {
      if (/\/(view|edit|template)|canva\.link\//.test(u)) return { ok: true, message: 'ลิงก์ Canva ใช้งานได้ (ตั้งค่าแชร์แบบ "ทุกคนที่มีลิงก์")' };
      return { ok: false, message: 'ลิงก์ Canva ควรเป็นลิงก์แชร์แบบ /view หรือ /template' };
    }
    return { ok: false, message: 'รองรับเฉพาะลิงก์ Canva (canva.com) ในช่องนี้' };
  }

  async submitReview(userId: string, input: ReviewInput) {
    this.requireOnline();
    await delay(250);
    const a = this.activity(input.activity_id);
    if (a.creator_id === userId) throw new AppError('รีวิวผลงานของตัวเองไม่ได้');
    if (input.rating < 1 || input.rating > 5) throw new AppError('ให้คะแนน 1–5 ดาว');
    if (input.note.trim().length < 20) throw new AppError('เล่าสิ่งที่สังเกตอย่างน้อย 20 ตัวอักษร');
    if (!input.checklist.taught_for_real) throw new AppError('ติ๊กยืนยันว่าได้นำไปสอนจริงก่อนส่งรีวิว');
    const week_id = getWeekId();
    if (this.db.reviews.some((r) => r.user_id === userId && r.activity_id === a.id && r.week_id === week_id))
      throw new AppError('คุณรีวิวกิจกรรมนี้ไปแล้วในสัปดาห์นี้ ลองรีวิวกิจกรรมอื่น');
    const photo_hash = input.images.length ? input.images.map((i) => hashString(i.dataUrl.slice(0, 5000) + i.dataUrl.length)).join('-') : null;
    if (photo_hash && this.db.reviews.some((r) => r.photo_hash && r.photo_hash.split('-').some((h) => photo_hash.split('-').includes(h))))
      throw new AppError('รูปหลักฐานนี้เคยถูกใช้ในรีวิวอื่นแล้ว กรุณาใช้รูปจากการสอนครั้งนี้');
    const review: Review = {
      id: uid('r'), user_id: userId, activity_id: a.id, mission_id: input.mission_id ?? null, week_id, rating: input.rating,
      checklist_data: input.checklist, observation_note: input.note.trim(), image_evidence_urls: input.images.map((i) => i.dataUrl),
      photo_hash, status: 'visible', created_at: new Date().toISOString(),
    };
    this.db.reviews.unshift(review);
    this.notify(a.creator_id, 'review', `${this.user(userId).name} รีวิว "${a.title}" ให้ ${input.rating} ดาว`, `#/activity/${a.id}`);
    this.event(userId, 'review', review.id);
    this.save();
    return structuredClone(review);
  }
  async setReviewStatus(userId: string, reviewId: string, status: Review['status']) {
    const r = this.db.reviews.find((x) => x.id === reviewId);
    if (!r) throw new AppError('ไม่พบรีวิว');
    const u = this.user(userId);
    const a = this.activity(r.activity_id);
    if (u.role !== 'admin' && a.creator_id !== userId) throw new AppError('ไม่มีสิทธิ์');
    r.status = status;
    this.save();
  }
  async report(userId: string, input: { target_type: ReportTarget; target_id: string; reason: string; detail: string; request_refund: boolean }) {
    this.requireOnline();
    await delay(200);
    if (!input.reason) throw new AppError('เลือกเหตุผลในการรายงาน');
    if (input.request_refund) {
      const lib = this.db.user_library.find((l) => l.user_id === userId && l.activity_id === input.target_id);
      if (!lib || lib.access_type === 'free') throw new AppError('ขอคืนเหรียญได้เฉพาะผลงานที่คุณใช้เหรียญปลดล็อก');
      if (this.db.reports.some((r) => r.reporter_id === userId && r.target_id === input.target_id && r.request_refund && r.status === 'open'))
        throw new AppError('มีคำขอคืนเหรียญของผลงานนี้รอดำเนินการอยู่แล้ว');
    }
    const rep: ContentReport = { id: uid('rep'), reporter_id: userId, ...input, status: 'open', created_at: new Date().toISOString() };
    this.db.reports.unshift(rep);
    if (input.target_type === 'review') { const r = this.db.reviews.find((x) => x.id === input.target_id); if (r && r.status === 'visible') r.status = 'flagged'; }
    this.db.users.filter((u) => u.role === 'admin').forEach((ad) => this.notify(ad.id, 'system', `มีรายงานใหม่: ${input.reason}`, '#/admin'));
    this.save();
  }

  async createQuestion(userId: string, input: { title: string; body: string; category: QACategory; subjects: Subject[]; grades: Grade[] }) {
    this.requireOnline();
    if (input.title.trim().length < 8) throw new AppError('หัวข้อคำถามควรยาวอย่างน้อย 8 ตัวอักษร');
    const p: QAPost = { id: uid('q'), author_id: userId, parent_id: null, category: input.category, title: input.title.trim(), body_text: input.body.trim(), upvotes_count: 0, is_best_answer: false, created_at: new Date().toISOString(), subjects: input.subjects, grade_levels: input.grades };
    this.db.qa_posts.unshift(p);
    this.event(userId, 'ask_qa', p.id);
    this.save();
    return structuredClone(p);
  }
  async answer(userId: string, parentId: string, body: string) {
    this.requireOnline();
    if (body.trim().length < 5) throw new AppError('พิมพ์คำตอบอย่างน้อย 5 ตัวอักษร');
    const parent = this.db.qa_posts.find((p) => p.id === parentId && !p.parent_id);
    if (!parent) throw new AppError('ไม่พบกระทู้');
    const p: QAPost = { id: uid('q'), author_id: userId, parent_id: parentId, category: parent.category, title: null, body_text: body.trim(), upvotes_count: 0, is_best_answer: false, created_at: new Date().toISOString() };
    this.db.qa_posts.push(p);
    if (parent.author_id !== userId) {
      this.notify(parent.author_id, 'qa_answer', `${this.user(userId).name} ตอบกระทู้ "${parent.title}" ของคุณ`, `#/qa/${parent.id}`);
      this.event(userId, 'answer_qa', p.id);
    }
    this.save();
    return structuredClone(p);
  }
  async toggleVote(userId: string, postId: string) {
    const p = this.db.qa_posts.find((x) => x.id === postId);
    if (!p) throw new AppError('ไม่พบคำตอบ');
    const i = this.db.qa_votes.findIndex((v) => v.user_id === userId && v.post_id === postId);
    if (i >= 0) { this.db.qa_votes.splice(i, 1); p.upvotes_count = Math.max(0, p.upvotes_count - 1); }
    else { this.db.qa_votes.push({ id: uid('v'), user_id: userId, post_id: postId }); p.upvotes_count += 1; }
    this.save();
  }
  async markBestAnswer(userId: string, answerId: string) {
    const ans = this.db.qa_posts.find((x) => x.id === answerId);
    if (!ans?.parent_id) throw new AppError('ไม่พบคำตอบ');
    const parent = this.db.qa_posts.find((x) => x.id === ans.parent_id)!;
    if (parent.author_id !== userId && this.user(userId).role !== 'admin') throw new AppError('เฉพาะเจ้าของกระทู้ที่ปักหมุดคำตอบแนะนำได้');
    const next = !ans.is_best_answer;
    this.db.qa_posts.filter((x) => x.parent_id === parent.id).forEach((x) => (x.is_best_answer = false));
    ans.is_best_answer = next;
    if (next && ans.author_id !== userId) this.notify(ans.author_id, 'qa_answer', `คำตอบของคุณในกระทู้ "${parent.title}" ถูกปักหมุดเป็นคำตอบแนะนำ`, `#/qa/${parent.id}`);
    this.save();
  }

  async topUp(userId: string, coins: number, ref: string) {
    this.requireOnline();
    await delay(400);
    if (coins <= 0) throw new AppError('จำนวนไม่ถูกต้อง');
    this.tx(userId, 'paid', 'topup', coins, ref, `เติมเหรียญผ่าน PromptPay`);
    this.save();
  }
  async ensureWeek(weekId = getWeekId()) {
    if (!this.db.weekly_missions.some((m) => m.week_id === weekId && m.is_active)) {
      const salt = Number(localStorage.getItem(SALT_KEY) ?? 0);
      this.db.weekly_missions.push(...generateWeeklyMissions(weekId, salt));
      this.db.users.forEach((u) => u.role !== 'admin' && this.notify(u.id, 'mission', 'ภารกิจสัปดาห์ใหม่มาแล้ว! 6 เล่มรอคุณอยู่บนชั้นหนังสือ', '#/missions'));
      this.save();
    }
  }
  async randomizeMissions() {
    const weekId = getWeekId();
    const salt = Number(localStorage.getItem(SALT_KEY) ?? 0) + 1;
    localStorage.setItem(SALT_KEY, String(salt));
    // keep history: old missions are deactivated, never deleted
    this.db.weekly_missions.forEach((m) => { if (m.week_id === weekId) m.is_active = false; });
    this.db.weekly_missions.push(...generateWeeklyMissions(weekId, salt));
    this.save();
  }
  async claimMission(userId: string, missionId: string) {
    this.requireOnline();
    await delay(150);
    const p = getMissionProgress(this.db, userId).find((x) => x.mission.id === missionId);
    if (!p) throw new AppError('ไม่พบภารกิจของสัปดาห์นี้');
    if (p.claimed) throw new AppError('รับเหรียญภารกิจนี้ไปแล้ว');
    if (!p.done) throw new AppError('ภารกิจยังไม่สำเร็จ');
    this.db.mission_claims.push({ id: uid('mc'), user_id: userId, mission_id: missionId, week_id: p.mission.week_id, claimed_at: new Date().toISOString() });
    this.tx(userId, 'free', 'mission_reward', p.mission.reward_free_coins, missionId, `รางวัลภารกิจ "${p.mission.title}"`);
    this.save();
    return p.mission.reward_free_coins;
  }

  async requestPayout(userId: string, coins: number, bank: PayoutRequest['bank_account_details']) {
    this.requireOnline();
    await delay(300);
    const bal = creatorEarningsBalance(this.db, userId);
    if (coins < 100) throw new AppError('ถอนขั้นต่ำ 100 เหรียญ');
    if (coins > bal) throw new AppError(`รายได้คงเหลือไม่พอ (มี ${bal} เหรียญ)`);
    if (!bank.bank || !/^\d{10,12}$/.test(bank.account_no.replace(/-/g, '')) || !bank.account_name.trim()) throw new AppError('กรอกข้อมูลบัญชีให้ครบ (เลขบัญชี 10–12 หลัก)');
    const { fee, net } = payoutBreakdown(coins);
    const masked = bank.account_no.replace(/-/g, '');
    const pr: PayoutRequest = { id: uid('p'), creator_id: userId, coin_amount: coins, cash_amount: net, fee_amount: fee, bank_account_details: { ...bank, account_no: `xxx-x-x${masked.slice(-4)}-x` }, status: 'pending', processed_at: null, created_at: new Date().toISOString() };
    this.db.payout_requests.unshift(pr);
    this.tx(userId, 'paid', 'payout', -coins, pr.id, 'คำขอถอนเงิน (รออนุมัติ)');
    this.db.users.filter((u) => u.role === 'admin').forEach((ad) => this.notify(ad.id, 'system', `คำขอถอนเงินใหม่ ${coins} เหรียญ`, '#/admin'));
    this.save();
  }
  async processPayout(adminId: string, payoutId: string, approve: boolean) {
    this.requireAdmin(adminId);
    const p = this.db.payout_requests.find((x) => x.id === payoutId);
    if (!p || p.status !== 'pending') throw new AppError('คำขอนี้ถูกดำเนินการแล้ว');
    p.status = approve ? 'approved' : 'rejected';
    p.processed_at = new Date().toISOString();
    if (!approve) this.tx(p.creator_id, 'paid', 'payout_reversal', p.coin_amount, p.id, 'คืนยอดถอนเงินที่ถูกปฏิเสธ');
    this.notify(p.creator_id, 'system', approve ? `โอนเงิน ${p.cash_amount.toLocaleString()} บาท เข้าบัญชีแล้ว` : 'คำขอถอนเงินถูกปฏิเสธ ยอดถูกคืนเข้ารายได้แล้ว', '#/my?tab=payout');
    this.save();
  }
  async resolveReport(adminId: string, reportId: string, action: 'dismiss' | 'hide' | 'refund') {
    this.requireAdmin(adminId);
    const rep = this.db.reports.find((r) => r.id === reportId);
    if (!rep || rep.status !== 'open') throw new AppError('รายงานนี้ถูกดำเนินการแล้ว');
    if (action === 'dismiss') {
      rep.status = 'dismissed';
      if (rep.target_type === 'review') { const r = this.db.reviews.find((x) => x.id === rep.target_id); if (r?.status === 'flagged') r.status = 'visible'; }
    } else if (action === 'hide') {
      rep.status = 'resolved';
      if (rep.target_type === 'review') { const r = this.db.reviews.find((x) => x.id === rep.target_id); if (r) r.status = 'hidden'; }
      if (rep.target_type === 'activity') { const a = this.db.activities.find((x) => x.id === rep.target_id); if (a) a.status = 'hidden'; }
    } else {
      const lib = this.db.user_library.find((l) => l.user_id === rep.reporter_id && l.activity_id === rep.target_id);
      const a = this.db.activities.find((x) => x.id === rep.target_id);
      if (!lib || !a) throw new AppError('ไม่พบรายการปลดล็อกที่จะคืนเหรียญ');
      if (lib.access_type === 'paid_coins') {
        this.tx(rep.reporter_id, 'paid', 'refund', a.price_paid_coins, a.id, `คืนเหรียญ "${a.title}"`);
        this.tx(a.creator_id, 'paid', 'earning_reversal', -a.price_paid_coins, a.id, `หักรายได้จากการคืนเหรียญ "${a.title}"`);
      } else if (lib.access_type === 'free_coins' && a.price_free_coins) {
        this.tx(rep.reporter_id, 'free', 'refund', a.price_free_coins, a.id, `คืนเหรียญฟรี "${a.title}"`);
      }
      this.db.user_library = this.db.user_library.filter((l) => l !== lib);
      rep.status = 'refunded';
      this.notify(rep.reporter_id, 'refund', `คืนเหรียญสำหรับ "${a.title}" เรียบร้อยแล้ว`, '#/profile');
    }
    this.save();
  }

  async markNotificationRead(userId: string, id: string) {
    const n = this.db.notifications.find((x) => x.id === id && x.user_id === userId);
    if (n) { n.is_read = true; this.save(); }
  }
  async markAllNotificationsRead(userId: string) {
    this.db.notifications.forEach((n) => { if (n.user_id === userId) n.is_read = true; });
    this.save();
  }
  async grantDemoCoins(userId: string, paid: number, free: number) {
    if (paid) this.tx(userId, 'paid', 'demo_grant', paid, null, 'เติมเหรียญด่วน (โหมดทดสอบ)');
    if (free) this.tx(userId, 'free', 'demo_grant', free, null, 'เหรียญฟรีด่วน (โหมดทดสอบ)');
    this.save();
  }
  async resetDemo() {
    localStorage.removeItem(KEY);
    localStorage.removeItem(SALT_KEY);
    Object.keys(localStorage).filter((k) => k.startsWith('krulongmue:draft')).forEach((k) => localStorage.removeItem(k));
    this.db = this.load();
  }
}

const repo = new LocalStorageRepository();
export const dataService: DataRepository = repo;
/** Demo-only network toggle (simulates offline for Auto-Save testing). */
export const setSimulatedOnline = (v: boolean) => { repo.online = v; };
