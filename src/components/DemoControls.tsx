import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Coins, FlaskConical, RotateCcw, Shuffle, Wifi, WifiOff, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { dataService } from '../services/dataService';
import { cx } from '../lib/format';
import { navigate } from '../store/router';
import type { Role } from '../types';
import { spring } from './ui';
import { DEMO_USER_IDS } from '../services/seed';

export function DemoControls() {
  const { me, run, online, setOnline, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const roles: { r: Role; label: string }[] = [{ r: 'teacher', label: 'ครูทั่วไป' }, { r: 'creator', label: 'ครีเอเตอร์' }, { r: 'admin', label: 'แอดมิน' }];
  return (
    <div data-demo-controls className="no-print fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.96 }} transition={spring}
            className="w-72 origin-bottom-right rounded-3xl bg-white p-4 shadow-lift ring-1 ring-navy/10">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-head font-bold text-navy">Demo Controls</p>
              <button onClick={() => setOpen(false)} aria-label="ปิด" className="rounded-full p-1 text-slate-400 hover:bg-ice"><X size={16} /></button>
            </div>
            <p className="mb-1.5 text-xs font-semibold text-slate-500">สลับบทบาท</p>
            <div className="mb-3 grid grid-cols-3 gap-1 rounded-full bg-ice p-1">
              {roles.map(({ r, label }) => (
                <button key={r} onClick={() => { run(() => dataService.quickLogin(r), `สลับเป็น${label}แล้ว`); if (r === 'admin') navigate('/admin'); }}
                  className={cx('rounded-full py-1.5 text-xs font-bold transition', me?.id === DEMO_USER_IDS[r] ? 'bg-navy text-white' : 'text-navy hover:bg-white')}>{label}</button>
              ))}
            </div>
            <div className="space-y-2">
              <button disabled={!me} onClick={() => run(() => dataService.grantDemoCoins(me!.id, 50, 20), '+50 เหรียญเติม และ +20 เหรียญฟรี')} className="btn-ghost w-full justify-start"><Coins size={16} className="text-gold" />เติมเหรียญด่วน (+50 / +20)</button>
              <button onClick={() => run(() => dataService.randomizeMissions(), 'สุ่มภารกิจสัปดาห์ใหม่แล้ว').then(() => navigate('/missions'))} className="btn-ghost w-full justify-start"><Shuffle size={16} />สุ่มภารกิจสัปดาห์ใหม่</button>
              <button onClick={() => setOnline(!online)} className={cx('btn w-full justify-start ring-1', online ? 'bg-white text-navy ring-navy/10 hover:bg-ice' : 'bg-amber-100 text-amber-800 ring-amber-300')}>
                {online ? <Wifi size={16} /> : <WifiOff size={16} />}{online ? 'ออนไลน์ (กดเพื่อจำลองออฟไลน์)' : 'ออฟไลน์อยู่ (กดเพื่อกลับออนไลน์)'}
              </button>
              {!confirmReset ? (
                <button onClick={() => setConfirmReset(true)} className="btn w-full justify-start bg-rose-50 text-rose-600 hover:bg-rose-100"><RotateCcw size={16} />รีเซ็ตข้อมูลจำลอง</button>
              ) : (
                <div className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">
                  ล้างข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้น?
                  <div className="mt-2 flex gap-2">
                    <button className="btn-ghost flex-1 !py-1.5" onClick={() => setConfirmReset(false)}>ยกเลิก</button>
                    <button className="btn-danger flex-1 !py-1.5" onClick={async () => { await dataService.resetDemo(); await dataService.quickLogin('teacher'); setConfirmReset(false); toast('รีเซ็ตข้อมูลแล้ว เข้าสู่ระบบเป็นครูมะลิ', 'info'); setTimeout(() => window.location.reload(), 400); }}>รีเซ็ต</button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }} onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex items-center gap-2 rounded-full bg-peach px-4 py-3 font-head text-sm font-bold text-navy shadow-lift ring-2 ring-white">
        <FlaskConical size={18} />Demo{!online && <span className="h-2 w-2 rounded-full bg-amber-500" />}
      </motion.button>
    </div>
  );
}
