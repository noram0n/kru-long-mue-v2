import { motion, useAnimationControls } from 'framer-motion';
import { Bookmark, Clock, MessageSquare, Users } from 'lucide-react';
import type { Activity } from '../types';
import { useApp } from '../store/AppContext';
import { activityStats } from '../services/dataService';
import { dataService } from '../services/dataService';
import { Avatar, Cover, PriceBadge } from './ui';
import { categoryLabel, gradeLabel, materialLabel, subjectLabel } from '../lib/labels';
import { cx } from '../lib/format';
import { navigate } from '../store/router';

export function BookmarkButton({ activityId, className, withLabel }: { activityId: string; className?: string; withLabel?: boolean }) {
  const { db, me, run, requireLogin } = useApp();
  const controls = useAnimationControls();
  const on = !!db && !!me && db.bookmarks.some((b) => b.user_id === me.id && b.activity_id === activityId);
  return (
    <motion.button
      animate={controls}
      onClick={async (e) => {
        e.stopPropagation();
        if (!requireLogin()) return;
        controls.start({ scale: [1, 1.35, 0.9, 1.08, 1], transition: { duration: 0.45 } });
        await run(() => dataService.toggleBookmark(me!.id, activityId), (v) => (v ? 'บันทึกไว้ในคลังแล้ว' : 'นำออกจากรายการที่บันทึกแล้ว'));
      }}
      aria-pressed={on}
      aria-label={on ? 'เลิกบันทึก' : 'บันทึก'}
      className={cx('inline-flex items-center gap-1.5 transition-colors', on ? 'text-rose-500' : 'text-slate-400 hover:text-navy', className)}
    >
      <Bookmark size={18} className={cx('transition-all', on && 'fill-rose-500')} />
      {withLabel && <span className="text-sm font-semibold">{on ? 'บันทึกแล้ว' : 'บันทึก'}</span>}
    </motion.button>
  );
}

export function ActivityCard({ a, compact }: { a: Activity; compact?: boolean }) {
  const { db } = useApp();
  if (!db) return null;
  const creator = db.users.find((u) => u.id === a.creator_id);
  const s = activityStats(db, a);
  const tags = [subjectLabel(a.subjects[0]), gradeLabel(a.grade_levels), ...a.local_materials.slice(0, 1).map(materialLabel)].filter(Boolean);
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      onClick={() => navigate(`/activity/${a.id}`)}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/activity/${a.id}`)}
      tabIndex={0}
      role="link"
      aria-label={a.title}
      className="group card flex cursor-pointer flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lift"
    >
      <div className="relative">
        <Cover a={a} className="aspect-[4/3]" />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 font-head text-[11px] font-bold text-navy shadow-sm">{categoryLabel(a.category_type)}</span>
        {a.is_multigrade && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-peach px-2 py-0.5 text-[11px] font-semibold text-navy">
            <Users size={11} /> <span className="hidden sm:inline">ห้องรวมชั้น</span>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <h3 className="line-clamp-2 font-body text-[15px] font-semibold leading-snug text-navy sm:text-base">{a.title}</h3>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Avatar user={creator} size={22} />
          <span className="truncate">{creator?.name}</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {tags.slice(0, compact ? 2 : 3).map((t, i) => (
            <span key={t} className={cx('tag', i >= 2 && 'hidden sm:inline-flex')}>{t}</span>
          ))}
          {a.duration_minutes && !compact && <span className="tag hidden bg-peach/50 sm:inline-flex"><Clock size={11} />{a.duration_minutes} นาที</span>}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pt-2">
          <PriceBadge a={a} compact={compact} />
          <div className="ml-auto flex items-center gap-2 text-xs text-slate-500 sm:gap-2.5">
            <span className="inline-flex items-center gap-0.5"><BookmarkButton activityId={a.id} /><span>{s.bookmarks}</span></span>
            <span className="inline-flex items-center gap-1"><MessageSquare size={15} />{s.reviews}</span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function CardGrid({ items }: { items: Activity[] }) {
  return (
    <motion.div layout className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
      {items.map((a) => <ActivityCard key={a.id} a={a} />)}
    </motion.div>
  );
}
