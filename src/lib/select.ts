import type { Activity, DB, User } from '../types';
import { activityStats } from '../services/dataService';

export const published = (db: DB) => db.activities.filter((a) => a.status === 'published');
export const popularity = (db: DB, a: Activity) => { const s = activityStats(db, a); return s.bookmarks * 3 + s.reviews * 2 + s.unlocks * 2 + s.views / 100; };
export function trending(db: DB) {
  const now = Date.now();
  return [...published(db)].sort((a, b) => {
    const age = (x: Activity) => (now - new Date(x.created_at).getTime()) / 86400000;
    return popularity(db, b) / (1 + age(b) / 3) - popularity(db, a) / (1 + age(a) / 3);
  });
}
export function recommended(db: DB, me: User | null) {
  const list = published(db).filter((a) => a.creator_id !== me?.id);
  if (!me || (!me.target_grades.length && !me.target_subjects.length)) return [...list].sort((a, b) => popularity(db, b) - popularity(db, a));
  const multi = me.target_grades.length > 1;
  const score = (a: Activity) =>
    a.grade_levels.filter((g) => me.target_grades.includes(g)).length * 2 +
    a.subjects.filter((s) => me.target_subjects.includes(s)).length * 3 +
    (multi && a.is_multigrade ? 2 : 0) +
    (me.purposes?.includes('find_worksheet') && a.category_type === 'worksheet' ? 1.5 : 0) +
    (me.purposes?.includes('find_activity') && a.category_type === 'handson' ? 1.5 : 0) +
    (me.purposes?.includes('find_media') && a.category_type === 'media' ? 1.5 : 0) +
    popularity(db, a) / 50;
  return [...list].sort((a, b) => score(b) - score(a));
}
