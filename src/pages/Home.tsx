import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Flame, Sparkles, Target } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { ActivityCard, CardGrid } from '../components/ActivityCard';
import { Page, SectionTitle } from '../components/ui';
import { CATEGORIES, gradeLabel, subjectLabel } from '../lib/labels';
import { popularity, published, recommended, trending } from '../lib/select';
import { cx } from '../lib/format';
import type { CategoryType } from '../types';

const BANNERS = [
  { title: 'ภารกิจสัปดาห์นี้มาแล้ว!', sub: 'เปิดหนังสือบนชั้น ทำภารกิจ รับเหรียญฟรีสะสมได้ไม่มีหมดอายุ', cta: 'ไปที่ชั้นหนังสือ', to: '#/missions', bg: 'linear-gradient(120deg,#1e3156 0%,#35538c 60%,#90c3ea 100%)', emoji: '📚' },
  { title: 'ค้นหากิจกรรมจากของที่มี', sub: 'ขวดพลาสติก ไม้ไผ่ ดินเหนียว... ติ๊กวัสดุแล้วเจอกิจกรรมทันที', cta: 'ลองค้นหา', to: '#/activities', bg: 'linear-gradient(120deg,#fbd7ce 0%,#f7b7a6 50%,#c8e0f8 100%)', emoji: '🧴', dark: true },
  { title: 'สอนห้องรวมหลายชั้นอย่างไรให้ปัง', sub: 'ร่วมแลกเปลี่ยนในพื้นที่ถาม-ตอบ เพื่อนครูกว่าร้อยท่านรออยู่', cta: 'ไปพื้นที่ถาม-ตอบ', to: '#/qa', bg: 'linear-gradient(120deg,#90c3ea 0%,#c8e0f8 55%,#d8f0ff 100%)', emoji: '💬', dark: true },
  { title: 'แชร์สื่อ สร้างรายได้', sub: 'อัปโหลดใบงานหรือกิจกรรมของคุณ ตั้งราคาเองได้ รับรายได้จากเหรียญเติม', cta: 'สร้างผลงาน', to: '#/my', bg: 'linear-gradient(120deg,#f59e0b 0%,#fbbf24 50%,#fde68a 100%)', emoji: '💡', dark: true },
];

function Carousel() {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const go = (n: number) => { setDir(n > i || (i === BANNERS.length - 1 && n === 0) ? 1 : -1); setI((n + BANNERS.length) % BANNERS.length); };
  useEffect(() => { if (paused) return; const t = setTimeout(() => go(i + 1), 5000); return () => clearTimeout(t); }); // eslint-disable-line react-hooks/exhaustive-deps
  const b = BANNERS[i];
  return (
    <section className="relative mx-auto max-w-6xl px-4 pt-6 sm:px-6" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel" aria-label="ข่าวสาร">
      <div className="relative aspect-[16/9] overflow-hidden rounded-[28px] shadow-lift sm:aspect-[16/6] lg:aspect-[16/5]">
        <AnimatePresence initial={false} custom={dir}>
          <motion.a key={i} href={b.to} custom={dir} className="absolute inset-0 flex items-center px-14 sm:px-20" style={{ background: b.bg }}
            initial={{ x: `${dir * 100}%`, opacity: 0.6 }} animate={{ x: 0, opacity: 1 }} exit={{ x: `${-dir * 100}%`, opacity: 0.6 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} onDragEnd={(_, info) => { if (info.offset.x < -60) go(i + 1); else if (info.offset.x > 60) go(i - 1); }}>
            <div className={cx('relative z-10 max-w-[60%] sm:max-w-[55%]', b.dark ? 'text-navy' : 'text-white')}>
              <p className="mb-1 font-head text-[11px] font-bold uppercase tracking-widest opacity-80 sm:text-xs">ข่าวสารครูลงมือ</p>
              <h2 className={cx('font-head text-xl font-extrabold leading-tight sm:text-3xl lg:text-4xl', b.dark ? 'text-navy' : 'text-white')}>{b.title}</h2>
              <p className="mt-2 hidden text-sm opacity-90 sm:block sm:text-base">{b.sub}</p>
              <span className={cx('mt-3 inline-flex rounded-full px-4 py-2 font-head text-xs font-bold sm:mt-5 sm:text-sm', b.dark ? 'bg-navy text-white' : 'bg-white text-navy')}>{b.cta} →</span>
            </div>
            <span className="absolute right-[6%] top-1/2 -translate-y-1/2 select-none text-[22vw] drop-shadow-xl sm:text-[150px] lg:text-[180px]">{b.emoji}</span>
            <span className="absolute -bottom-16 -right-10 h-60 w-60 rounded-full bg-white/15" />
          </motion.a>
        </AnimatePresence>
        <button onClick={() => go(i - 1)} aria-label="ก่อนหน้า" className="absolute left-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-navy shadow transition hover:scale-110 hover:bg-white"><ChevronLeft size={18} /></button>
        <button onClick={() => go(i + 1)} aria-label="ถัดไป" className="absolute right-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-navy shadow transition hover:scale-110 hover:bg-white"><ChevronRight size={18} /></button>
        <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
          {BANNERS.map((_, n) => <button key={n} onClick={() => go(n)} aria-label={`สไลด์ ${n + 1}`} aria-current={n === i} className={cx('h-2 rounded-full transition-all duration-300', n === i ? 'w-6 bg-white' : 'w-2 bg-white/50')} />)}
        </div>
      </div>
    </section>
  );
}

function PopularTabs() {
  const { db } = useApp();
  const [cat, setCat] = useState<CategoryType>('worksheet');
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (touched) return;
    const t = setTimeout(() => setCat((c) => CATEGORIES[(CATEGORIES.findIndex((x) => x.id === c) + 1) % 3].id), 6000);
    return () => clearTimeout(t);
  }, [cat, touched]);
  if (!db) return null;
  const items = published(db).filter((a) => a.category_type === cat).sort((a, b) => popularity(db, b) - popularity(db, a)).slice(0, 5);
  return (
    <section>
      <SectionTitle sub="คัดจากยอดบันทึก รีวิว และการนำไปใช้จริง"><span className="inline-flex items-center gap-2"><Flame className="text-orange-500" />สื่อยอดนิยมที่สุด</span></SectionTitle>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1 scrollbar-none" role="tablist">
        {CATEGORIES.map((c, n) => (
          <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => { setCat(c.id); setTouched(true); }}
            className={cx('relative whitespace-nowrap rounded-full px-4 py-2 font-head text-sm font-bold transition-colors', cat === c.id ? 'text-white' : 'bg-ice text-navy hover:bg-soft')}>
            {cat === c.id && <motion.span layoutId="pop-tab" className="absolute inset-0 rounded-full bg-navy" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span className="relative">{n + 1}. {c.label}</span>
            {cat === c.id && !touched && <motion.span key={cat} className="absolute bottom-1 left-4 right-4 h-0.5 origin-left rounded bg-white/60" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 6, ease: 'linear' }} />}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={cat} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.3 }}
          className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-3 pt-1 scrollbar-none sm:gap-5">
          {items.map((a) => <div key={a.id} className="w-[47%] shrink-0 snap-start sm:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-3.75rem)/4)]"><ActivityCard a={a} compact /></div>)}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

export function HomePage() {
  const { db, me } = useApp();
  const [view, setView] = useState<'trend' | 'new'>('trend');
  if (!db) return null;
  const trend = trending(db).slice(0, 6);
  const fresh = [...published(db)].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);
  const rec = recommended(db, me).slice(0, 6);
  return (
    <>
      <Carousel />
      <Page className="!pt-0 !pb-16">
        <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.1 }}
          className="relative mt-6 space-y-14 rounded-[32px] bg-white px-4 pb-10 pt-8 shadow-lift sm:mt-8 sm:px-8 sm:pt-9 lg:px-10">
          <span className="absolute left-1/2 top-3 h-1.5 w-12 -translate-x-1/2 rounded-full bg-navy/10" />
          <PopularTabs />
          <section>
            <SectionTitle sub="อัปเดตล่าสุดจากเพื่อนครูทั่วประเทศ" right={
              <div className="flex rounded-full bg-ice p-1">
                {(['trend', 'new'] as const).map((k) => (
                  <button key={k} onClick={() => setView(k)} className={cx('relative rounded-full px-3 py-1.5 font-head text-xs font-bold', view === k ? 'text-white' : 'text-navy')}>
                    {view === k && <motion.span layoutId="tn" className="absolute inset-0 rounded-full bg-navy" />}<span className="relative">{k === 'trend' ? 'กำลังมาแรง' : 'มาใหม่'}</span>
                  </button>
                ))}
              </div>
            }><span className="inline-flex items-center gap-2"><Sparkles className="text-gold" />กิจกรรมมาใหม่ / กำลังมาแรง</span></SectionTitle>
            <AnimatePresence mode="wait">
              <motion.div key={view} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
                <CardGrid items={view === 'trend' ? trend : fresh} />
              </motion.div>
            </AnimatePresence>
          </section>
          <section>
            <SectionTitle sub={me && me.target_grades.length ? `ตามเป้าหมาย: ${gradeLabel(me.target_grades)} · ${me.target_subjects.map(subjectLabel).join(', ')}` : 'เข้าสู่ระบบและตั้งเป้าหมาย เพื่อรับคำแนะนำที่ตรงใจ'}>
              <span className="inline-flex items-center gap-2"><Target className="text-rose-400" />แนะนำสำหรับคุณ</span>
            </SectionTitle>
            <CardGrid items={rec} />
          </section>
        </motion.div>
      </Page>
    </>
  );
}
