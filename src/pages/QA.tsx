import { useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { ArrowLeft, Award, ChevronUp, Flag, MessageCircle, Pin, Plus, Send } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { dataService } from '../services/dataService';
import { Avatar, EmptyState, Modal, Page, SectionTitle } from '../components/ui';
import { QA_CATEGORIES, SUBJECTS, qaCategoryLabel, subjectLabel } from '../lib/labels';
import { cx, timeAgo } from '../lib/format';
import { navigate } from '../store/router';
import type { Grade, QACategory, QAPost, Subject } from '../types';

function VoteButton({ post }: { post: QAPost }) {
  const { db, me, run, requireLogin } = useApp();
  const controls = useAnimationControls();
  const voted = !!me && !!db?.qa_votes.some((v) => v.user_id === me.id && v.post_id === post.id);
  return (
    <motion.button animate={controls} aria-pressed={voted} aria-label="โหวตว่ามีประโยชน์"
      onClick={() => { if (!requireLogin()) return; controls.start({ scale: [1, 1.3, 0.92, 1.05, 1], transition: { duration: 0.4 } }); run(() => dataService.toggleVote(me!.id, post.id)); }}
      className={cx('flex w-12 flex-col items-center rounded-2xl py-1.5 font-head text-sm font-bold ring-1 transition-colors', voted ? 'bg-navy text-white ring-navy' : 'bg-white text-navy ring-navy/10 hover:bg-ice')}>
      <ChevronUp size={18} strokeWidth={3} />{post.upvotes_count}
    </motion.button>
  );
}

function NewQuestionModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me, run } = useApp();
  const [f, setF] = useState({ title: '', body: '', category: 'multigrade' as QACategory, subjects: [] as Subject[], grades: [] as Grade[] });
  const submit = async () => {
    const p = await run(() => dataService.createQuestion(me!.id, f), 'ตั้งกระทู้แล้ว');
    if (p) { onClose(); setF({ title: '', body: '', category: 'multigrade', subjects: [], grades: [] }); navigate(`/qa/${p.id}`); }
  };
  return (
    <Modal open={open} onClose={onClose} title="ตั้งคำถามใหม่" footer={<div className="flex justify-end gap-2"><button className="btn-ghost" onClick={onClose}>ยกเลิก</button><button className="btn-primary" disabled={f.title.trim().length < 8} onClick={submit}>โพสต์คำถาม</button></div>}>
      <div className="space-y-4">
        <div><label className="label" htmlFor="q-title">หัวข้อคำถาม</label><input id="q-title" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="สั้น กระชับ ให้เพื่อนครูเข้าใจทันที" /></div>
        <div><label className="label" htmlFor="q-body">รายละเอียด</label><textarea id="q-body" className="input min-h-28" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="เล่าบริบทห้องเรียน จำนวนเด็ก ชั้นที่สอน..." /></div>
        <div><span className="label">หมวดหมู่</span><div className="flex flex-wrap gap-2">{QA_CATEGORIES.map((c) => <button key={c.id} onClick={() => setF({ ...f, category: c.id })} className={f.category === c.id ? 'chip-on' : 'chip-off'}>{c.label}</button>)}</div></div>
        <div><span className="label">แท็กวิชา</span><div className="flex flex-wrap gap-2">{SUBJECTS.map((s) => <button key={s.id} onClick={() => setF({ ...f, subjects: f.subjects.includes(s.id) ? f.subjects.filter((x) => x !== s.id) : [...f.subjects, s.id] })} className={cx(f.subjects.includes(s.id) ? 'chip-on' : 'chip-off', '!py-1 !text-xs')}>{s.label}</button>)}</div></div>
        <div><span className="label">ชั้น</span><div className="flex flex-wrap gap-2">{([1, 2, 3, 4, 5, 6] as Grade[]).map((g) => <button key={g} onClick={() => setF({ ...f, grades: f.grades.includes(g) ? f.grades.filter((x) => x !== g) : [...f.grades, g] })} className={cx(f.grades.includes(g) ? 'chip-on' : 'chip-off', '!py-1 !text-xs')}>ป.{g}</button>)}</div></div>
      </div>
    </Modal>
  );
}

export function QAListPage() {
  const { db, requireLogin } = useApp();
  const [cat, setCat] = useState<QACategory | 'all'>('all');
  const [open, setOpen] = useState(false);
  if (!db) return null;
  const threads = db.qa_posts.filter((p) => !p.parent_id && (cat === 'all' || p.category === cat)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <Page>
      <SectionTitle sub="ถามได้ทุกเรื่องการสอน เพื่อนครูช่วยตอบ" right={<button className="btn-primary" onClick={() => requireLogin() && setOpen(true)}><Plus size={16} />ตั้งคำถามใหม่</button>}>พื้นที่ถาม-ตอบ</SectionTitle>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 scrollbar-none">
        {[{ id: 'all' as const, label: 'ทั้งหมด' }, ...QA_CATEGORIES].map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={cx('relative whitespace-nowrap rounded-full px-4 py-2 font-head text-sm font-bold', cat === c.id ? 'text-white' : 'bg-white/80 text-navy ring-1 ring-navy/10')}>
            {cat === c.id && <motion.span layoutId="qa-cat" className="absolute inset-0 rounded-full bg-navy" />}<span className="relative">{c.label}</span>
          </button>
        ))}
      </div>
      <motion.ul layout className="space-y-3">
        <AnimatePresence mode="popLayout">
          {threads.map((t) => {
            const answers = db.qa_posts.filter((p) => p.parent_id === t.id);
            const hasBest = answers.some((x) => x.is_best_answer);
            const author = db.users.find((u) => u.id === t.author_id);
            return (
              <motion.li layout key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} whileHover={{ y: -3 }}
                onClick={() => navigate(`/qa/${t.id}`)} className="card cursor-pointer p-4 transition-shadow hover:shadow-lift sm:p-5">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className="tag !bg-navy !text-white">{qaCategoryLabel(t.category)}</span>
                  {t.subjects?.map((s) => <span key={s} className="tag">{subjectLabel(s)}</span>)}
                  {!!t.grade_levels?.length && <span className="tag">{t.grade_levels.map((g) => `ป.${g}`).join(' ')}</span>}
                  {hasBest && <span className="tag !bg-success/15 !text-green-800"><Award size={12} />มีคำตอบแนะนำ</span>}
                </div>
                <h3 className="font-body text-lg font-semibold text-navy">{t.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{t.body_text}</p>
                <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5"><Avatar user={author} size={20} />{author?.name}</span>
                  <span>{timeAgo(t.created_at)}</span>
                  <span className="ml-auto flex items-center gap-1 font-semibold text-navy"><MessageCircle size={14} />{answers.length} คำตอบ</span>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </motion.ul>
      {threads.length === 0 && <EmptyState emoji="💬" title="ยังไม่มีกระทู้ในหมวดนี้" />}
      <NewQuestionModal open={open} onClose={() => setOpen(false)} />
    </Page>
  );
}

export function QAThreadPage({ id }: { id: string }) {
  const { db, me, run, requireLogin, openReport } = useApp();
  const [reply, setReply] = useState('');
  if (!db) return null;
  const t = db.qa_posts.find((p) => p.id === id && !p.parent_id);
  if (!t) return <Page><EmptyState emoji="🔎" title="ไม่พบกระทู้" action={<a className="btn-primary" href="#/qa">กลับพื้นที่ถาม-ตอบ</a>} /></Page>;
  const author = db.users.find((u) => u.id === t.author_id);
  const answers = db.qa_posts.filter((p) => p.parent_id === t.id).sort((a, b) => Number(b.is_best_answer) - Number(a.is_best_answer) || b.upvotes_count - a.upvotes_count || a.created_at.localeCompare(b.created_at));
  const canPin = me && (me.id === t.author_id || me.role === 'admin');
  const send = async () => { if (!requireLogin()) return; const r = await run(() => dataService.answer(me!.id, t.id, reply), 'ส่งคำตอบแล้ว ขอบคุณที่ช่วยเพื่อนครู'); if (r) setReply(''); };
  return (
    <Page className="max-w-3xl">
      <a href="#/qa" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-navy hover:underline"><ArrowLeft size={16} />พื้นที่ถาม-ตอบ</a>
      <article className="card p-5 sm:p-6">
        <div className="mb-2 flex flex-wrap gap-1.5"><span className="tag !bg-navy !text-white">{qaCategoryLabel(t.category)}</span>{t.subjects?.map((s) => <span key={s} className="tag">{subjectLabel(s)}</span>)}</div>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="mt-1 flex items-center gap-2 text-sm text-slate-500"><Avatar user={author} size={22} />{author?.name} · {author?.school_name} · {timeAgo(t.created_at)}</p>
        <p className="mt-4 whitespace-pre-line leading-relaxed text-slate-700">{t.body_text}</p>
      </article>
      <h2 className="mb-3 mt-8 text-lg font-bold">{answers.length} คำตอบ</h2>
      <motion.ul layout className="space-y-3">
        <AnimatePresence>
          {answers.map((a) => {
            const u = db.users.find((x) => x.id === a.author_id);
            return (
              <motion.li layout key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                className={cx('card flex gap-3 p-4', a.is_best_answer && 'bg-gradient-to-br from-white to-green-50 ring-2 ring-success/50')}>
                <VoteButton post={a} />
                <div className="min-w-0 flex-1">
                  {a.is_best_answer && <p className="mb-1 inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-0.5 text-xs font-bold text-white"><Award size={12} />คำตอบแนะนำ (Best Answer)</p>}
                  <p className="flex items-center gap-2 text-sm"><Avatar user={u} size={22} /><b className="text-navy">{u?.name}</b><span className="text-xs text-slate-400">{timeAgo(a.created_at)}</span></p>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{a.body_text}</p>
                  <div className="mt-2 flex gap-3 text-xs">
                    {canPin && <button onClick={() => run(() => dataService.markBestAnswer(me!.id, a.id), a.is_best_answer ? 'เลิกปักหมุดแล้ว' : 'ปักหมุดเป็นคำตอบแนะนำแล้ว')} className="inline-flex items-center gap-1 font-semibold text-navy hover:underline"><Pin size={13} />{a.is_best_answer ? 'เลิกปักหมุด' : 'ปักหมุด Best Answer'}</button>}
                    {me && me.id !== a.author_id && <button onClick={() => openReport({ type: 'qa', id: a.id, allowRefund: false })} className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-500"><Flag size={12} />รายงาน</button>}
                  </div>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </motion.ul>
      <div className="card mt-6 p-4">
        <label className="label" htmlFor="reply">ตอบกลับ</label>
        <textarea id="reply" className="input min-h-24" placeholder={me ? 'แบ่งปันประสบการณ์หรือคำแนะนำของคุณ...' : 'เข้าสู่ระบบเพื่อตอบกลับ'} value={reply} onChange={(e) => setReply(e.target.value)} onFocus={() => requireLogin()} />
        <div className="mt-2 flex justify-end"><button className="btn-primary" disabled={reply.trim().length < 5} onClick={send}><Send size={15} />ส่งคำตอบ</button></div>
      </div>
    </Page>
  );
}
