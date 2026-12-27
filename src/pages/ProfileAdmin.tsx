import { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Ban, ExternalLink, FileSearch, BarChart3, CheckCircle2, Coins, Eye, EyeOff, Flag, RotateCcw, School, Undo2, UserCheck, UserPlus, Users, Wallet, XCircle } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { activityStats, creatorEarningsBalance, dataService } from '../services/dataService';
import { CardGrid } from '../components/ActivityCard';
import { Avatar, CoinIcon, Cover, EmptyState, Modal, Page, PriceBadge, SectionTitle, Stars } from '../components/ui';
import { FILE_LABEL, ROLE_LABEL, categoryLabel, gradeLabel, qaCategoryLabel, subjectLabel } from '../lib/labels';
import { cx, formatDateTh, timeAgo } from '../lib/format';
import type { CoinTransaction, DB, User } from '../types';

const TX_LABEL: Record<CoinTransaction['transaction_type'], string> = {
  topup: 'เติมเหรียญ', unlock: 'ปลดล็อกสื่อ', mission_reward: 'รางวัลภารกิจ', creator_earning: 'รายได้ครีเอเตอร์', refund: 'คืนเหรียญ', payout: 'ถอนเงิน',
  demo_grant: 'เหรียญทดสอบ', signup_bonus: 'โบนัสสมาชิกใหม่', earning_reversal: 'หักรายได้ (คืนเหรียญ)', payout_reversal: 'คืนยอดถอนเงิน',
};

function badges(db: DB, u: User) {
  const acts = db.activities.filter((a) => a.creator_id === u.id && a.status === 'published');
  const out: { label: string; emoji: string; desc: string }[] = [];
  if (acts.filter((a) => a.local_materials.length > 0).length >= 2) out.push({ label: 'ครูนักประดิษฐ์วัสดุท้องถิ่น', emoji: '🧪', desc: 'มีผลงานใช้วัสดุท้องถิ่นตั้งแต่ 2 ชิ้น' });
  if (acts.filter((a) => a.is_multigrade).length >= 2) out.push({ label: 'ผู้เชี่ยวชาญห้องรวมชั้น', emoji: '👫', desc: 'ผลงานเหมาะกับห้องรวมหลายชั้น' });
  if (db.reviews.filter((r) => r.user_id === u.id).length >= 2) out.push({ label: 'นักรีวิวตัวจริง', emoji: '⭐', desc: 'รีวิวกิจกรรมที่สอนจริง' });
  if (db.qa_posts.filter((p) => p.author_id === u.id && p.is_best_answer).length >= 1) out.push({ label: 'ผู้ให้คำตอบแนะนำ', emoji: '🏅', desc: 'มีคำตอบถูกปักหมุด Best Answer' });
  if (out.length === 0) out.push({ label: 'สมาชิกใหม่ไฟแรง', emoji: '🌱', desc: 'เริ่มต้นการเดินทางกับครูลงมือ' });
  return out;
}

export function ProfilePage({ id }: { id?: string }) {
  const { db, me, run, requireLogin, setAuthOpen } = useApp();
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'paid' | 'free'>('all');
  if (!db) return null;
  const u = db.users.find((x) => x.id === (id ?? me?.id));
  if (!u) return <Page>{!id && !me ? <EmptyState emoji="🔐" title="เข้าสู่ระบบเพื่อดูโปรไฟล์" action={<button className="btn-primary" onClick={() => setAuthOpen(true)}>เข้าสู่ระบบ</button>} /> : <EmptyState title="ไม่พบผู้ใช้" />}</Page>;
  const isMe = me?.id === u.id;
  const works = db.activities.filter((a) => a.creator_id === u.id && a.status === 'published');
  const followers = db.follows.filter((f) => f.creator_id === u.id).length;
  const following = !!me && db.follows.some((f) => f.follower_id === me.id && f.creator_id === u.id);
  const classroomsUsed = works.reduce((s, a) => s + activityStats(db, a).unlocks, 0);
  const reviewsReceived = db.reviews.filter((r) => works.some((w) => w.id === r.activity_id) && r.status === 'visible');
  const avg = reviewsReceived.length ? reviewsReceived.reduce((s, r) => s + r.rating, 0) / reviewsReceived.length : 0;
  const ledger = db.coin_transactions.filter((t) => t.user_id === u.id && (ledgerFilter === 'all' || t.coin_type === ledgerFilter));
  return (
    <Page>
      <section className="card relative mb-8 overflow-hidden p-6 sm:p-8">
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-r from-sky via-soft to-peach" />
        <div className="relative pt-10">
          <div className="flex items-end justify-between gap-3">
            <span className="rounded-full ring-4 ring-white"><Avatar user={u} size={96} /></span>
            {!isMe && (
              <motion.button whileTap={{ scale: 0.92 }} className={following ? 'btn-ghost' : 'btn-primary'} onClick={() => requireLogin() && run(() => dataService.toggleFollow(me!.id, u.id), (v) => (v ? 'ติดตามแล้ว' : 'เลิกติดตามแล้ว'))}>
                {following ? <><UserCheck size={16} />กำลังติดตาม</> : <><UserPlus size={16} />Follow</>}
              </motion.button>
            )}
          </div>
          <div className="mt-3 min-w-0">
            <h1 className="break-words text-2xl font-extrabold leading-snug">{u.name}</h1>
            <p className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500"><School size={14} className="shrink-0" /><span className="break-words">{u.school_name} · {ROLE_LABEL[u.role]}</span></p>
            {u.bio && <p className="mt-1 break-words text-sm text-slate-700">{u.bio}</p>}
            <div className="mt-2 flex flex-wrap gap-1">{u.target_subjects.map((s) => <span key={s} className="tag">{subjectLabel(s)}</span>)}{u.target_grades.length > 0 && <span className="tag">{gradeLabel(u.target_grades)}</span>}</div>
          </div>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[['ผลงาน', works.length], ['ผู้ติดตาม', followers], ['ห้องเรียนที่นำไปใช้', classroomsUsed], ['คะแนนรีวิวเฉลี่ย', avg ? avg.toFixed(1) : '–']].map(([l, v]) => (
            <div key={l as string} className="rounded-2xl bg-ice/60 p-3 text-center"><p className="font-head text-2xl font-extrabold text-navy">{v}</p><p className="text-xs text-slate-500">{l}</p></div>
          ))}
        </div>
        <div className="relative mt-5">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-navy"><Award size={15} />ป้ายเกียรติยศ</p>
          <div className="flex flex-wrap gap-2">{badges(db, u).map((b) => (
            <motion.span key={b.label} whileHover={{ y: -2, rotate: -1 }} title={b.desc} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-50 to-peach/60 px-3 py-1.5 text-sm font-semibold text-navy ring-1 ring-amber-200">{b.emoji} {b.label}</motion.span>
          ))}</div>
        </div>
      </section>

      {isMe && (
        <section className="mb-8">
          <SectionTitle sub="บันทึกทุกความเคลื่อนไหวของเหรียญ" right={
            <div className="flex rounded-full bg-white p-1 ring-1 ring-navy/10">{([['all', 'ทั้งหมด'], ['paid', 'เหรียญเติม'], ['free', 'เหรียญฟรี']] as const).map(([k, l]) => <button key={k} onClick={() => setLedgerFilter(k)} className={cx('rounded-full px-3 py-1 text-xs font-bold', ledgerFilter === k ? 'bg-navy text-white' : 'text-navy')}>{l}</button>)}</div>
          }>กระเป๋าเหรียญ & ประวัติธุรกรรม</SectionTitle>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-gradient-to-br from-amber-400 to-gold p-4 text-white shadow-card"><p className="text-sm opacity-90">เหรียญเติม</p><p className="font-head text-3xl font-extrabold">{u.paid_coins_balance}</p></div>
            <div className="rounded-2xl bg-gradient-to-br from-slate-400 to-silver p-4 text-white shadow-card"><p className="text-sm opacity-90">เหรียญฟรี</p><p className="font-head text-3xl font-extrabold">{u.free_coins_balance}</p></div>
            {u.role !== 'teacher' && <div className="col-span-2 rounded-2xl bg-navy p-4 text-white shadow-card sm:col-span-1"><p className="text-sm opacity-90">รายได้ครีเอเตอร์คงเหลือ</p><p className="font-head text-3xl font-extrabold">{creatorEarningsBalance(db, u.id)}</p></div>}
          </div>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-ice/60 text-left text-xs text-slate-500"><tr><th className="px-4 py-2.5">วันที่</th><th className="px-4 py-2.5">รายการ</th><th className="px-4 py-2.5">ประเภท</th><th className="px-4 py-2.5 text-right">จำนวน</th><th className="px-4 py-2.5 text-right">คงเหลือ</th></tr></thead>
                <tbody>
                  {ledger.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">ยังไม่มีธุรกรรม</td></tr>}
                  {ledger.map((t) => (
                    <tr key={t.id} className="border-t border-navy/5">
                      <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">{formatDateTh(t.created_at)}</td>
                      <td className="px-4 py-2.5"><b className="text-navy">{TX_LABEL[t.transaction_type]}</b>{t.note && <span className="block text-xs text-slate-500">{t.note}</span>}</td>
                      <td className="px-4 py-2.5"><span className="inline-flex items-center gap-1 text-xs"><CoinIcon type={t.coin_type} size={10} />{['creator_earning', 'payout', 'earning_reversal', 'payout_reversal'].includes(t.transaction_type) ? 'รายได้' : t.coin_type === 'paid' ? 'เติม' : 'ฟรี'}</span></td>
                      <td className={cx('px-4 py-2.5 text-right font-head font-bold', t.amount >= 0 ? 'text-green-600' : 'text-rose-500')}>{t.amount > 0 ? '+' : ''}{t.amount}</td>
                      <td className="px-4 py-2.5 text-right font-head text-slate-600">{t.balance_after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <SectionTitle sub={`${works.length} ชิ้นที่เผยแพร่`}>ผลงานของ {u.name}</SectionTitle>
      {works.length ? <CardGrid items={works} /> : <EmptyState emoji="📭" title="ยังไม่มีผลงานที่เผยแพร่" />}
    </Page>
  );
}

export function AdminPage() {
  const { db, me, run } = useApp();
  const [tab, setTab] = useState<'reports' | 'reviews' | 'payouts' | 'content'>('reports');
  const [detailId, setDetailId] = useState<string | null>(null);
  if (!db) return null;
  if (me?.role !== 'admin') return <Page><EmptyState emoji="🛡️" title="หน้านี้สำหรับแอดมินเท่านั้น" hint="ใช้ Demo Controls มุมขวาล่าง สลับบทบาทเป็นแอดมินเพื่อทดลอง" /></Page>;
  const openReports = db.reports.filter((r) => r.status === 'open');
  const pending = db.payout_requests.filter((p) => p.status === 'pending');
  const flagged = db.reviews.filter((r) => r.status !== 'visible');
  const paidVolume = db.coin_transactions.filter((t) => t.transaction_type === 'topup').reduce((s, t) => s + t.amount, 0);
  const stats = [
    { l: 'ผู้ใช้ทั้งหมด', v: db.users.length, i: <Users size={18} /> },
    { l: 'ผลงานที่เผยแพร่', v: db.activities.filter((a) => a.status === 'published').length, i: <BarChart3 size={18} /> },
    { l: 'ยอดเติมเหรียญรวม', v: `${paidVolume.toLocaleString()} ฿`, i: <Coins size={18} /> },
    { l: 'รายงานรอตรวจ', v: openReports.length, i: <Flag size={18} /> },
    { l: 'คำขอถอนรออนุมัติ', v: pending.length, i: <Wallet size={18} /> },
    { l: 'รีวิวทั้งหมด', v: db.reviews.length, i: <CheckCircle2 size={18} /> },
  ];
  const target = (type: string, id: string) => type === 'activity' ? db.activities.find((a) => a.id === id)?.title : type === 'review' ? `รีวิว: "${db.reviews.find((r) => r.id === id)?.observation_note.slice(0, 60)}..."` : `Q&A: "${db.qa_posts.find((q) => q.id === id)?.body_text.slice(0, 60)}..."`;
  const TABS = [['reports', `รายงานเนื้อหา (${openReports.length})`], ['reviews', `ตรวจรีวิว (${flagged.length})`], ['payouts', `ถอนเงิน (${pending.length})`], ['content', 'ผลงานทั้งหมด']] as const;
  return (
    <Page>
      <SectionTitle sub="ภาพรวมระบบและงานที่ต้องดูแล">หลังบ้านแอดมิน</SectionTitle>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => <div key={s.l} className="card p-4"><span className="mb-1 inline-grid h-8 w-8 place-items-center rounded-xl bg-ice text-navy">{s.i}</span><p className="font-head text-2xl font-extrabold text-navy">{s.v}</p><p className="text-xs text-slate-500">{s.l}</p></div>)}
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto scrollbar-none">{TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={tab === k ? 'chip-on' : 'chip-off'}>{l}</button>)}</div>
      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        {tab === 'reports' && (openReports.length === 0 ? <EmptyState emoji="✅" title="ไม่มีรายงานค้าง" /> : (
          <ul className="space-y-3">{openReports.map((r) => {
            const rep = db.users.find((u) => u.id === r.reporter_id);
            return (
              <li key={r.id} className="card cursor-pointer p-4 transition hover:shadow-lift hover:ring-sky" onClick={() => setDetailId(r.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setDetailId(r.id)}>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">{r.reason}</span>
                  {r.request_refund && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">ขอคืนเหรียญ</span>}
                  <span className="text-xs text-slate-500">โดย {rep?.name} · {timeAgo(r.created_at)}</span>
                </div>
                <p className="mt-2 font-semibold text-navy">{target(r.target_type, r.target_id)}</p>
                {r.detail && <p className="text-sm text-slate-600">{r.detail}</p>}
                <div className="mt-3 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                  <button className="btn-primary !py-1.5" onClick={() => setDetailId(r.id)}><FileSearch size={14} />ดูรายละเอียด</button>
                  {r.request_refund && <button className="btn-green !py-1.5" onClick={() => run(() => dataService.resolveReport(me.id, r.id, 'refund'), 'คืนเหรียญให้ผู้ใช้แล้ว')}><Undo2 size={14} />อนุมัติคืนเหรียญ</button>}
                  <button className="btn-danger !py-1.5" onClick={() => run(() => dataService.resolveReport(me.id, r.id, 'hide'), 'ซ่อนเนื้อหาแล้ว')}><EyeOff size={14} />ซ่อนเนื้อหา</button>
                  <button className="btn-ghost !py-1.5" onClick={() => run(() => dataService.resolveReport(me.id, r.id, 'dismiss'), 'ปิดรายงาน (ไม่พบปัญหา)')}><Ban size={14} />ยกเลิกรายงาน</button>
                </div>
              </li>
            );
          })}</ul>
        ))}
        {tab === 'reviews' && (flagged.length === 0 ? <EmptyState emoji="✨" title="ไม่มีรีวิวที่ต้องตรวจ" /> : (
          <ul className="space-y-3">{flagged.map((r) => (
            <li key={r.id} className="card flex flex-wrap items-center gap-3 p-4">
              <Avatar user={db.users.find((u) => u.id === r.user_id)} />
              <div className="min-w-0 flex-1"><p className="text-sm text-slate-700">{r.observation_note}</p><p className="text-xs text-slate-500">{db.activities.find((a) => a.id === r.activity_id)?.title} · {r.status === 'hidden' ? 'ซ่อนอยู่' : 'ถูกรายงาน'}</p></div>
              <button className="btn-ghost !py-1.5" onClick={() => run(() => dataService.setReviewStatus(me.id, r.id, 'visible'), 'แสดงรีวิวแล้ว')}><RotateCcw size={14} />แสดง</button>
              {r.status !== 'hidden' && <button className="btn-danger !py-1.5" onClick={() => run(() => dataService.setReviewStatus(me.id, r.id, 'hidden'), 'ซ่อนรีวิวแล้ว')}><EyeOff size={14} />ซ่อน</button>}
            </li>
          ))}</ul>
        ))}
        {tab === 'payouts' && (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ice/60 text-left text-xs text-slate-500"><tr><th className="px-4 py-2.5">ครีเอเตอร์</th><th className="px-4 py-2.5">เหรียญ</th><th className="px-4 py-2.5">ค่าธรรมเนียม</th><th className="px-4 py-2.5">โอนจริง</th><th className="px-4 py-2.5">บัญชี</th><th className="px-4 py-2.5">สถานะ</th><th /></tr></thead>
              <tbody>{db.payout_requests.map((p) => (
                <tr key={p.id} className="border-t border-navy/5">
                  <td className="px-4 py-2.5 font-semibold text-navy">{db.users.find((u) => u.id === p.creator_id)?.name}</td>
                  <td className="px-4 py-2.5">{p.coin_amount}</td><td className="px-4 py-2.5 text-rose-500">{p.fee_amount} ฿</td><td className="px-4 py-2.5 font-bold">{p.cash_amount.toLocaleString()} ฿</td>
                  <td className="px-4 py-2.5 text-xs">{p.bank_account_details.bank}<br />{p.bank_account_details.account_no}</td>
                  <td className="px-4 py-2.5"><span className={cx('rounded-full px-2 py-0.5 text-xs font-bold', p.status === 'approved' ? 'bg-success/15 text-green-800' : p.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700')}>{p.status === 'approved' ? 'อนุมัติแล้ว' : p.status === 'pending' ? 'รออนุมัติ' : 'ปฏิเสธ'}</span></td>
                  <td className="whitespace-nowrap px-4 py-2.5">{p.status === 'pending' && <span className="flex gap-1"><button className="btn-green !px-3 !py-1" onClick={() => run(() => dataService.processPayout(me.id, p.id, true), 'อนุมัติการถอนเงินแล้ว')}><CheckCircle2 size={14} />อนุมัติ</button><button className="btn-ghost !px-3 !py-1" onClick={() => run(() => dataService.processPayout(me.id, p.id, false), 'ปฏิเสธและคืนยอดแล้ว')}><XCircle size={14} /></button></span>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {tab === 'content' && (
          <ul className="space-y-2">{db.activities.map((a) => (
            <li key={a.id} className="card flex items-center gap-3 p-3 text-sm">
              <span className="text-2xl">{a.cover_emoji}</span>
              <a href={`#/activity/${a.id}`} className="flex-1 truncate font-semibold text-navy hover:underline">{a.title}</a>
              <span className="text-xs text-slate-500">{a.status}</span>
              {a.status === 'hidden' ? <button className="btn-ghost !py-1" onClick={() => run(() => dataService.setActivityStatus(me.id, a.id, 'published'), 'แสดงผลงานแล้ว')}><Eye size={14} />แสดง</button>
                : a.status === 'published' && <button className="btn-ghost !py-1 !text-rose-600" onClick={() => run(() => dataService.setActivityStatus(me.id, a.id, 'hidden'), 'ซ่อนผลงานแล้ว')}><EyeOff size={14} />ซ่อน</button>}
            </li>
          ))}</ul>
        )}
      </motion.div>
      <ReportDetailModal id={detailId} onClose={() => setDetailId(null)} />
    </Page>
  );
}

const REPORT_STATUS: Record<string, string> = { open: 'รอตรวจสอบ', resolved: 'ซ่อนเนื้อหาแล้ว', refunded: 'คืนเหรียญแล้ว', dismissed: 'ยกเลิกรายงาน' };

function ReportDetailModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { db, me, run } = useApp();
  const r = id && db ? db.reports.find((x) => x.id === id) : undefined;
  if (!db || !me) return null;
  const act = (fn: () => Promise<void>, msg: string) => run(fn, msg).then(onClose);
  const body = () => {
    if (!r) return null;
    const reporter = db.users.find((u) => u.id === r.reporter_id);
    const row = (k: string, v: React.ReactNode) => <div className="grid grid-cols-[110px_1fr] gap-2 py-1.5 text-sm"><span className="text-slate-500">{k}</span><span className="min-w-0 break-words text-slate-800">{v}</span></div>;
    let target: React.ReactNode = <p className="text-sm text-slate-500">ไม่พบเนื้อหาที่ถูกรายงาน (อาจถูกลบไปแล้ว)</p>;
    if (r.target_type === 'activity') {
      const a = db.activities.find((x) => x.id === r.target_id);
      if (a) {
        const creator = db.users.find((u) => u.id === a.creator_id);
        const files = db.activity_files.filter((f) => f.activity_id === a.id);
        const lib = db.user_library.find((l) => l.user_id === r.reporter_id && l.activity_id === a.id);
        target = (
          <div className="flex gap-3">
            <Cover a={a} className="h-20 w-20 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold text-navy">{a.title}</p>
              <p className="text-slate-500">{categoryLabel(a.category_type)} · {gradeLabel(a.grade_levels)} · โดย {creator?.name} · สถานะ {({ published: 'เผยแพร่', draft: 'ฉบับร่าง', archived: 'ซ่อนชั่วคราว', hidden: 'ถูกซ่อน' } as const)[a.status]}</p>
              <div className="mt-1"><PriceBadge a={a} /></div>
              <p className="mt-1 text-slate-600">ไฟล์: {files.map((f) => `${FILE_LABEL[f.file_type]}${f.is_verified ? '' : ' (ยังไม่ตรวจลิงก์)'}`).join(', ') || '–'}</p>
              {r.request_refund && <p className="mt-1 rounded-lg bg-amber-50 px-2 py-1 text-amber-800">ผู้รายงานปลดล็อกด้วย {lib ? (lib.access_type === 'paid_coins' ? `เหรียญเติม ${a.price_paid_coins} เหรียญ` : lib.access_type === 'free_coins' ? `เหรียญฟรี ${a.price_free_coins} เหรียญ` : 'ฟรี') : '— (ไม่มีประวัติปลดล็อก)'}</p>}
              <a href={`#/activity/${a.id}`} onClick={onClose} className="mt-2 inline-flex items-center gap-1 font-semibold text-navy underline"><ExternalLink size={13} />เปิดหน้าผลงาน</a>
            </div>
          </div>
        );
      }
    } else if (r.target_type === 'review') {
      const rv = db.reviews.find((x) => x.id === r.target_id);
      if (rv) {
        const author = db.users.find((u) => u.id === rv.user_id);
        const a = db.activities.find((x) => x.id === rv.activity_id);
        target = (
          <div className="text-sm">
            <p className="flex flex-wrap items-center gap-2"><Avatar user={author} size={22} /><b className="text-navy">{author?.name}</b><Stars value={rv.rating} size={12} /><span className="text-xs text-slate-400">{timeAgo(rv.created_at)}</span></p>
            <p className="mt-2 whitespace-pre-line break-words rounded-xl bg-ice/50 p-3 text-slate-700">{rv.observation_note}</p>
            {rv.image_evidence_urls.length > 0 && <div className="mt-2 flex gap-2">{rv.image_evidence_urls.map((src, i) => <img key={i} src={src} alt="รูปหลักฐาน" className="h-16 w-16 rounded-lg object-cover" />)}</div>}
            <p className="mt-2 text-slate-500">รีวิวของผลงาน: <a href={`#/activity/${a?.id}`} onClick={onClose} className="font-semibold text-navy underline">{a?.title}</a> · สถานะรีวิว {({ visible: 'แสดงอยู่', hidden: 'ซ่อนอยู่', flagged: 'ถูกรายงาน' } as const)[rv.status]}</p>
          </div>
        );
      }
    } else {
      const q = db.qa_posts.find((x) => x.id === r.target_id);
      if (q) {
        const author = db.users.find((u) => u.id === q.author_id);
        const root = q.parent_id ? db.qa_posts.find((x) => x.id === q.parent_id) : q;
        target = (
          <div className="text-sm">
            <p className="flex items-center gap-2"><Avatar user={author} size={22} /><b className="text-navy">{author?.name}</b><span className="text-xs text-slate-400">{qaCategoryLabel(q.category)} · {timeAgo(q.created_at)}</span></p>
            <p className="mt-2 whitespace-pre-line break-words rounded-xl bg-ice/50 p-3 text-slate-700">{q.body_text}</p>
            <a href={`#/qa/${root?.id}`} onClick={onClose} className="mt-2 inline-flex items-center gap-1 font-semibold text-navy underline"><ExternalLink size={13} />เปิดกระทู้ "{root?.title}"</a>
          </div>
        );
      }
    }
    return (
      <div className="space-y-5">
        <div className="divide-y divide-navy/5">
          {row('สถานะ', <span className={cx('rounded-full px-2 py-0.5 text-xs font-bold', r.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600')}>{REPORT_STATUS[r.status]}</span>)}
          {row('ประเภท', r.target_type === 'activity' ? 'ผลงาน/สื่อ' : r.target_type === 'review' ? 'รีวิว' : 'กระทู้ถาม-ตอบ')}
          {row('เหตุผล', <b>{r.reason}</b>)}
          {row('รายละเอียด', r.detail || <span className="text-slate-400">ไม่ได้ระบุ</span>)}
          {row('ขอคืนเหรียญ', r.request_refund ? 'ใช่' : 'ไม่')}
          {row('ผู้รายงาน', <span>{reporter?.name}<span className="block text-xs text-slate-500">{reporter?.school_name} · {reporter?.email}</span></span>)}
          {row('เวลา', formatDateTh(r.created_at))}
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-navy">เนื้อหาที่ถูกรายงาน</p>
          <div className="rounded-2xl p-3 ring-1 ring-navy/10">{target}</div>
        </div>
      </div>
    );
  };
  return (
    <Modal open={!!r} onClose={onClose} size="md" title="รายละเอียดรายงาน"
      footer={r?.status === 'open' ? (
        <div className="flex flex-wrap justify-end gap-2">
          <button className="btn-ghost" onClick={() => act(() => dataService.resolveReport(me.id, r.id, 'dismiss'), 'ปิดรายงาน (ไม่พบปัญหา)')}><Ban size={14} />ยกเลิกรายงาน</button>
          <button className="btn-danger" onClick={() => act(() => dataService.resolveReport(me.id, r.id, 'hide'), 'ซ่อนเนื้อหาแล้ว')}><EyeOff size={14} />ซ่อนเนื้อหา</button>
          {r.request_refund && <button className="btn-green" onClick={() => act(() => dataService.resolveReport(me.id, r.id, 'refund'), 'คืนเหรียญให้ผู้ใช้แล้ว')}><Undo2 size={14} />อนุมัติคืนเหรียญ</button>}
        </div>
      ) : undefined}>
      {body()}
    </Modal>
  );
}
