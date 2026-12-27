import type { CategoryType, LocalMaterial, Subject, QACategory, Purpose, Role, FileType } from '../types';

export const SUBJECTS: { id: Subject; label: string; emoji: string }[] = [
  { id: 'math', label: 'คณิตศาสตร์', emoji: '🔢' },
  { id: 'science', label: 'วิทยาศาสตร์', emoji: '🔬' },
  { id: 'thai', label: 'ภาษาไทย', emoji: '📖' },
  { id: 'english', label: 'ภาษาอังกฤษ', emoji: '🔤' },
  { id: 'social', label: 'สังคมศึกษา', emoji: '🌏' },
  { id: 'art', label: 'ศิลปะและการงานฯ', emoji: '🎨' },
];
export const subjectLabel = (s: Subject) => SUBJECTS.find((x) => x.id === s)?.label ?? s;

export const CATEGORIES: { id: CategoryType; label: string; short: string }[] = [
  { id: 'worksheet', label: 'ใบงาน', short: 'ใบงาน' },
  { id: 'media', label: 'กิจกรรมสื่อ', short: 'สื่อ' },
  { id: 'handson', label: 'กิจกรรมปฏิบัติ', short: 'ปฏิบัติ' },
];
export const categoryLabel = (c: CategoryType) => CATEGORIES.find((x) => x.id === c)?.label ?? c;

export const MATERIALS: { id: LocalMaterial; label: string; emoji: string }[] = [
  { id: 'plastic_bottle', label: 'ขวดพลาสติก', emoji: '🧴' },
  { id: 'bamboo', label: 'ไม้ไผ่', emoji: '🎋' },
  { id: 'clay', label: 'ดินเหนียว', emoji: '🏺' },
  { id: 'fabric', label: 'เศษผ้า', emoji: '🧵' },
  { id: 'cardboard', label: 'กระดาษลัง', emoji: '📦' },
  { id: 'leaf_seed', label: 'ใบไม้/เมล็ดพืช', emoji: '🌱' },
];
export const materialLabel = (m: LocalMaterial) => MATERIALS.find((x) => x.id === m)?.label ?? m;

export const QA_CATEGORIES: { id: QACategory; label: string }[] = [
  { id: 'multigrade', label: 'สอนห้องรวมชั้น' },
  { id: 'local_material', label: 'ใช้วัสดุท้องถิ่น' },
  { id: 'recommend', label: 'แนะนำสื่อ/ใบงาน' },
  { id: 'support', label: 'ปัญหาการใช้งาน' },
];
export const qaCategoryLabel = (c: QACategory) => QA_CATEGORIES.find((x) => x.id === c)?.label ?? c;

export const PURPOSES: { id: Purpose; label: string; emoji: string }[] = [
  { id: 'find_media', label: 'หาสื่อการสอน', emoji: '🖼️' },
  { id: 'find_activity', label: 'หากิจกรรม', emoji: '🤸' },
  { id: 'find_worksheet', label: 'หาใบงาน', emoji: '📝' },
  { id: 'share_earn', label: 'แชร์และสร้างรายได้', emoji: '💡' },
];
export const ROLE_LABEL: Record<Role, string> = { teacher: 'ครูทั่วไป', creator: 'ครีเอเตอร์', admin: 'แอดมิน' };
export const FILE_LABEL: Record<FileType, string> = { pdf: 'PDF', ppt: 'PowerPoint', image: 'รูปภาพ', video: 'วิดีโอ', canva: 'Canva' };
export const gradeLabel = (g: number[]) =>
  g.length === 0 ? '' : g.length === 1 ? `ป.${g[0]}` : `ป.${Math.min(...g)}–${Math.max(...g)}`;
