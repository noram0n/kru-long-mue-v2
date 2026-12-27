import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Crown, GraduationCap, Loader2, QrCode, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { dataService } from '../services/dataService';
import { Modal, CoinIcon } from './ui';
import { PURPOSES, SUBJECTS } from '../lib/labels';
import { cx } from '../lib/format';
import type { Grade, Purpose, Role, Subject } from '../types';

/* ---------------- Auth (mock) ---------------- */
export function AuthModal() {
  const { authOpen, setAuthOpen, run } = useApp();
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [f, setF] = useState({ name: '', school: '', email: '' });
  const [busy, setBusy] = useState(false);
  const quick = async (role: Role) => {
    await run(() => dataService.quickLogin(role), (u) => `เข้าสู่ระบบเป็น ${u.name}`);
    setAuthOpen(false);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await run(() => dataService.login({ email: f.email, name: mode === 'signup' ? f.name : undefined, school_name: f.school }), (r) => (r.isNew ? `ยินดีต้อนรับ ${r.user.name}!` : `ยินดีต้อนรับกลับ ${r.user.name}`));
    setBusy(false);
    if (r) setAuthOpen(false);
  };
  const roles: { role: Role; label: string; desc: string; icon: JSX.Element }[] = [
    { role: 'teacher', label: 'ครูทั่วไป', desc: 'ครูมะลิ · เหรียญเติม 20 / ฟรี 15', icon: <GraduationCap size={20} /> },
    { role: 'creator', label: 'ครีเอเตอร์', desc: 'ครูสมชาย · มีผลงานและรายได้', icon: <Crown size={20} /> },
    { role: 'admin', label: 'แอดมิน', desc: 'จัดการรายงานและการถอนเงิน', icon: <ShieldCheck size={20} /> },
  ];
  return (
    <Modal open={authOpen} onClose={() => setAuthOpen(false)} size="md" title={mode === 'signup' ? 'สมัครสมาชิกครูลงมือ' : 'เข้าสู่ระบบ'}>
      <div className="mb-5 grid grid-cols-2 rounded-full bg-ice p-1">
        {(['signup', 'login'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={cx('relative rounded-full py-2 font-head text-sm font-bold', mode === m ? 'text-white' : 'text-navy')}>
            {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-full bg-navy" />}
            <span className="relative">{m === 'signup' ? 'สมัครใหม่' : 'มีบัญชีแล้ว'}</span>
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-3">
        {mode === 'signup' && (
          <>
            <div><label className="label" htmlFor="a-name">ชื่อที่ใช้แสดง</label><input id="a-name" className="input" placeholder="เช่น ครูใจดี มีสุข" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="a-school">ชื่อโรงเรียน</label><input id="a-school" className="input" placeholder="เช่น โรงเรียนบ้านหนองบัว" value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })} /></div>
          </>
        )}
        <div><label className="label" htmlFor="a-email">อีเมล</label><input id="a-email" type="email" className="input" placeholder="you@school.ac.th" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></div>
        <p className="text-xs text-slate-500">{mode === 'login' ? 'ระบบจำลอง: ใส่อีเมลที่เคยสมัครไว้ (เช่น mali@school.ac.th) ไม่ต้องใช้รหัสผ่าน' : 'สมาชิกใหม่รับเหรียญเติม 20 + เหรียญฟรี 15 ไว้ทดลอง (โหมดจำลอง)'}</p>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Loader2 className="animate-spin" size={16} />}{mode === 'signup' ? 'สมัครและเริ่มใช้งาน' : 'เข้าสู่ระบบ'}</button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />หรือสลับบัญชีทดลองด่วน<span className="h-px flex-1 bg-slate-200" /></div>
      <div className="grid gap-2 sm:grid-cols-3">
        {roles.map((r) => (
          <button key={r.role} onClick={() => quick(r.role)} className="group rounded-2xl bg-ice/60 p-3 text-left ring-1 ring-navy/5 transition hover:-translate-y-0.5 hover:bg-ice hover:shadow-card">
            <span className="mb-1 inline-grid h-9 w-9 place-items-center rounded-xl bg-white text-navy">{r.icon}</span>
            <p className="font-head text-sm font-bold text-navy">{r.label}</p>
            <p className="text-[11px] leading-tight text-slate-500">{r.desc}</p>
          </button>
        ))}
      </div>
    </Modal>
  );
}

/* ---------------- Onboarding ---------------- */
export function OnboardingModal() {
  const { me, run } = useApp();
  const open = !!me && !me.onboarded;
  const [step, setStep] = useState(0);
  const [purposes, setPurposes] = useState<Purpose[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const toggle = <T,>(arr: T[], v: T, set: (x: T[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const can = [purposes.length > 0, grades.length > 0, subjects.length > 0][step];
  const finish = () => run(() => dataService.completeOnboarding(me!.id, { purposes, grades, subjects }), 'ตั้งค่าเสร็จแล้ว! หน้าแรกจัดฟีดตามที่คุณเลือก');
  return (
    <Modal open={open} onClose={() => {}} size="md" title={<span className="flex items-center gap-2"><Sparkles size={18} className="text-gold" />ตั้งค่าเป้าหมายการสอน</span>}
      footer={
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className={cx('h-2 rounded-full transition-all', i === step ? 'w-6 bg-navy' : 'w-2 bg-navy/20')} />)}</div>
          <div className="flex gap-2">
            {step > 0 && <button className="btn-ghost" onClick={() => setStep(step - 1)}>ย้อนกลับ</button>}
            <button className="btn-primary" disabled={!can} onClick={() => (step < 2 ? setStep(step + 1) : finish())}>{step < 2 ? 'ถัดไป' : 'เริ่มใช้งาน'}</button>
          </div>
        </div>
      }>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
          {step === 0 && (
            <>
              <p className="mb-3 font-head font-semibold text-navy">คุณมาที่ครูลงมือเพื่อ... (เลือกได้หลายข้อ)</p>
              <div className="grid grid-cols-2 gap-2">
                {PURPOSES.map((p) => (
                  <button key={p.id} onClick={() => toggle(purposes, p.id, setPurposes)} className={cx('rounded-2xl p-4 text-left ring-2 transition', purposes.includes(p.id) ? 'bg-ice ring-navy' : 'bg-white ring-navy/10 hover:ring-sky')}>
                    <span className="text-2xl">{p.emoji}</span><p className="mt-1 font-semibold text-navy">{p.label}</p>
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <p className="mb-1 font-head font-semibold text-navy">สอนระดับชั้นไหนบ้าง?</p>
              <p className="mb-3 text-sm text-slate-500">ห้องเรียนรวมหลายชั้น ติ๊กได้ทุกชั้นที่สอนพร้อมกัน</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {([1, 2, 3, 4, 5, 6] as Grade[]).map((g) => (
                  <button key={g} onClick={() => toggle(grades, g, setGrades)} className={cx('rounded-2xl py-4 font-head text-lg font-bold ring-2 transition', grades.includes(g) ? 'bg-navy text-white ring-navy' : 'bg-white text-navy ring-navy/10 hover:ring-sky')}>ป.{g}</button>
                ))}
              </div>
              {grades.length > 1 && <p className="mt-3 rounded-xl bg-peach/50 px-3 py-2 text-sm text-navy">✨ ระบบจะแนะนำกิจกรรมที่เหมาะกับห้องรวมหลายชั้นให้เป็นพิเศษ</p>}
            </>
          )}
          {step === 2 && (
            <>
              <p className="mb-3 font-head font-semibold text-navy">กลุ่มสาระที่สอน</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {SUBJECTS.map((s) => (
                  <button key={s.id} onClick={() => toggle(subjects, s.id, setSubjects)} className={cx('flex items-center gap-2 rounded-2xl px-3 py-3 text-left text-sm font-semibold ring-2 transition', subjects.includes(s.id) ? 'bg-ice text-navy ring-navy' : 'bg-white text-navy ring-navy/10 hover:ring-sky')}>
                    <span className="text-lg">{s.emoji}</span>{s.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </Modal>
  );
}

/* ---------------- Top-up (PromptPay mock) ---------------- */
const PACKS = [
  { coins: 50, price: 50 }, { coins: 100, price: 100, tag: 'ยอดนิยม' }, { coins: 220, price: 200, tag: '+10%' }, { coins: 600, price: 500, tag: '+20%' },
];
function FakeQR({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return Array.from({ length: 21 * 21 }, (_, i) => { h = (h * 1103515245 + 12345) >>> 0; const x = i % 21, y = Math.floor(i / 21);
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      if (finder) { const fx = x > 13 ? x - 14 : x, fy = y > 13 ? y - 14 : y; return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
      return (h >> 16) % 2 === 0; });
  }, [seed]);
  return (
    <div className="grid aspect-square w-48 grid-cols-[repeat(21,1fr)] gap-0 rounded-xl bg-white p-3 ring-1 ring-navy/10">
      {cells.map((on, i) => <span key={i} className={on ? 'bg-navy' : 'bg-white'} />)}
    </div>
  );
}
export function TopUpModal() {
  const { topUpOpen, setTopUpOpen, me, run } = useApp();
  const [pack, setPack] = useState(1);
  const [stage, setStage] = useState<'pick' | 'qr' | 'done'>('pick');
  const [ref, setRef] = useState('');
  const [left, setLeft] = useState(300);
  useEffect(() => { if (topUpOpen) { setStage('pick'); } }, [topUpOpen]);
  useEffect(() => { if (stage !== 'qr') return; const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000); return () => clearInterval(t); }, [stage]);
  if (!me) return null;
  const p = PACKS[pack];
  const pay = async () => {
    const r = await run(() => dataService.topUp(me.id, p.coins, ref));
    if (r !== undefined) setStage('done');
  };
  return (
    <Modal open={topUpOpen} onClose={() => setTopUpOpen(false)} size="md" title="เติมเหรียญ">
      {stage === 'pick' && (
        <>
          <p className="mb-3 text-sm text-slate-600">เหรียญเติม (สีทอง) ใช้ปลดล็อกสื่อเสียเงินได้ทุกรายการ และเป็นรายได้จริงให้ครูผู้สร้าง · 1 เหรียญ = 1 บาท</p>
          <div className="grid grid-cols-2 gap-3">
            {PACKS.map((x, i) => (
              <button key={i} onClick={() => setPack(i)} className={cx('relative rounded-2xl p-4 text-left ring-2 transition', pack === i ? 'bg-amber-50 ring-gold' : 'bg-white ring-navy/10 hover:ring-gold/50')}>
                {x.tag && <span className="absolute right-2 top-2 rounded-full bg-peach px-2 py-0.5 text-[11px] font-bold text-navy">{x.tag}</span>}
                <span className="flex items-center gap-2 font-head text-2xl font-extrabold text-navy"><CoinIcon type="paid" size={20} />{x.coins}</span>
                <span className="text-sm text-slate-500">{x.price} บาท</span>
              </button>
            ))}
          </div>
          <button className="btn-primary mt-5 w-full py-3" onClick={() => { setRef(`PP${Date.now().toString().slice(-8)}`); setLeft(300); setStage('qr'); }}><QrCode size={18} />ชำระด้วย PromptPay {p.price} บาท</button>
        </>
      )}
      {stage === 'qr' && (
        <div className="flex flex-col items-center text-center">
          <div className="mb-2 rounded-xl bg-[#113566] px-4 py-1.5 font-head text-sm font-bold text-white">PromptPay · พร้อมเพย์ (จำลอง)</div>
          <FakeQR seed={ref} />
          <p className="mt-3 font-head text-2xl font-extrabold text-navy">฿{p.price.toFixed(2)}</p>
          <p className="text-xs text-slate-500">อ้างอิง {ref} · หมดอายุใน {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
          <p className="mt-3 text-sm text-slate-600">สแกนด้วยแอปธนาคาร แล้วกด "ฉันชำระเงินแล้ว" (ระบบจำลองจะยืนยันทันที)</p>
          <div className="mt-4 flex w-full gap-2">
            <button className="btn-ghost flex-1" onClick={() => setStage('pick')}>เปลี่ยนแพ็กเกจ</button>
            <button className="btn-green flex-1" onClick={pay}>ฉันชำระเงินแล้ว</button>
          </div>
        </div>
      )}
      {stage === 'done' && (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center py-6 text-center">
          <CheckCircle2 size={56} className="text-success" />
          <p className="mt-3 font-head text-xl font-bold text-navy">เติมสำเร็จ +{p.coins} เหรียญเติม</p>
          <p className="text-sm text-slate-500">บันทึกลงประวัติธุรกรรม (Coin Ledger) แล้ว</p>
          <button className="btn-primary mt-5" onClick={() => setTopUpOpen(false)}>เยี่ยมเลย</button>
        </motion.div>
      )}
    </Modal>
  );
}

/* ---------------- Report / Refund ---------------- */
const REASONS = {
  activity: ['ไฟล์ชำรุด/เปิดไม่ได้', 'เนื้อหาไม่ตรงปก', 'ละเมิดลิขสิทธิ์', 'เนื้อหาไม่เหมาะสม', 'อื่น ๆ'],
  review: ['สแปม/โฆษณา', 'ข้อความไม่สุภาพ', 'รีวิวไม่ตรงกับกิจกรรม', 'อื่น ๆ'],
  qa: ['สแปม/โฆษณา', 'ข้อความไม่สุภาพ', 'อื่น ๆ'],
};
export function ReportModal() {
  const { reportTarget, openReport, me, run } = useApp();
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [refund, setRefund] = useState(false);
  useEffect(() => { setReason(''); setDetail(''); setRefund(false); }, [reportTarget]);
  if (!reportTarget || !me) return null;
  const submit = async () => {
    const r = await run(() => dataService.report(me.id, { target_type: reportTarget.type, target_id: reportTarget.id, reason, detail, request_refund: refund }),
      refund ? 'ส่งคำขอคืนเหรียญแล้ว ทีมงานจะตรวจสอบภายใน 3 วันทำการ' : 'ส่งรายงานแล้ว ขอบคุณที่ช่วยดูแลชุมชน');
    if (r !== undefined) openReport(null);
  };
  return (
    <Modal open onClose={() => openReport(null)} size="sm" title={reportTarget.type === 'activity' ? 'รายงานปัญหา / ขอคืนเหรียญ' : 'รายงานความไม่เหมาะสม'}
      footer={<div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => openReport(null)}>ยกเลิก</button><button className="btn-danger" disabled={!reason} onClick={submit}>ส่งรายงาน</button></div>}>
      <div className="space-y-2">
        {REASONS[reportTarget.type].map((r) => (
          <label key={r} className={cx('flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ring-1 transition', reason === r ? 'bg-rose-50 ring-rose-300' : 'ring-navy/10 hover:bg-ice/50')}>
            <input type="radio" name="reason" className="accent-rose-500" checked={reason === r} onChange={() => setReason(r)} />{r}
          </label>
        ))}
      </div>
      <textarea className="input mt-3 min-h-20" placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)" value={detail} onChange={(e) => setDetail(e.target.value)} />
      {reportTarget.allowRefund && (
        <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl bg-amber-50 p-3 text-sm ring-1 ring-amber-200">
          <input type="checkbox" className="mt-1 accent-amber-500" checked={refund} onChange={(e) => setRefund(e.target.checked)} />
          <span><b className="text-navy">ขอคืนเหรียญ (Refund Policy)</b><br /><span className="text-slate-600">กรณีไฟล์ชำรุดหรือเนื้อหาไม่ตรงปก แอดมินจะตรวจสอบและคืนเหรียญประเภทเดียวกับที่ใช้ปลดล็อก</span></span>
        </label>
      )}
    </Modal>
  );
}

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 top-20 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: -16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.97 }}
            className={cx('pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lift',
              t.kind === 'success' && 'bg-white text-navy ring-1 ring-success/30', t.kind === 'error' && 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', t.kind === 'info' && 'bg-navy text-white')}>
            {t.kind === 'success' && <Check size={16} className="text-success" />}{t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
