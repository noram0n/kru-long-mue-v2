import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Coins, Star, X } from 'lucide-react';
import { cx } from '../lib/format';
import type { Activity, User } from '../types';

export const spring = { type: 'spring', stiffness: 380, damping: 30 } as const;
export const easeOut = { duration: 0.35, ease: [0.22, 1, 0.36, 1] } as const;

/** Accessible modal: backdrop, centered, max-height scroll, closes on X / Esc / outside click. */
export function Modal({ open, onClose, title, children, size = 'md', footer, labelledBy }: {
  open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl'; footer?: ReactNode; labelledBy?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  // keep latest onClose in a ref so the effect below runs only when the modal opens/closes
  // (re-running it on every render stole focus from inputs → "typing one letter at a time" bug)
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => { if (!panel.current?.contains(document.activeElement)) panel.current?.focus(); }, 30);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby={labelledBy}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div className="absolute inset-0 bg-navy/45 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div ref={panel} tabIndex={-1}
            className={cx('relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-3xl bg-white shadow-lift outline-none', w)}
            initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} transition={spring}>
            {title !== undefined && (
              <div className="flex items-center justify-between gap-3 border-b border-navy/5 px-5 py-4 sm:px-6">
                <h2 id={labelledBy} className="text-lg font-bold">{title}</h2>
                <CloseButton onClick={onClose} />
              </div>
            )}
            {title === undefined && <CloseButton onClick={onClose} className="absolute right-3 top-3 z-10" />}
            <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            {footer && <div className="border-t border-navy/5 bg-ice/40 px-5 py-3.5 sm:px-6">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function CloseButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button onClick={onClick} aria-label="ปิด" className={cx('grid h-9 w-9 place-items-center rounded-full bg-ice text-navy transition hover:rotate-90 hover:bg-soft', className)}>
      <X size={18} />
    </button>
  );
}

export function Avatar({ user, size = 36 }: { user?: Pick<User, 'name' | 'avatar_color'> | null; size?: number }) {
  const initial = user?.name.replace(/^ครู|^แอดมิน/, '').trim().charAt(0) || '?';
  return (
    <span className="inline-grid shrink-0 place-items-center rounded-full font-head font-bold text-white ring-2 ring-white"
      style={{ width: size, height: size, background: user?.avatar_color ?? '#90c3ea', fontSize: size * 0.42 }} aria-hidden>
      {initial}
    </span>
  );
}

export function CoinIcon({ type, size = 16 }: { type: 'paid' | 'free'; size?: number }) {
  return (
    <span className={cx('inline-grid place-items-center rounded-full', type === 'paid' ? 'bg-gold text-white' : 'bg-silver text-white')} style={{ width: size + 4, height: size + 4 }}>
      <Coins size={size - 4} strokeWidth={2.5} />
    </span>
  );
}

export function PriceBadge({ a, compact }: { a: Activity; compact?: boolean }) {
  if (a.price_paid_coins === 0) return <span className="rounded-full bg-success/15 px-2.5 py-0.5 font-head text-xs font-bold text-green-700">ฟรี</span>;
  return (
    <span className="inline-flex items-center gap-1.5 font-head text-xs font-bold">
      <span className="inline-flex items-center gap-1 text-amber-600"><CoinIcon type="paid" size={12} />{a.price_paid_coins}</span>
      {a.allow_free_coins && a.price_free_coins != null && !compact && (
        <><span className="text-slate-300">/</span><span className="inline-flex items-center gap-1 text-slate-500"><CoinIcon type="free" size={12} />{a.price_free_coins}</span></>
      )}
    </span>
  );
}

export function Stars({ value, size = 14, onChange }: { value: number; size?: number; onChange?: (v: number) => void }) {
  return (
    <span className="inline-flex items-center gap-0.5" role={onChange ? 'radiogroup' : undefined} aria-label={`${value.toFixed(1)} ดาว`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" disabled={!onChange} onClick={() => onChange?.(i)} aria-label={`${i} ดาว`}
          className={cx('transition', onChange && 'hover:scale-125 active:scale-90')}>
          <Star size={size} className={i <= Math.round(value) ? 'fill-gold text-gold' : 'text-slate-300'} />
        </button>
      ))}
    </span>
  );
}

/** Generated cover art (no external images → works offline). */
export function Cover({ a, className, watermark }: { a: Pick<Activity, 'cover_hue' | 'cover_emoji' | 'title'>; className?: string; watermark?: boolean }) {
  const h = a.cover_hue ?? 200;
  return (
    <div className={cx('relative overflow-hidden', className)}
      style={{ background: `radial-gradient(circle at 20% 15%, hsl(${h} 90% 92%), transparent 55%), linear-gradient(135deg, hsl(${h} 75% 82%), hsl(${(h + 40) % 360} 70% 72%))` }}>
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/25" />
      <div className="absolute -bottom-8 left-6 h-20 w-20 rounded-full bg-peach/50" />
      <span className="absolute inset-0 grid place-items-center text-5xl drop-shadow-sm transition-transform duration-500 group-hover:scale-110">{a.cover_emoji ?? '📘'}</span>
      {watermark && <Watermark />}
    </div>
  );
}

const HUE_MAX = 359;
const HUE_PRESETS = [
  { hue: 0, name: 'แดง' }, { hue: 28, name: 'ส้ม' }, { hue: 50, name: 'เหลือง' }, { hue: 90, name: 'เขียวอ่อน' }, { hue: 140, name: 'เขียว' },
  { hue: 175, name: 'เขียวน้ำทะเล' }, { hue: 200, name: 'ฟ้า' }, { hue: 230, name: 'น้ำเงิน' }, { hue: 270, name: 'ม่วง' }, { hue: 320, name: 'ชมพู' },
];
const hueColor = (h: number) => `hsl(${h} 80% 62%)`;
const hueDistance = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
const HUE_TRACK = `linear-gradient(90deg, ${Array.from({ length: 13 }, (_, i) => hueColor(i * 30)).join(', ')})`;

/** Rainbow color bar: drag, tap anywhere, use arrow keys, or pick a preset. The thumb is filled with the selected color. */
export function HueSlider({ value, onChange, label }: { value: number; onChange: (hue: number) => void; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const hue = Number.isFinite(value) ? Math.min(HUE_MAX, Math.max(0, Math.round(value))) : 200;
  const nearest = HUE_PRESETS.reduce((best, p) => (hueDistance(p.hue, hue) < hueDistance(best.hue, hue) ? p : best));
  const pick = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    onChange(Math.round(Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * HUE_MAX));
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const next = { ArrowRight: hue + 5, ArrowUp: hue + 5, ArrowLeft: hue - 5, ArrowDown: hue - 5, PageUp: hue + 30, PageDown: hue - 30, Home: 0, End: HUE_MAX }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onChange(Math.min(HUE_MAX, Math.max(0, next)));
  };
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-navy">
        <span>{label}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ice px-2.5 py-0.5 text-xs"><span className="h-3.5 w-3.5 rounded-full ring-1 ring-navy/20" style={{ background: hueColor(hue) }} />{nearest.name}</span>
      </div>
      <div role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={HUE_MAX} aria-valuenow={hue} aria-valuetext={nearest.name}
        className="cursor-pointer touch-none select-none rounded-full px-3.5 py-1"
        onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); pick(e.clientX); }}
        onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e.clientX); }}
        onKeyDown={onKeyDown}>
        <div className="-mx-3.5 rounded-full px-3.5 ring-1 ring-navy/10" style={{ background: `${HUE_TRACK} content-box, linear-gradient(90deg, ${hueColor(0)} 50%, ${hueColor(360)} 50%)` }}>
          <div ref={track} className="relative h-5">
            <span className="pointer-events-none absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow-lift ring-2 ring-navy" style={{ left: `${(hue / HUE_MAX) * 100}%`, background: hueColor(hue) }} />
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {HUE_PRESETS.map((p) => (
          <button key={p.hue} type="button" onClick={() => onChange(p.hue)} title={p.name} aria-label={`สี${p.name}`} aria-pressed={p.hue === hue}
            className={cx('h-7 w-7 rounded-full transition hover:scale-110', p.hue === hue ? 'ring-2 ring-navy ring-offset-2' : 'ring-1 ring-navy/15')} style={{ background: hueColor(p.hue) }} />
        ))}
      </div>
    </div>
  );
}

export function Watermark() {
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden" aria-hidden>
      <div className="flex -rotate-[24deg] flex-col gap-6 opacity-30">
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className="whitespace-nowrap font-head text-lg font-extrabold tracking-widest text-navy">ตัวอย่าง · ครูลงมือ · PREVIEW · ครูลงมือ · ตัวอย่าง</span>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ emoji = '🌱', title, hint, action }: { emoji?: string; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-3xl border-2 border-dashed border-navy/10 bg-white/50 px-6 py-12 text-center">
      <div className="mb-2 text-4xl">{emoji}</div>
      <p className="font-head font-semibold text-navy">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-slate-500">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, sub, right }: { children: ReactNode; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-xl font-bold sm:text-2xl">{children}</h2>
        {sub && <p className="font-head text-sm font-medium text-slate-500">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

/** Page wrapper with fade + subtle slide transition. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.main initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={easeOut}
      className={cx('mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6', className)}>
      {children}
    </motion.main>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-success' : 'bg-slate-300')}>
        <motion.span layout transition={spring} className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow" style={{ left: checked ? 22 : 2 }} />
      </button>
    </label>
  );
}
