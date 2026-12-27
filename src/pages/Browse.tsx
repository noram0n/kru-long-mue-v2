import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Search, SlidersHorizontal, Users, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { CardGrid } from '../components/ActivityCard';
import { Avatar, Cover, EmptyState, Page, PriceBadge, SectionTitle } from '../components/ui';
import { BookmarkButton } from '../components/ActivityCard';
import { MATERIALS, SUBJECTS, categoryLabel, gradeLabel, materialLabel } from '../lib/labels';
import { published } from '../lib/select';
import { cx } from '../lib/format';
import { navigate } from '../store/router';
import type { Activity, Grade, LocalMaterial, Subject } from '../types';

type PriceFilter = 'all' | 'free' | 'paid';
function matchesText(a: Activity, q: string) {
  if (!q.trim()) return true;
  const hay = `${a.title} ${a.description} ${a.local_materials.map(materialLabel).join(' ')}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
}

function Filters({ grade, setGrade, price, setPrice, multi, setMulti }: { grade: Grade | null; setGrade: (g: Grade | null) => void; price: PriceFilter; setPrice: (p: PriceFilter) => void; multi: boolean; setMulti: (v: boolean) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SlidersHorizontal size={16} className="text-navy/60" />
      <select aria-label="ระดับชั้น" className="input !w-auto !rounded-full !py-1.5" value={grade ?? ''} onChange={(e) => setGrade(e.target.value ? (Number(e.target.value) as Grade) : null)}>
        <option value="">ทุกระดับชั้น</option>
        {[1, 2, 3, 4, 5, 6].map((g) => <option key={g} value={g}>ป.{g}</option>)}
      </select>
      <div className="flex rounded-full bg-white p-1 ring-1 ring-navy/10">
        {([['all', 'ทั้งหมด'], ['free', 'ฟรี'], ['paid', 'ใช้เหรียญ']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setPrice(k)} className={cx('rounded-full px-3 py-1 text-xs font-bold transition', price === k ? 'bg-navy text-white' : 'text-navy hover:bg-ice')}>{l}</button>
        ))}
      </div>
      <button onClick={() => setMulti(!multi)} className={multi ? 'chip-on !py-1 !text-xs' : 'chip-off !py-1 !text-xs'}><Users size={13} />ห้องเรียนรวมหลายชั้น</button>
    </div>
  );
}

function useFiltered(base: Activity[], q: string, grade: Grade | null, price: PriceFilter, multi: boolean) {
  return useMemo(() => base.filter((a) => matchesText(a, q) && (!grade || a.grade_levels.includes(grade)) && (price === 'all' || (price === 'free' ? a.price_paid_coins === 0 : a.price_paid_coins > 0)) && (!multi || a.is_multigrade)), [base, q, grade, price, multi]);
}

export function MediaPage() {
  const { db } = useApp();
  const [subject, setSubject] = useState<Subject | 'all'>('all');
  const [q, setQ] = useState('');
  const [grade, setGrade] = useState<Grade | null>(null);
  const [price, setPrice] = useState<PriceFilter>('all');
  const [multi, setMulti] = useState(false);
  const base = useMemo(() => (db ? published(db).filter((a) => subject === 'all' || a.subjects.includes(subject)) : []), [db, subject]);
  const items = useFiltered(base, q, grade, price, multi);
  return (
    <Page>
      <SectionTitle sub="ใบงาน สไลด์ วิดีโอ และเทมเพลต Canva จากครูที่สอนจริง">สื่อการสอน</SectionTitle>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none">
        {[{ id: 'all' as const, label: 'ทั้งหมด', emoji: '✨' }, ...SUBJECTS].map((s) => (
          <button key={s.id} onClick={() => setSubject(s.id)} className={cx('relative whitespace-nowrap rounded-full px-4 py-2 font-head text-sm font-bold transition', subject === s.id ? 'text-white' : 'bg-white/80 text-navy ring-1 ring-navy/10 hover:bg-white')}>
            {subject === s.id && <motion.span layoutId="subj" className="absolute inset-0 rounded-full bg-navy" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span className="relative">{s.emoji} {s.label}</span>
          </button>
        ))}
      </div>
      <div className="card mb-6 space-y-3 p-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input className="input !rounded-full !pl-10" placeholder="ค้นหาชื่อสื่อ คำอธิบาย หรือวัสดุ..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="ค้นหา" />
          {q && <button onClick={() => setQ('')} aria-label="ล้าง" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={16} /></button>}
        </div>
        <Filters {...{ grade, setGrade, price, setPrice, multi, setMulti }} />
      </div>
      <p className="mb-3 text-sm text-slate-500">พบ {items.length} รายการ</p>
      {items.length ? <CardGrid items={items} /> : <EmptyState emoji="🔍" title="ไม่พบสื่อที่ตรงกับเงื่อนไข" hint="ลองล้างตัวกรองหรือเปลี่ยนคำค้นหา" />}
    </Page>
  );
}

export function ActivitiesPage() {
  const { db } = useApp();
  const [mats, setMats] = useState<LocalMaterial[]>([]);
  const [q, setQ] = useState('');
  const [grade, setGrade] = useState<Grade | null>(null);
  const [price, setPrice] = useState<PriceFilter>('all');
  const [multi, setMulti] = useState(false);
  const base = useMemo(() => (db ? published(db).filter((a) => a.category_type !== 'worksheet' && mats.every((m) => a.local_materials.includes(m))) : []), [db, mats]);
  const items = useFiltered(base, q, grade, price, multi);
  if (!db) return null;
  return (
    <Page>
      <SectionTitle sub="กิจกรรมปฏิบัติและกิจกรรมสื่อ เน้นลงมือทำ ใช้ของใกล้ตัว">กิจกรรมในห้องเรียน</SectionTitle>
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-white via-ice to-soft p-5 shadow-card ring-1 ring-navy/5 sm:p-6">
        <span className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-peach/60" />
        <h3 className="relative font-head text-lg font-bold">ค้นหาจากของที่มี <span className="font-medium text-slate-500">(Local Material Finder)</span></h3>
        <p className="relative mb-4 text-sm text-slate-600">ติ๊กวัสดุที่โรงเรียนหรือชุมชนมี เลือกได้หลายอย่าง ระบบจะกรองกิจกรรมที่ใช้ของเหล่านั้นทันที</p>
        <div className="relative grid grid-cols-3 gap-2 sm:grid-cols-6">
          {MATERIALS.map((m) => {
            const on = mats.includes(m.id);
            return (
              <motion.button key={m.id} whileTap={{ scale: 0.92 }} onClick={() => setMats(on ? mats.filter((x) => x !== m.id) : [...mats, m.id])} aria-pressed={on}
                className={cx('relative flex flex-col items-center gap-1 rounded-2xl px-2 py-3 text-center ring-2 transition', on ? 'bg-navy text-white ring-navy shadow-card' : 'bg-white text-navy ring-transparent hover:ring-sky')}>
                <span className="text-3xl">{m.emoji}</span><span className="text-xs font-semibold sm:text-sm">{m.label}</span>
                <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-success text-white"><Check size={12} strokeWidth={3} /></motion.span>}</AnimatePresence>
              </motion.button>
            );
          })}
        </div>
        {mats.length > 0 && <button onClick={() => setMats([])} className="relative mt-3 text-sm font-semibold text-navy underline">ล้างวัสดุที่เลือก ({mats.length})</button>}
      </section>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input className="input !rounded-full !pl-10" placeholder="ค้นหากิจกรรม..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="ค้นหากิจกรรม" />
        </div>
        <Filters {...{ grade, setGrade, price, setPrice, multi, setMulti }} />
      </div>
      <p className="mb-3 text-sm text-slate-500">พบ {items.length} กิจกรรม{mats.length > 0 && ` ที่ใช้ ${mats.map(materialLabel).join(' + ')}`}</p>
      {items.length === 0 ? <EmptyState emoji="🧺" title="ยังไม่มีกิจกรรมที่ใช้วัสดุครบทุกอย่างที่เลือก" hint="ลองเลือกวัสดุให้น้อยลง หรือแชร์ไอเดียของคุณเองเป็นคนแรก!" /> : (
        <motion.ul layout className="grid gap-4 md:grid-cols-2">
          <AnimatePresence>
            {items.map((a) => {
              const c = db.users.find((u) => u.id === a.creator_id);
              return (
                <motion.li layout key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} whileHover={{ y: -4 }}
                  onClick={() => navigate(`/activity/${a.id}`)} className="group card flex cursor-pointer gap-4 overflow-hidden p-3 transition-shadow hover:shadow-lift">
                  <Cover a={a} className="h-28 w-28 shrink-0 rounded-xl sm:h-32 sm:w-36" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap gap-1">
                      <span className="tag !bg-navy !text-white">{categoryLabel(a.category_type)}</span>
                      {a.duration_minutes && <span className="tag !bg-peach/60"><Clock size={11} />{a.duration_minutes} นาที</span>}
                      {a.is_multigrade && <span className="tag !bg-success/15 !text-green-800"><Users size={11} />เหมาะกับห้องรวมหลายชั้น</span>}
                    </div>
                    <h3 className="line-clamp-2 font-body font-semibold text-navy">{a.title}</h3>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500"><Avatar user={c} size={18} />{c?.name} · {gradeLabel(a.grade_levels)}</p>
                    <div className="flex flex-wrap gap-1">{a.local_materials.map((m) => <span key={m} className={cx('tag', mats.includes(m) && '!bg-navy !text-white')}>{MATERIALS.find((x) => x.id === m)?.emoji} {materialLabel(m)}</span>)}</div>
                    <div className="mt-auto flex items-center justify-between"><PriceBadge a={a} /><BookmarkButton activityId={a.id} /></div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      )}
    </Page>
  );
}
