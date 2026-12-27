import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { Check, CheckCircle2, History, Lock, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { dataService, getMissionProgress, type MissionProgress } from '../services/dataService';
import { Avatar, CoinIcon, EmptyState, Page, Stars } from '../components/ui';
import { formatWeekRangeTh } from '../lib/week';
import { cx, timeAgo } from '../lib/format';
import { navigate } from '../store/router';
import type { MissionKind } from '../types';

const BOOK_COLORS = ['#2f6f9f', '#e07a5f', '#3d8b6e', '#8e6bbf', '#d4a017', '#1e3156'];
const BOOK_HEIGHTS = [168, 190, 176, 196, 172, 184];
const ACTION: Record<MissionKind, { label: string; to?: string }> = {
  review: { label: 'ไปรีวิวกิจกรรม →' },
  share_idea: { label: 'ไปแชร์ไอเดียสื่อ →', to: '/my?tab=studio' },
  answer_qa: { label: 'ไปตอบกระทู้ Q&A →', to: '/qa' },
  ask_qa: { label: 'ไปตั้งคำถาม →', to: '/qa' },
  bookmark: { label: 'ไปบันทึกกิจกรรม →', to: '/activities' },
  unlock: { label: 'ไปเลือกสื่อ →', to: '/media' },
};
const spring = { type: 'spring', stiffness: 260, damping: 30 } as const;

function Book({ p, i, onOpen }: { p: MissionProgress; i: number; onOpen: () => void }) {
  const color = BOOK_COLORS[i % BOOK_COLORS.length];
  return (
    <motion.button
      layoutId={`book-${p.mission.id}`}
      onClick={onOpen}
      aria-label={`ภารกิจ: ${p.mission.title} รางวัล ${p.mission.reward_free_coins} เหรียญฟรี${p.claimed ? ' (รับแล้ว)' : p.done ? ' (สำเร็จ รอรับเหรียญ)' : ''}`}
      whileHover={{ y: -14, scale: 1.04, rotate: -1.5, boxShadow: '0 22px 22px -10px rgba(0,0,0,.45)' }}
      whileTap={{ scale: 0.97 }}
      transition={spring}
      className="book-spine-lines relative flex shrink-0 flex-col items-center justify-between rounded-[6px_8px_4px_4px] pb-3 pt-4 text-white"
      style={{ background: `linear-gradient(90deg, ${color} 0%, ${color} 80%, rgba(0,0,0,.25) 100%)`, backgroundColor: color, width: 'clamp(34px, 7.5vw, 62px)', height: `clamp(${BOOK_HEIGHTS[i] * 0.62}px, ${BOOK_HEIGHTS[i] / 10}vw, ${BOOK_HEIGHTS[i]}px)`, boxShadow: '0 8px 10px -6px rgba(0,0,0,.4)' }}
    >
      <span className="absolute inset-y-0 left-0 w-1.5 rounded-l bg-black/15" />
      <span className="writing-vertical hidden max-h-[60%] overflow-hidden text-ellipsis font-head text-[11px] font-bold tracking-wide sm:block" style={{ writingMode: 'vertical-rl' }}>{p.mission.title}</span>
      <AnimatePresence mode="wait" initial={false}>
        {p.claimed ? (
          <motion.span key="check" initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} exit={{ rotateY: -90 }} transition={{ duration: 0.35 }} className="grid h-7 w-7 place-items-center rounded-full bg-success ring-2 ring-white sm:h-9 sm:w-9"><Check size={18} strokeWidth={3.5} /></motion.span>
        ) : (
          <motion.span key="coin" initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} exit={{ rotateY: -90 }} transition={{ duration: 0.35 }}
            className={cx('grid h-7 w-7 place-items-center rounded-full font-head text-sm font-extrabold ring-2 ring-white sm:h-9 sm:w-9 sm:text-base', p.done ? 'animate-bounce bg-success text-white' : 'bg-white text-slate-600')}>
            {p.mission.reward_free_coins}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

function DecoBook({ color, tilt, h }: { color: string; tilt: number; h: number }) {
  return (
    <div aria-hidden className="book-spine-lines shrink-0 rounded-[6px_8px_4px_4px]"
      style={{ background: color, width: 'clamp(30px, 6.5vw, 54px)', height: `clamp(${h * 0.62}px, ${h / 10}vw, ${h}px)`, transform: `rotate(${tilt}deg)`, transformOrigin: tilt > 0 ? 'bottom left' : 'bottom right', boxShadow: '0 8px 10px -6px rgba(0,0,0,.35)', margin: '0 clamp(4px,1.6vw,14px)' }} />
  );
}

function MissionCard({ p, index, onClose, closeSignal }: { p: MissionProgress; index: number; onClose: (after?: () => void) => void; closeSignal: number }) {
  const { db, me, run, flyCoins, openReviewForm, weekId } = useApp();
  const cover = useAnimationControls();
  const [opened, setOpened] = useState(false);
  const claimRef = useRef<HTMLButtonElement>(null);
  const color = BOOK_COLORS[index % BOOK_COLORS.length];
  useEffect(() => {
    // book flies to centre (layout), then cover unfolds in 3D
    const t = setTimeout(async () => { await cover.start({ rotateY: -178, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }); setOpened(true); }, 380);
    return () => clearTimeout(t);
  }, [cover]);
  const close = async (after?: () => void) => {
    setOpened(false);
    await cover.start({ rotateY: 0, transition: { duration: 0.42, ease: [0.4, 0, 0.2, 1] } });
    onClose(after);
  };
  const firstSignal = useRef(closeSignal);
  useEffect(() => { if (closeSignal !== firstSignal.current) close(); }, [closeSignal]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  if (!db || !me) return null;
  const m = p.mission;
  const history = m.kind === 'review'
    ? db.reviews.filter((r) => r.user_id === me.id && r.week_id === weekId).map((r) => ({ id: r.id, title: db.activities.find((a) => a.id === r.activity_id)?.title ?? '', at: r.created_at, rating: r.rating }))
    : db.mission_events.filter((e) => e.user_id === me.id && e.week_id === weekId && e.kind === m.kind).map((e) => ({ id: e.id, title: db.activities.find((a) => a.id === e.reference_id)?.title ?? db.qa_posts.find((q) => q.id === e.reference_id)?.title ?? db.qa_posts.find((q) => q.id === e.reference_id)?.body_text.slice(0, 50) ?? 'กิจกรรม', at: e.created_at, rating: 0 }));
  const pct = Math.round((p.count / m.target_count) * 100);

  const claim = async () => {
    const rect = claimRef.current?.getBoundingClientRect();
    const got = await run(() => dataService.claimMission(me.id, m.id), (n) => `รับ ${n} เหรียญฟรีแล้ว! 🎉`);
    if (got && rect) { flyCoins(rect, got); setTimeout(() => close(), 900); }
  };
  const act = () => {
    const a = ACTION[m.kind];
    if (m.kind === 'review') close(() => openReviewForm({ missionId: m.id }));
    else close(() => navigate(a.to!));
  };

  return (
    <motion.div layoutId={`book-${m.id}`} transition={spring} role="dialog" aria-modal="true" aria-labelledby="mission-title"
      className="relative z-10 w-[min(92vw,440px)] rounded-[22px] bg-white shadow-[0_30px_60px_-15px_rgba(30,49,86,.55)]" style={{ perspective: 1400 }}>
      {/* page content */}
      <div className="relative overflow-hidden rounded-[22px] p-6 pt-14">
        <div className="absolute inset-y-0 left-0 w-3" style={{ background: color }} />
        {/* coin ribbon top-left */}
        <div className="absolute left-0 top-4 flex items-center gap-1.5 rounded-r-full py-1.5 pl-5 pr-4 font-head text-sm font-extrabold text-white shadow-md" style={{ background: p.claimed ? '#22c55e' : color }}>
          <CoinIcon type="free" size={14} />+{m.reward_free_coins} เหรียญฟรี
        </div>
        <button onClick={() => close()} aria-label="ปิด" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-ice text-navy transition hover:rotate-90 hover:bg-soft"><X size={18} /></button>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: opened ? 1 : 0 }} transition={{ duration: 0.25 }}>
          <p className="font-head text-xs font-bold uppercase tracking-wider text-slate-400">ภารกิจเล่มที่ {index + 1} · {m.week_id}</p>
          <h2 id="mission-title" className="mt-1 text-2xl font-extrabold">{m.title}</h2>
          <p className="mt-2 text-sm text-slate-600">{m.description}</p>
          <p className="mt-1 text-sm font-semibold text-navy">เงื่อนไข: ทำให้ครบ {m.target_count} ครั้งภายในสัปดาห์นี้</p>
          <div className="mt-5">
            <div className="mb-1 flex justify-between text-sm"><span className="font-semibold text-navy">ความคืบหน้า</span><span className={cx('font-head font-bold', p.done ? 'text-green-600' : 'text-navy')}>{p.count}/{m.target_count}</span></div>
            <div className="h-3 overflow-hidden rounded-full bg-ice">
              <motion.div className={cx('h-full rounded-full', p.done ? 'bg-success' : 'bg-navy')} initial={{ width: 0 }} animate={{ width: opened ? `${pct}%` : 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.1 }} />
            </div>
          </div>
          <div className="mt-5">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-navy"><History size={14} />{m.kind === 'review' ? 'ประวัติการรีวิวในภารกิจนี้' : 'ประวัติในภารกิจนี้'}</p>
            {history.length === 0 ? <p className="rounded-xl bg-ice/50 px-3 py-3 text-center text-sm text-slate-500">ยังไม่มีรายการในสัปดาห์นี้</p> : (
              <ul className="max-h-36 space-y-1.5 overflow-y-auto">{history.map((h) => (
                <li key={h.id} className="flex items-center gap-2 rounded-xl bg-ice/50 px-3 py-2 text-sm"><CheckCircle2 size={14} className="shrink-0 text-success" /><span className="flex-1 truncate">{h.title}</span>{h.rating > 0 && <Stars value={h.rating} size={11} />}<span className="text-xs text-slate-400">{timeAgo(h.at)}</span></li>
              ))}</ul>
            )}
          </div>
          <div className="mt-6">
            {p.claimed ? (
              <p className="flex items-center justify-center gap-2 rounded-full bg-success/10 py-3 font-head font-bold text-green-700"><Check size={18} />รับเหรียญภารกิจนี้แล้ว</p>
            ) : p.done ? (
              <>
                <motion.p initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="mb-2 text-center font-head font-extrabold text-green-600">ภารกิจสำเร็จแล้ว!</motion.p>
                <motion.button ref={claimRef} onClick={claim} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} animate={{ boxShadow: ['0 0 0 0 rgba(34,197,94,.5)', '0 0 0 14px rgba(34,197,94,0)'] }} transition={{ repeat: Infinity, duration: 1.4 }}
                  className="btn-green w-full py-3.5 text-base">กดเพื่อรับเหรียญภารกิจ</motion.button>
              </>
            ) : (
              <button onClick={act} className="btn-primary w-full py-3.5 text-base">{ACTION[m.kind].label}</button>
            )}
          </div>
        </motion.div>
      </div>
      {/* book cover that unfolds (3D flip) */}
      <motion.div animate={cover} initial={{ rotateY: 0 }} style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d', background: `linear-gradient(135deg, ${color}, ${color}dd)` }}
        className="pointer-events-none absolute inset-0 rounded-[22px] backface-hidden">
        <div className="flex h-full flex-col items-center justify-center p-8 text-center text-white">
          <div className="rounded-2xl border-2 border-white/40 px-6 py-8">
            <p className="font-head text-xs font-bold uppercase tracking-[0.3em] opacity-80">ภารกิจ</p>
            <p className="mt-2 font-head text-2xl font-extrabold">{m.title}</p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 font-head text-sm font-bold"><CoinIcon type="free" size={14} />{m.reward_free_coins}</p>
          </div>
        </div>
        <div className="absolute inset-y-0 left-0 w-4 rounded-l-[22px] bg-black/20" />
      </motion.div>
    </motion.div>
  );
}

export function MissionsPage() {
  const { db, me, weekId, setAuthOpen } = useApp();
  const [openId, setOpenId] = useState<string | null>(null);
  const [closeSignal, setCloseSignal] = useState(0);
  if (!db) return null;
  if (!me) return <Page><EmptyState emoji="📚" title="เข้าสู่ระบบเพื่อเปิดชั้นหนังสือภารกิจ" hint="ทำภารกิจรายสัปดาห์ สะสมเหรียญฟรีไว้ปลดล็อกสื่อ" action={<button className="btn-primary" onClick={() => setAuthOpen(true)}>เข้าสู่ระบบ</button>} /></Page>;
  const progress = getMissionProgress(db, me.id, weekId);
  const total = progress.reduce((s, p) => s + p.mission.reward_free_coins, 0);
  const got = progress.filter((p) => p.claimed).reduce((s, p) => s + p.mission.reward_free_coins, 0);
  const openP = progress.find((p) => p.mission.id === openId);
  const openIdx = progress.findIndex((p) => p.mission.id === openId);
  const past = Object.entries(db.mission_claims.filter((c) => c.user_id === me.id && c.week_id !== weekId).reduce<Record<string, number>>((acc, c) => {
    const m = db.weekly_missions.find((x) => x.id === c.mission_id); acc[c.week_id] = (acc[c.week_id] ?? 0) + (m?.reward_free_coins ?? 0); return acc;
  }, {})).sort((a, b) => b[0].localeCompare(a[0]));
  const left = progress.slice(0, 3);
  const right = progress.slice(3);

  return (
    <div className="min-h-[calc(100vh-4rem)]" style={{ background: 'linear-gradient(180deg, #d8f0ff 0%, #c8e0f8 50%, #90c3ea 100%)' }}>
      <Page>
        <div className="mb-8 text-center">
          <p className="font-head text-sm font-semibold text-navy/60">{weekId} · {formatWeekRangeTh()} (เวลาไทย)</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">ภารกิจประจำสัปดาห์</h1>
          <p className="mt-2 text-slate-600">ทำภารกิจ รับเหรียญฟรี สะสมข้ามสัปดาห์ได้ ไม่มีวันหมดอายุ</p>
          <div className="mx-auto mt-4 max-w-sm">
            <div className="mb-1 flex justify-between text-sm font-semibold text-navy"><span>เก็บแล้ว</span><span className="inline-flex items-center gap-1"><CoinIcon type="free" size={12} />{got}/{total}</span></div>
            <div className="h-3 overflow-hidden rounded-full bg-white/70 ring-1 ring-navy/10"><motion.div className="h-full rounded-full bg-success" initial={{ width: 0 }} animate={{ width: `${total ? (got / total) * 100 : 0}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} /></div>
          </div>
        </div>

        {/* Bookshelf */}
        <div className="relative mx-auto max-w-3xl">
          <div className="relative rounded-t-2xl px-3 pt-8 sm:px-8" style={{ background: 'linear-gradient(180deg, rgba(125,83,44,.0) 0%, rgba(125,83,44,.12) 100%)' }}>
            <div className="flex items-end justify-center gap-[clamp(4px,1.2vw,12px)]">
              {left.map((p, i) => openId === p.mission.id ? <div key={p.mission.id} style={{ width: 'clamp(34px, 7.5vw, 62px)' }} /> : <Book key={p.mission.id} p={p} i={i} onOpen={() => setOpenId(p.mission.id)} />)}
              <DecoBook color="#c0392b" tilt={-12} h={170} />
              <DecoBook color="#2c5aa0" tilt={10} h={160} />
              {right.map((p, i) => openId === p.mission.id ? <div key={p.mission.id} style={{ width: 'clamp(34px, 7.5vw, 62px)' }} /> : <Book key={p.mission.id} p={p} i={i + 3} onOpen={() => setOpenId(p.mission.id)} />)}
            </div>
          </div>
          <div className="wood relative z-[1] flex h-12 items-center justify-center rounded-md shadow-[0_14px_20px_-8px_rgba(60,35,10,.55)] sm:h-14">
            <span className="rounded-full bg-black/15 px-4 py-1 font-head text-sm font-semibold text-amber-50 sm:text-base">แตะที่หนังสือเพื่อดูภารกิจ</span>
          </div>
          <div className="mx-6 h-3 rounded-b-lg bg-[#6b4423] opacity-80" />
        </div>

        {/* quick legend list */}
        <ul className="mx-auto mt-10 grid max-w-3xl gap-2 sm:grid-cols-2">
          {progress.map((p, i) => (
            <li key={p.mission.id}>
              <button onClick={() => setOpenId(p.mission.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white/80 px-4 py-3 text-left ring-1 ring-navy/5 transition hover:bg-white hover:shadow-card">
                <span className="h-8 w-2 rounded-full" style={{ background: BOOK_COLORS[i] }} />
                <span className="flex-1"><span className="block text-sm font-semibold text-navy">{p.mission.title}</span><span className="text-xs text-slate-500">{p.count}/{p.mission.target_count}</span></span>
                {p.claimed ? <span className="grid h-7 w-7 place-items-center rounded-full bg-success text-white"><Check size={15} strokeWidth={3} /></span> : p.done ? <span className="rounded-full bg-success px-2 py-0.5 text-xs font-bold text-white">รับเหรียญ</span> : <span className="inline-flex items-center gap-1 font-head text-sm font-bold text-slate-500"><CoinIcon type="free" size={12} />{p.mission.reward_free_coins}</span>}
              </button>
            </li>
          ))}
        </ul>

        <section className="mx-auto mt-10 max-w-3xl">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><History size={18} />ประวัติภารกิจสัปดาห์ก่อน ๆ</h2>
          {past.length === 0 ? <p className="rounded-2xl bg-white/60 px-4 py-3 text-sm text-slate-500"><Lock size={13} className="mr-1 inline" />ประวัติแยกตามรหัสสัปดาห์จะถูกเก็บไว้ที่นี่ (ไม่ลบ ไม่ริบเหรียญ) เมื่อเข้าสู่สัปดาห์ใหม่</p> : (
            <ul className="flex flex-wrap gap-2">{past.map(([w, c]) => <li key={w} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-navy">{w}: +{c} เหรียญฟรี</li>)}</ul>
          )}
          <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><Avatar user={me} size={18} />เหรียญฟรีของคุณตอนนี้ {me.free_coins_balance} เหรียญ</p>
        </section>
      </Page>

      {/* Book-open overlay */}
      <AnimatePresence>
        {openP && (
          <motion.div key="backdrop" className="fixed inset-0 z-[65] bg-navy/50 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={() => setCloseSignal((n) => n + 1)} />
        )}
      </AnimatePresence>
      {openP && (
        <div className="pointer-events-none fixed inset-0 z-[66] grid place-items-center p-4">
          <div className="pointer-events-auto">
            <MissionCard key={openP.mission.id} p={openP} index={openIdx} closeSignal={closeSignal} onClose={(after) => { setOpenId(null); if (after) setTimeout(after, 450); }} />
          </div>
        </div>
      )}
    </div>
  );
}

