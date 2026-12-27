import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Archive, ArchiveRestore, Banknote, Bookmark, Download, Edit3, Eye, MoreVertical, Plus, Star, Trash2, Wallet } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { activityStats, creatorEarningsBalance, dataService } from '../services/dataService';
import { CardGrid } from '../components/ActivityCard';
import { CoinIcon, Cover, EmptyState, Modal, Page, PriceBadge, SectionTitle } from '../components/ui';
import { categoryLabel } from '../lib/labels';
import { payoutBreakdown, PLATFORM_FEE_RATE } from '../lib/coins';
import { cx, formatDateTh, timeAgo } from '../lib/format';
import { navigate } from '../store/router';
import type { Activity } from '../types';

const TABS = [
  { id: 'studio', label: 'ผลงานที่ฉันสร้าง', icon: <Edit3 size={16} /> },
  { id: 'library', label: 'คลังสื่อของฉัน', icon: <Bookmark size={16} /> },
  { id: 'payout', label: 'รายได้และการถอนเงิน', icon: <Wallet size={16} /> },
] as const;
type Tab = (typeof TABS)[number]['id'];
const STATUS: Record<Activity['status'], { label: string; cls: string }> = {
  published: { label: 'เผยแพร่แล้ว', cls: 'bg-success/15 text-green-800' },
  draft: { label: 'ฉบับร่าง', cls: 'bg-amber-100 text-amber-800' },
  archived: { label: 'ซ่อนชั่วคราว', cls: 'bg-slate-200 text-slate-600' },
  hidden: { label: 'ถูกซ่อนโดยแอดมิน', cls: 'bg-rose-100 text-rose-700' },
};

function Studio() {
  const { db, me, run, openUpload } = useApp();
  const [filter, setFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [menu, setMenu] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Activity | null>(null);
  if (!db || !me) return null;
  const mine = db.activities.filter((a) => a.creator_id === me.id && (filter === 'all' || (filter === 'free' ? a.price_paid_coins === 0 : a.price_paid_coins > 0)));
  const all = db.activities.filter((a) => a.creator_id === me.id);
  const totals = all.reduce((t, a) => { const s = activityStats(db, a); return { views: t.views + s.views, saves: t.saves + s.bookmarks, earn: t.earn + s.earnings }; }, { views: 0, saves: 0, earn: 0 });
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['ผลงานทั้งหมด', all.length, '📚'], ['ยอดเข้าชม', totals.views.toLocaleString(), '👀'], ['ยอดบันทึก', totals.saves, '🔖'], ['รายได้สะสม (เหรียญ)', totals.earn, '🪙']].map(([l, v, e]) => (
          <div key={l as string} className="card p-4"><p className="text-xs text-slate-500">{e} {l}</p><p className="font-head text-2xl font-extrabold text-navy">{v}</p></div>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-full bg-white p-1 ring-1 ring-navy/10">
          {([['all', 'ทั้งหมด'], ['free', 'ฟรี'], ['paid', 'เสียเงิน']] as const).map(([k, l]) => <button key={k} onClick={() => setFilter(k)} className={cx('rounded-full px-3 py-1 text-xs font-bold', filter === k ? 'bg-navy text-white' : 'text-navy')}>{l}</button>)}
        </div>
        <button className="btn-primary" onClick={() => openUpload({})}><Plus size={16} />สร้างผลงานใหม่</button>
      </div>
      {mine.length === 0 ? <EmptyState emoji="💡" title="ยังไม่มีผลงาน" hint="แชร์ใบงานหรือกิจกรรมที่คุณภูมิใจ ช่วยเพื่อนครู และสร้างรายได้" action={<button className="btn-primary" onClick={() => openUpload({})}>สร้างผลงานแรก</button>} /> : (
        <motion.ul layout className="space-y-3">
          <AnimatePresence>
            {mine.map((a) => {
              const s = activityStats(db, a);
              return (
                <motion.li layout key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }} className="card flex items-center gap-3 p-3 sm:gap-4">
                  <Cover a={a} className="h-16 w-16 shrink-0 cursor-pointer rounded-xl sm:h-20 sm:w-24" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-bold', STATUS[a.status].cls)}>{STATUS[a.status].label}</span>
                      <span className="tag">{categoryLabel(a.category_type)}</span><PriceBadge a={a} />
                    </div>
                    <button onClick={() => navigate(`/activity/${a.id}`)} className="mt-1 block truncate text-left font-semibold text-navy hover:underline">{a.title}</button>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1"><Eye size={12} />{s.views}</span>
                      <span className="inline-flex items-center gap-1"><Bookmark size={12} />{s.bookmarks}</span>
                      <span className="inline-flex items-center gap-1"><Star size={12} />{s.avgRating ? s.avgRating.toFixed(1) : '–'} ({s.reviews})</span>
                      <span className="inline-flex items-center gap-1 text-amber-600"><CoinIcon type="paid" size={10} />{s.earnings} เหรียญ</span>
                    </p>
                  </div>
                  <div className="relative">
                    <button onClick={() => setMenu(menu === a.id ? null : a.id)} aria-label="เมนูจัดการผลงาน" className="rounded-full p-2 text-navy hover:bg-ice"><MoreVertical size={18} /></button>
                    <AnimatePresence>
                      {menu === a.id && (
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} onMouseLeave={() => setMenu(null)}
                          className="absolute right-0 top-10 z-20 w-48 origin-top-right rounded-2xl bg-white p-1.5 shadow-lift ring-1 ring-navy/10">
                          <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-ice" onClick={() => { setMenu(null); openUpload({ editId: a.id }); }}><Edit3 size={15} />แก้ไข</button>
                          {a.status === 'archived' ? (
                            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-ice" onClick={() => { setMenu(null); run(() => dataService.setActivityStatus(me.id, a.id, 'published'), 'เผยแพร่ผลงานอีกครั้งแล้ว'); }}><ArchiveRestore size={15} />เผยแพร่อีกครั้ง</button>
                          ) : a.status !== 'hidden' && (
                            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-ice" onClick={() => { setMenu(null); run(() => dataService.setActivityStatus(me.id, a.id, 'archived'), 'ซ่อนผลงานชั่วคราวแล้ว'); }}><Archive size={15} />ซ่อนชั่วคราว</button>
                          )}
                          <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50" onClick={() => { setMenu(null); setConfirm(a); }}><Trash2 size={15} />ลบผลงาน</button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      )}
      <Modal open={!!confirm} onClose={() => setConfirm(null)} size="sm" title="ยืนยันการลบผลงาน"
        footer={<div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setConfirm(null)}>ยกเลิก</button><button className="btn-danger" onClick={async () => { const c = confirm!; setConfirm(null); await run(() => dataService.deleteActivity(me.id, c.id), 'ลบผลงานแล้ว'); }}><Trash2 size={15} />ลบถาวร</button></div>}>
        <p className="text-slate-700">ต้องการลบ <b>"{confirm?.title}"</b> ใช่ไหม? การลบไม่สามารถย้อนกลับได้</p>
        <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">ถ้ามีผู้ซื้อแล้ว ระบบจะไม่อนุญาตให้ลบเพื่อรักษาสิทธิ์ผู้ซื้อ แนะนำให้ "ซ่อนชั่วคราว" แทน</p>
      </Modal>
    </>
  );
}

function Library() {
  const { db, me } = useApp();
  const [sub, setSub] = useState<'unlocked' | 'saved'>('unlocked');
  if (!db || !me) return null;
  const unlocked = db.user_library.filter((l) => l.user_id === me.id).sort((a, b) => b.unlocked_at.localeCompare(a.unlocked_at));
  const saved = db.bookmarks.filter((b) => b.user_id === me.id).map((b) => db.activities.find((a) => a.id === b.activity_id)).filter((a): a is Activity => !!a && a.status === 'published');
  return (
    <>
      <div className="mb-4 flex gap-2">
        <button onClick={() => setSub('unlocked')} className={sub === 'unlocked' ? 'chip-on' : 'chip-off'}><Download size={14} />ปลดล็อกแล้ว ({unlocked.length})</button>
        <button onClick={() => setSub('saved')} className={sub === 'saved' ? 'chip-on' : 'chip-off'}><Bookmark size={14} />รายการที่บันทึกไว้ ({saved.length})</button>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={sub} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
          {sub === 'unlocked' ? (
            unlocked.length === 0 ? <EmptyState emoji="📥" title="ยังไม่มีสื่อที่ปลดล็อก" hint="สื่อที่ปลดล็อกแล้วจะอยู่ที่นี่ ดาวน์โหลดซ้ำได้ตลอดโดยไม่เสียเหรียญเพิ่ม" action={<a className="btn-primary" href="#/media">ไปเลือกสื่อ</a>} /> : (
              <ul className="space-y-2">
                {unlocked.map((l) => {
                  const a = db.activities.find((x) => x.id === l.activity_id);
                  if (!a) return null;
                  return (
                    <li key={l.id} className="card flex items-center gap-3 p-3">
                      <Cover a={a} className="h-14 w-14 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-navy">{a.title}</p>
                        <p className="text-xs text-slate-500">ปลดล็อก{l.access_type === 'free' ? ' (ฟรี)' : l.access_type === 'paid_coins' ? 'ด้วยเหรียญเติม' : 'ด้วยเหรียญฟรี'} · {timeAgo(l.unlocked_at)}</p>
                      </div>
                      <button className="btn-green !py-1.5" onClick={() => navigate(`/activity/${a.id}`)}><Download size={15} /><span className="hidden sm:inline">ดาวน์โหลดซ้ำ</span></button>
                    </li>
                  );
                })}
              </ul>
            )
          ) : saved.length === 0 ? <EmptyState emoji="🔖" title="ยังไม่ได้บันทึกรายการใด" hint="กดไอคอนบันทึกบนการ์ดเพื่อเก็บไว้ดูภายหลัง" /> : <CardGrid items={saved} />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

function Payout() {
  const { db, me, run } = useApp();
  const [coins, setCoins] = useState(100);
  const [bank, setBank] = useState({ bank: 'กรุงไทย', account_no: '', account_name: '' });
  if (!db || !me) return null;
  const balance = creatorEarningsBalance(db, me.id);
  const earned = db.coin_transactions.filter((t) => t.user_id === me.id && t.transaction_type === 'creator_earning').reduce((s, t) => s + t.amount, 0);
  const requests = db.payout_requests.filter((p) => p.creator_id === me.id);
  const b = payoutBreakdown(coins || 0);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-3xl bg-navy p-6 text-white shadow-lift">
          <span className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <p className="text-sm opacity-80">รายได้คงเหลือที่ถอนได้</p>
          <p className="flex items-center gap-2 font-head text-4xl font-extrabold"><CoinIcon type="paid" size={26} />{balance.toLocaleString()}</p>
          <p className="mt-1 text-sm opacity-80">≈ {payoutBreakdown(balance).net.toLocaleString()} บาท หลังหักค่าธรรมเนียม</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-white/10 p-3"><p className="opacity-70">รายได้สะสมทั้งหมด</p><p className="font-head text-xl font-bold">{earned.toLocaleString()}</p></div>
            <div className="rounded-2xl bg-white/10 p-3"><p className="opacity-70">ค่าธรรมเนียมแพลตฟอร์ม</p><p className="font-head text-xl font-bold">{PLATFORM_FEE_RATE * 100}%</p></div>
          </div>
        </div>
        <p className="text-xs text-slate-500">รายได้คิดจาก "เหรียญเติม" ที่ผู้ใช้จ่ายปลดล็อกผลงานของคุณเท่านั้น (เหรียญฟรีไม่นับเป็นรายได้) · 1 เหรียญ = 1 บาท</p>
        <div>
          <h3 className="mb-2 font-bold">ประวัติคำขอถอนเงิน</h3>
          {requests.length === 0 ? <p className="text-sm text-slate-500">ยังไม่มีคำขอ</p> : (
            <ul className="space-y-2">{requests.map((p) => (
              <li key={p.id} className="card flex items-center justify-between p-3 text-sm">
                <span><b className="text-navy">{p.coin_amount} เหรียญ → {p.cash_amount.toLocaleString()} บาท</b><br /><span className="text-xs text-slate-500">{p.bank_account_details.bank} {p.bank_account_details.account_no} · {formatDateTh(p.created_at)}</span></span>
                <span className={cx('rounded-full px-2.5 py-0.5 text-xs font-bold', p.status === 'approved' ? 'bg-success/15 text-green-800' : p.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700')}>{p.status === 'approved' ? 'โอนแล้ว' : p.status === 'pending' ? 'รออนุมัติ' : 'ถูกปฏิเสธ'}</span>
              </li>
            ))}</ul>
          )}
        </div>
      </div>
      <form className="card space-y-4 p-5" onSubmit={async (e) => { e.preventDefault(); const r = await run(() => dataService.requestPayout(me.id, coins, bank), 'ส่งคำขอถอนเงินแล้ว รอแอดมินอนุมัติ'); if (r !== undefined) setBank({ ...bank, account_no: '' }); }}>
        <h3 className="flex items-center gap-2 font-bold"><Banknote size={18} />ส่งคำขอถอนเงิน</h3>
        <div><label className="label" htmlFor="p-coins">จำนวนเหรียญที่ต้องการถอน (ขั้นต่ำ 100)</label><input id="p-coins" type="number" min={100} max={balance} step={10} className="input" value={coins} onChange={(e) => setCoins(Number(e.target.value))} /></div>
        <div className="rounded-2xl bg-ice/60 p-3 text-sm">
          <div className="flex justify-between"><span>ยอดรวม</span><span>{b.gross.toLocaleString()} บาท</span></div>
          <div className="flex justify-between text-rose-600"><span>ค่าธรรมเนียม {PLATFORM_FEE_RATE * 100}%</span><span>-{b.fee.toLocaleString()} บาท</span></div>
          <div className="mt-1 flex justify-between border-t border-navy/10 pt-1 font-bold text-navy"><span>ได้รับจริง</span><span>{b.net.toLocaleString()} บาท</span></div>
        </div>
        <div><label className="label" htmlFor="p-bank">ธนาคาร</label><select id="p-bank" className="input" value={bank.bank} onChange={(e) => setBank({ ...bank, bank: e.target.value })}>{['กรุงไทย', 'กสิกรไทย', 'ไทยพาณิชย์', 'กรุงเทพ', 'กรุงศรีอยุธยา', 'ออมสิน', 'ธ.ก.ส.'].map((x) => <option key={x}>{x}</option>)}</select></div>
        <div><label className="label" htmlFor="p-no">เลขที่บัญชี</label><input id="p-no" inputMode="numeric" className="input" placeholder="10–12 หลัก" value={bank.account_no} onChange={(e) => setBank({ ...bank, account_no: e.target.value })} /></div>
        <div><label className="label" htmlFor="p-name">ชื่อบัญชี</label><input id="p-name" className="input" value={bank.account_name} onChange={(e) => setBank({ ...bank, account_name: e.target.value })} /></div>
        <button className="btn-primary w-full py-3" disabled={coins < 100 || coins > balance}>ส่งคำขอถอนเงิน</button>
        {balance < 100 && <p className="text-center text-xs text-slate-500">ต้องมีรายได้คงเหลืออย่างน้อย 100 เหรียญจึงจะถอนได้</p>}
      </form>
    </div>
  );
}

export function MyIdeasPage() {
  const { me, route, setAuthOpen } = useApp();
  const tab = (route.query.get('tab') as Tab) || 'studio';
  if (!me) return <Page><EmptyState emoji="🔐" title="เข้าสู่ระบบเพื่อดูไอเดียและคลังสื่อของคุณ" action={<button className="btn-primary" onClick={() => setAuthOpen(true)}>เข้าสู่ระบบ</button>} /></Page>;
  return (
    <Page>
      <SectionTitle sub="สร้าง จัดการ และติดตามผลงานของคุณ">ไอเดียของฉัน</SectionTitle>
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-full bg-white/70 p-1 ring-1 ring-navy/10 scrollbar-none sm:inline-flex">
        {TABS.map((t) => (
          <a key={t.id} href={`#/my?tab=${t.id}`} className={cx('relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 font-head text-sm font-bold', tab === t.id ? 'text-white' : 'text-navy')}>
            {tab === t.id && <motion.span layoutId="my-tab" className="absolute inset-0 rounded-full bg-navy" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span className="relative flex items-center gap-1.5">{t.icon}{t.label}</span>
          </a>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }}>
          {tab === 'studio' && <Studio />}
          {tab === 'library' && <Library />}
          {tab === 'payout' && <Payout />}
        </motion.div>
      </AnimatePresence>
    </Page>
  );
}
