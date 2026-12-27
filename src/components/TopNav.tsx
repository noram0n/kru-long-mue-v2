import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion } from 'framer-motion';
import { Bell, CheckCheck, Coins, LayoutDashboard, LogOut, Plus, User as UserIcon, WifiOff } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { navigate } from '../store/router';
import { dataService } from '../services/dataService';
import { Avatar, CoinIcon, spring } from './ui';
import { cx, timeAgo } from '../lib/format';
import { ROLE_LABEL } from '../lib/labels';

export const NAV_ITEMS = [
  { to: '/', label: 'หน้าแรก', match: (p: string) => p === '/' },
  { to: '/media', label: 'สื่อการสอน', match: (p: string) => p.startsWith('/media') },
  { to: '/activities', label: 'กิจกรรมในห้องเรียน', match: (p: string) => p.startsWith('/activities') },
  { to: '/qa', label: 'พื้นที่ถาม-ตอบ', match: (p: string) => p.startsWith('/qa') },
  { to: '/my', label: 'ไอเดียของฉัน', match: (p: string) => p.startsWith('/my') },
  { to: '/missions', label: 'ภารกิจ', match: (p: string) => p.startsWith('/missions') },
];

/** Count-up number with a floating "+N" chip when the value increases. */
function CoinCounter({ value, type }: { value: number; type: 'paid' | 'free' }) {
  const [display, setDisplay] = useState(value);
  const [bumps, setBumps] = useState<{ id: number; d: number }[]>([]);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current;
    if (from === value) return;
    const d = value - from;
    prev.current = value;
    if (d > 0) {
      const id = Date.now();
      setBumps((b) => [...b, { id, d }]);
      setTimeout(() => setBumps((b) => b.filter((x) => x.id !== id)), 1400);
    }
    const c = animate(from, value, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setDisplay(Math.round(v)) });
    return () => c.stop();
  }, [value]);
  return (
    <span className="relative inline-flex items-center gap-1.5" title={type === 'paid' ? 'เหรียญเติม' : 'เหรียญฟรี'}>
      <CoinIcon type={type} size={16} />
      <span className={cx('min-w-[1.5ch] font-head text-sm font-bold tabular-nums', type === 'paid' ? 'text-amber-300' : 'text-slate-200')}>{display}</span>
      <AnimatePresence>
        {bumps.map((b) => (
          <motion.span key={b.id} initial={{ opacity: 0, y: 4, scale: 0.8 }} animate={{ opacity: 1, y: -22, scale: 1 }} exit={{ opacity: 0, y: -34 }} transition={{ duration: 0.6 }}
            className={cx('pointer-events-none absolute -right-2 top-0 rounded-full px-1.5 font-head text-[11px] font-bold shadow', type === 'paid' ? 'bg-gold text-white' : 'bg-white text-slate-600')}>
            +{b.d}
          </motion.span>
        ))}
      </AnimatePresence>
      {bumps.length > 0 && <motion.span className="pointer-events-none absolute -inset-2 rounded-full bg-amber-200/40" initial={{ opacity: 0.8, scale: 0.6 }} animate={{ opacity: 0, scale: 1.6 }} transition={{ duration: 0.8 }} />}
    </span>
  );
}

function NotificationCenter({ onClose }: { onClose: () => void }) {
  const { db, me, run } = useApp();
  if (!db || !me) return null;
  const list = db.notifications.filter((n) => n.user_id === me.id).slice(0, 30);
  const unread = list.filter((n) => !n.is_read).length;
  const icon = { qa_answer: '💬', review: '⭐', unlock: '🪙', mission: '📚', system: '🔔', refund: '↩️' };
  return (
    <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={spring}
      className="absolute right-0 top-12 z-50 w-[min(92vw,380px)] origin-top-right overflow-hidden rounded-2xl bg-white text-slate-700 shadow-lift ring-1 ring-navy/10" role="dialog" aria-label="การแจ้งเตือน">
      <div className="flex items-center justify-between border-b border-navy/5 px-4 py-3">
        <p className="font-head font-bold text-navy">การแจ้งเตือน {unread > 0 && <span className="ml-1 rounded-full bg-rose-500 px-2 text-xs text-white">{unread}</span>}</p>
        <button disabled={!unread} onClick={() => run(() => dataService.markAllNotificationsRead(me.id))} className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline disabled:opacity-40">
          <CheckCheck size={14} /> ทำเครื่องหมายว่าอ่านทั้งหมดแล้ว
        </button>
      </div>
      <ul className="max-h-[60vh] overflow-y-auto">
        {list.length === 0 && <li className="px-4 py-10 text-center text-sm text-slate-400">ยังไม่มีการแจ้งเตือน</li>}
        {list.map((n) => (
          <li key={n.id}>
            <button onClick={() => { run(() => dataService.markNotificationRead(me.id, n.id)); navigate(n.link); onClose(); }}
              className={cx('flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-ice/60', !n.is_read && 'bg-ice/30')}>
              <span className="mt-0.5 text-lg">{icon[n.kind]}</span>
              <span className="flex-1">
                <span className={cx('block text-sm leading-snug', !n.is_read ? 'font-semibold text-navy' : 'text-slate-600')}>{n.text}</span>
                <span className="text-xs text-slate-400">{timeAgo(n.created_at)}</span>
              </span>
              {!n.is_read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500" aria-label="ยังไม่ได้อ่าน" />}
            </button>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

function useOutside(ref: React.RefObject<HTMLElement>, cb: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const on = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) cb(); };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && cb();
    document.addEventListener('mousedown', on); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', on); document.removeEventListener('keydown', key); };
  }, [ref, cb, active]);
}

export function TopNav() {
  const { me, db, route, setTopUpOpen, setAuthOpen, run, coinTargetRef, online } = useApp();
  const [bell, setBell] = useState(false);
  const [menu, setMenu] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useOutside(bellRef, () => setBell(false), bell);
  useOutside(menuRef, () => setMenu(false), menu);
  const unread = db && me ? db.notifications.filter((n) => n.user_id === me.id && !n.is_read).length : 0;
  const path = '/' + route.parts.join('/');

  const navLinks = (mobile?: boolean) => (
    <>
      {NAV_ITEMS.map((it) => {
        const active = it.match(path);
        return (
          <a key={it.to} href={`#${it.to}`} aria-current={active ? 'page' : undefined}
            className={cx('relative whitespace-nowrap rounded-full px-3.5 py-2 font-head text-sm font-bold transition-colors duration-200', active ? 'text-navy' : 'text-white hover:bg-white hover:text-navy', mobile && 'px-3 py-1.5 text-[13px]')}>
            {active && <motion.span layoutId={mobile ? 'nav-pill-m' : 'nav-pill'} className="absolute inset-0 rounded-full bg-white" transition={spring} />}
            <span className="relative">{it.label}</span>
          </a>
        );
      })}
    </>
  );

  return (
    <header className="no-print sticky top-0 z-40 bg-navy text-white shadow-[0_6px_24px_-12px_rgba(30,49,86,.7)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-3 sm:px-5">
        <a href="#/" className="flex shrink-0 items-center gap-2 font-head text-lg font-extrabold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-peach text-xl">🖐️</span>
          <span>ครูลงมือ</span>
        </a>
        <nav className="ml-2 hidden items-center gap-0.5 xl:flex" aria-label="เมนูหลัก">{navLinks()}</nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {!online && <span className="hidden items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-navy sm:inline-flex"><WifiOff size={13} />ออฟไลน์</span>}
          {me ? (
            <>
              <div ref={(el) => (coinTargetRef.current = el)} className="flex items-center gap-2.5 rounded-full bg-white/10 py-1.5 pl-3 pr-1.5 ring-1 ring-white/15">
                <CoinCounter value={me.paid_coins_balance} type="paid" />
                <CoinCounter value={me.free_coins_balance} type="free" />
                <button onClick={() => setTopUpOpen(true)} aria-label="เติมเหรียญ" className="grid h-7 w-7 place-items-center rounded-full bg-gold text-white transition hover:scale-110 active:scale-95"><Plus size={16} strokeWidth={3} /></button>
              </div>
              <div ref={bellRef} className="relative">
                <button onClick={() => setBell((v) => !v)} aria-label={`การแจ้งเตือน ${unread} รายการที่ยังไม่อ่าน`} aria-expanded={bell}
                  className={cx('relative grid h-10 w-10 place-items-center rounded-full transition hover:bg-white hover:text-navy', bell && 'bg-white text-navy')}>
                  <Bell size={20} />
                  {unread > 0 && <motion.span key={unread} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring} className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread}</motion.span>}
                </button>
                <AnimatePresence>{bell && <NotificationCenter onClose={() => setBell(false)} />}</AnimatePresence>
              </div>
              <div ref={menuRef} className="relative">
                <button onClick={() => setMenu((v) => !v)} aria-label="เมนูโปรไฟล์" aria-expanded={menu} className="rounded-full transition hover:ring-4 hover:ring-white/30"><Avatar user={me} size={38} /></button>
                <AnimatePresence>
                  {menu && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={spring}
                      className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl bg-white p-2 text-slate-700 shadow-lift ring-1 ring-navy/10">
                      <div className="px-3 py-2">
                        <p className="font-head font-bold text-navy">{me.name}</p>
                        <p className="text-xs text-slate-500">{me.school_name} · {ROLE_LABEL[me.role]}</p>
                      </div>
                      <a href="#/profile" onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-ice"><UserIcon size={16} />โปรไฟล์ & ประวัติเหรียญ</a>
                      {me.role === 'admin' && <a href="#/admin" onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-ice"><LayoutDashboard size={16} />หลังบ้านแอดมิน</a>}
                      <button onClick={() => { setMenu(false); run(() => dataService.logout(), 'ออกจากระบบแล้ว'); navigate('/'); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"><LogOut size={16} />ออกจากระบบ</button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <button onClick={() => setAuthOpen(true)} className="btn bg-white text-navy hover:bg-ice">เข้าสู่ระบบ / สมัคร</button>
          )}
        </div>
      </div>
      <nav className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-2.5 xl:hidden" aria-label="เมนูหลัก (มือถือ)">{navLinks(true)}</nav>
    </header>
  );
}

/** Coins flying from a claim button up to the wallet in the top bar. */
export function CoinFlyLayer() {
  const { coinFly, coinTargetRef } = useApp();
  if (!coinFly) return null;
  const t = coinTargetRef.current?.getBoundingClientRect();
  const tx = t ? t.left + t.width * 0.6 : window.innerWidth - 160;
  const ty = t ? t.top + t.height / 2 : 30;
  const n = Math.min(10, Math.max(4, coinFly.amount * 2));
  return (
    <div className="pointer-events-none fixed inset-0 z-[90]" aria-hidden>
      {Array.from({ length: n }).map((_, i) => (
        <motion.span key={`${coinFly.id}-${i}`} className="absolute grid h-7 w-7 place-items-center rounded-full bg-silver font-head text-xs font-bold text-white shadow-lg ring-2 ring-white"
          initial={{ x: coinFly.x - 14, y: coinFly.y - 14, scale: 0.4, opacity: 0 }}
          animate={{ x: [coinFly.x - 14, coinFly.x - 14 + (i - n / 2) * 18, tx - 14], y: [coinFly.y - 14, coinFly.y - 90 - (i % 3) * 20, ty - 14], scale: [0.4, 1.15, 0.6], opacity: [0, 1, 0.9, 0] }}
          transition={{ duration: 1.1, delay: i * 0.045, ease: [0.22, 1, 0.36, 1], times: [0, 0.35, 1] }}>
          <Coins size={14} />
        </motion.span>
      ))}
    </div>
  );
}
