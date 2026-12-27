import type { MissionKind, WeeklyMission } from '../types';

export interface MissionTemplate { key: string; kind: MissionKind; title: string; description: string; targets: number[] }

/** Pool of mission prompts the weekly randomiser draws from. */
export const MISSION_POOL: MissionTemplate[] = [
  { key: 'review_real', kind: 'review', title: 'รีวิวกิจกรรมที่สอนจริง', description: 'เขียนรีวิวกิจกรรมที่คุณนำไปสอนจริงในห้องเรียน พร้อมแนบรูปหลักฐาน', targets: [1, 2] },
  { key: 'review_multi', kind: 'review', title: 'เล่าประสบการณ์ห้องรวมชั้น', description: 'รีวิวกิจกรรมที่ใช้กับห้องเรียนรวมหลายชั้น บอกเทคนิคที่ได้ผล', targets: [1] },
  { key: 'review_more', kind: 'review', title: 'นักรีวิวตัวยง', description: 'รีวิวกิจกรรมจากครูท่านอื่นให้ครบตามจำนวน', targets: [3] },
  { key: 'share_idea', kind: 'share_idea', title: 'แชร์ไอเดียสื่อ', description: 'เผยแพร่ผลงาน สื่อ หรือใบงานของคุณให้เพื่อนครู (ฟรีหรือเสียเงินก็ได้)', targets: [1] },
  { key: 'answer_qa', kind: 'answer_qa', title: 'ตอบกระทู้ช่วยเพื่อนครู', description: 'ตอบคำถามในพื้นที่ถาม-ตอบ แบ่งปันประสบการณ์', targets: [1, 2, 3] },
  { key: 'ask_qa', kind: 'ask_qa', title: 'ตั้งคำถามชวนคุย', description: 'ตั้งกระทู้คำถามใหม่ในพื้นที่ถาม-ตอบ', targets: [1] },
  { key: 'bookmark', kind: 'bookmark', title: 'บันทึกกิจกรรมที่ชอบ', description: 'กดบันทึก (Bookmark) กิจกรรมที่อยากนำไปใช้', targets: [2, 3, 5] },
  { key: 'unlock', kind: 'unlock', title: 'เปิดคลังสื่อใหม่', description: 'ปลดล็อกหรือดาวน์โหลดสื่อ 1 ชิ้น (สื่อฟรีก็นับ)', targets: [1, 2] },
];

/** Deterministic PRNG (mulberry32) so a given seed always yields the same set. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFrom(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Six missions, 1–5 free coins each, totalling 15–20 per week. */
export function generateWeeklyMissions(weekId: string, salt = 0, now = new Date()): WeeklyMission[] {
  const rand = rng(seedFrom(`${weekId}#${salt}`));
  const pool = [...MISSION_POOL];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  // guarantee at least one review mission (the shelf's main CTA is "ไปรีวิวกิจกรรม")
  let picked = pool.slice(0, 6);
  if (!picked.some((m) => m.kind === 'review')) picked[0] = MISSION_POOL[0];
  picked = picked.slice(0, 6);
  let rewards: number[] = [];
  for (let tries = 0; tries < 200; tries++) {
    rewards = picked.map(() => 1 + Math.floor(rand() * 5));
    const sum = rewards.reduce((a, b) => a + b, 0);
    if (sum >= 15 && sum <= 20) break;
  }
  const sum = rewards.reduce((a, b) => a + b, 0);
  if (sum < 15 || sum > 20) rewards = [3, 3, 3, 2, 3, 3];
  return picked.map((t, i) => ({
    id: `m_${weekId}_${salt}_${i}`,
    week_id: weekId,
    title: t.title,
    description: t.description,
    reward_free_coins: rewards[i],
    target_count: t.targets[Math.floor(rand() * t.targets.length)],
    is_active: true,
    created_at: now.toISOString(),
    kind: t.kind,
    slot: i,
  }));
}
