import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, CloudOff, FileText, Film, Image as ImageIcon, Link2, Loader2, Plus, Presentation, Save, Trash2, XCircle } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { dataService, type ActivityInput } from '../services/dataService';
import { clearDraft, loadDraft, useAutoSave } from '../services/drafts';
import { Cover, HueSlider, Modal, CoinIcon, Toggle } from './ui';
import { CATEGORIES, FILE_LABEL, MATERIALS, SUBJECTS } from '../lib/labels';
import { normalizePrice, FREE_COIN_MAX_PAID_PRICE, MIN_PAID_PRICE } from '../lib/coins';
import { cx, timeAgo } from '../lib/format';
import type { FileType, Grade } from '../types';

const EMOJIS = ['📘', '🧪', '🔢', '🌱', '🎨', '🗺️', '🧴', '🎋', '🧵', '📦', '🐛', '🌏', '🎵', '🚀'];
const blank = (): ActivityInput => ({
  title: '', description: '', category_type: 'handson', price_paid_coins: 0, allow_free_coins: true, is_multigrade: false, grade_levels: [], subjects: [], local_materials: [],
  multigrade_tips: '', objectives: [''], steps: ['', ''], duration_minutes: 45, cover_emoji: '📘', cover_hue: 200, files: [],
});
const STEPS = ['ข้อมูลพื้นฐาน', 'ประเภทและแท็ก', 'แนบไฟล์', 'ตั้งราคาและเผยแพร่'];
const FILE_ICON: Record<FileType, JSX.Element> = { pdf: <FileText size={16} />, ppt: <Presentation size={16} />, image: <ImageIcon size={16} />, video: <Film size={16} />, canva: <Link2 size={16} /> };

export function UploadWizard() {
  const { upload, openUpload, db, me, run, online } = useApp();
  const open = !!upload && !!me;
  const key = `upload:${upload?.editId ?? 'new'}`;
  const [f, setF] = useState<ActivityInput>(blank);
  const [step, setStep] = useState(0);
  const [canva, setCanva] = useState('');
  const [health, setHealth] = useState<{ ok: boolean; message: string } | 'checking' | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !db) return;
    setStep(0); setHealth(null); setCanva('');
    const saved = loadDraft<ActivityInput>(key);
    if (saved) { setF(saved.data); return; }
    const a = upload?.editId ? db.activities.find((x) => x.id === upload.editId) : undefined;
    if (a) {
      setF({
        id: a.id, title: a.title, description: a.description, category_type: a.category_type, price_paid_coins: a.price_paid_coins, allow_free_coins: a.allow_free_coins || a.price_paid_coins === 0,
        is_multigrade: a.is_multigrade, grade_levels: a.grade_levels, subjects: a.subjects, local_materials: a.local_materials, multigrade_tips: a.multigrade_tips ?? '',
        objectives: a.objectives?.length ? a.objectives : [''], steps: a.steps?.length ? a.steps : [''], duration_minutes: a.duration_minutes ?? 45, cover_emoji: a.cover_emoji ?? '📘', cover_hue: a.cover_hue ?? 200,
        files: db.activity_files.filter((x) => x.activity_id === a.id).map((x) => ({ file_type: x.file_type, file_name: x.file_name ?? x.file_type, canva_link: x.canva_link })),
      });
    } else setF(blank());
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const savedAt = useAutoSave(key, f, open);
  if (!open) return null;

  const isPaid = f.price_paid_coins > 0;
  const price = normalizePrice({ price_paid_coins: f.price_paid_coins, allow_free_coins: f.allow_free_coins });
  const set = <K extends keyof ActivityInput>(k: K, v: ActivityInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const stepValid = [f.title.trim().length >= 4 && f.description.trim().length >= 20, f.grade_levels.length > 0 && f.subjects.length > 0, f.files.length > 0, true];

  const save = async (publish: boolean) => {
    setBusy(true);
    const r = await run(() => dataService.saveActivity(me!.id, { ...f, price_paid_coins: price.price_paid_coins, allow_free_coins: price.allow_free_coins }, publish),
      publish ? 'เผยแพร่ผลงานแล้ว! 🎉' : 'บันทึกฉบับร่างแล้ว');
    setBusy(false);
    if (r) { clearDraft(key); openUpload(null); }
  };
  const addFile = (file_type: FileType, file_name: string, canva_link?: string) => setF((x) => ({ ...x, files: [...x.files, { file_type, file_name, canva_link: canva_link ?? null }] }));
  const checkCanva = async () => { setHealth('checking'); setHealth(await dataService.checkLinkHealth(canva)); };

  const renderList = (k: 'objectives' | 'steps', label: string, ph: string) => (
    <div>
      <span className="label">{label}</span>
      <div className="space-y-2">
        {f[k].map((v, i) => (
          <div key={i} className="flex gap-2">
            <span className="mt-2.5 w-5 shrink-0 text-center font-head text-sm font-bold text-navy/50">{i + 1}</span>
            <input className="input" value={v} placeholder={ph} onChange={(e) => set(k, f[k].map((x, j) => (j === i ? e.target.value : x)))} />
            {f[k].length > 1 && <button onClick={() => set(k, f[k].filter((_, j) => j !== i))} className="px-2 text-slate-400 hover:text-rose-500" aria-label="ลบ"><Trash2 size={16} /></button>}
          </div>
        ))}
        <button onClick={() => set(k, [...f[k], ''])} className="inline-flex items-center gap-1 text-sm font-semibold text-navy hover:underline"><Plus size={14} />เพิ่มข้อ</button>
      </div>
    </div>
  );

  return (
    <Modal open onClose={() => openUpload(null)} size="lg" title={upload?.editId ? 'แก้ไขผลงาน' : 'สร้างผลงานใหม่'}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            {online ? <Save size={13} className="text-success" /> : <CloudOff size={13} className="text-amber-500" />}
            {savedAt ? `Auto-saved ${timeAgo(savedAt)}` : 'Auto-save เปิดอยู่'}{!online && ' · ออฟไลน์ (ร่างปลอดภัยในเครื่อง)'}
          </span>
          <div className="flex gap-2">
            {step > 0 && <button className="btn-ghost" onClick={() => setStep(step - 1)}>ย้อนกลับ</button>}
            {step < 3 ? (
              <button className="btn-primary" disabled={!stepValid[step]} onClick={() => setStep(step + 1)}>ถัดไป</button>
            ) : (
              <>
                <button className="btn-ghost" disabled={busy} onClick={() => save(false)}>บันทึกฉบับร่าง</button>
                <button className="btn-green" disabled={busy || !stepValid.every(Boolean)} onClick={() => save(true)}>{busy && <Loader2 size={15} className="animate-spin" />}เผยแพร่</button>
              </>
            )}
          </div>
        </div>
      }>
      <ol className="mb-5 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button onClick={() => (i <= step || stepValid.slice(0, i).every(Boolean)) && setStep(i)} className="w-full text-left">
              <span className={cx('block h-1.5 rounded-full transition-colors', i <= step ? 'bg-navy' : 'bg-navy/10')} />
              <span className={cx('mt-1.5 block text-[11px] font-semibold sm:text-xs', i === step ? 'text-navy' : 'text-slate-400')}>{i + 1}. {s}</span>
            </button>
          </li>
        ))}
      </ol>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }} className="space-y-4">
          {step === 0 && (
            <>
              <div className="flex gap-4">
                <Cover a={{ title: f.title, cover_emoji: f.cover_emoji, cover_hue: f.cover_hue }} className="h-24 w-32 shrink-0 rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <span className="label">ปกผลงาน</span>
                  <div className="flex flex-wrap gap-1">{EMOJIS.map((e) => <button key={e} onClick={() => set('cover_emoji', e)} className={cx('h-8 w-8 rounded-lg text-lg transition', f.cover_emoji === e ? 'bg-navy/10 ring-2 ring-navy' : 'hover:bg-ice')}>{e}</button>)}</div>
                </div>
              </div>
              <HueSlider value={f.cover_hue} onChange={(h) => set('cover_hue', h)} label="สีปก" />
              <div><label className="label" htmlFor="w-title">ชื่อผลงาน *</label><input id="w-title" className="input" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="เช่น เครื่องกรองน้ำจากขวดพลาสติก" /></div>
              <div><label className="label" htmlFor="w-desc">คำอธิบาย * <span className="font-normal text-slate-400">(อย่างน้อย 20 ตัวอักษร)</span></label><textarea id="w-desc" className="input min-h-24" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="กิจกรรมนี้ทำอะไร เด็กได้เรียนรู้อะไร" /></div>
              <div><label className="label" htmlFor="w-tips">คำแนะนำสำหรับห้องเรียนรวมหลายชั้น</label><textarea id="w-tips" className="input min-h-20" value={f.multigrade_tips} onChange={(e) => set('multigrade_tips', e.target.value)} placeholder="เช่น ให้พี่ ป.5 อ่านคำสั่ง น้อง ป.3 ทำหน้าที่จดบันทึก" /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                {renderList('objectives', 'วัตถุประสงค์', 'ผู้เรียนสามารถ...')}
                {renderList('steps', 'ขั้นตอนการสอน', 'ขั้นที่...')}
              </div>
              <div className="w-40"><label className="label" htmlFor="w-dur">เวลาที่ใช้ (นาที)</label><input id="w-dur" type="number" min={10} step={5} className="input" value={f.duration_minutes} onChange={(e) => set('duration_minutes', Number(e.target.value))} /></div>
            </>
          )}
          {step === 1 && (
            <>
              <div>
                <span className="label">ประเภทผลงาน</span>
                <div className="grid grid-cols-3 gap-2">{CATEGORIES.map((c) => <button key={c.id} onClick={() => set('category_type', c.id)} className={cx('rounded-2xl py-3 font-semibold ring-2 transition', f.category_type === c.id ? 'bg-navy text-white ring-navy' : 'bg-white text-navy ring-navy/10 hover:ring-sky')}>{c.label}</button>)}</div>
              </div>
              <div>
                <span className="label">ระดับชั้น *</span>
                <div className="flex flex-wrap gap-2">{([1, 2, 3, 4, 5, 6] as Grade[]).map((g) => <button key={g} onClick={() => set('grade_levels', toggleIn(f.grade_levels, g))} className={f.grade_levels.includes(g) ? 'chip-on' : 'chip-off'}>ป.{g}</button>)}</div>
              </div>
              <Toggle checked={f.is_multigrade} onChange={(v) => set('is_multigrade', v)} label={<span className="font-semibold text-navy">เหมาะกับห้องเรียนรวมหลายชั้น</span>} />
              <div>
                <span className="label">กลุ่มสาระ *</span>
                <div className="flex flex-wrap gap-2">{SUBJECTS.map((s) => <button key={s.id} onClick={() => set('subjects', toggleIn(f.subjects, s.id))} className={f.subjects.includes(s.id) ? 'chip-on' : 'chip-off'}>{s.emoji} {s.label}</button>)}</div>
              </div>
              <div>
                <span className="label">วัสดุท้องถิ่นที่ใช้</span>
                <div className="flex flex-wrap gap-2">{MATERIALS.map((m) => <button key={m.id} onClick={() => set('local_materials', toggleIn(f.local_materials, m.id))} className={f.local_materials.includes(m.id) ? 'chip-on' : 'chip-off'}>{m.emoji} {m.label}</button>)}</div>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <p className="text-sm text-slate-600">แนบไฟล์จำลอง (ระบบจริงจะอัปโหลดไป Supabase Storage) รองรับ PDF, PPT, PNG/JPG, วิดีโอ และลิงก์ Canva Template</p>
              <label className="grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-navy/20 bg-ice/40 px-4 py-8 text-center transition hover:border-sky hover:bg-ice">
                <FileText className="mb-2 text-navy/60" />
                <span className="font-semibold text-navy">เลือกไฟล์จากเครื่อง</span>
                <span className="text-xs text-slate-500">.pdf .ppt .pptx .png .jpg .mp4</span>
                <input type="file" multiple className="hidden" accept=".pdf,.ppt,.pptx,.png,.jpg,.jpeg,.mp4,.mov" onChange={(e) => {
                  [...(e.target.files ?? [])].forEach((file) => {
                    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
                    const t: FileType = ext === 'pdf' ? 'pdf' : ['ppt', 'pptx'].includes(ext) ? 'ppt' : ['mp4', 'mov'].includes(ext) ? 'video' : 'image';
                    addFile(t, file.name);
                  });
                  e.target.value = '';
                }} />
              </label>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="text-slate-500">หรือเพิ่มไฟล์ตัวอย่าง:</span>
                {(['pdf', 'ppt', 'image', 'video'] as FileType[]).map((t) => <button key={t} className="chip-off !py-1 !text-xs" onClick={() => addFile(t, `ตัวอย่าง-${FILE_LABEL[t]}.${t === 'ppt' ? 'pptx' : t === 'image' ? 'jpg' : t === 'video' ? 'mp4' : 'pdf'}`)}>+ {FILE_LABEL[t]}</button>)}
              </div>
              <div className="rounded-2xl bg-white p-4 ring-1 ring-navy/10">
                <label className="label" htmlFor="w-canva">ลิงก์ Canva Template</label>
                <div className="flex gap-2">
                  <input id="w-canva" className="input" placeholder="https://www.canva.com/design/.../view" value={canva} onChange={(e) => { setCanva(e.target.value); setHealth(null); }} />
                  <button className="btn-ghost shrink-0" onClick={checkCanva} disabled={!canva || health === 'checking'}>{health === 'checking' ? <Loader2 size={15} className="animate-spin" /> : 'ตรวจลิงก์'}</button>
                </div>
                {health && health !== 'checking' && (
                  <p className={cx('mt-2 flex items-center gap-1.5 text-sm', health.ok ? 'text-green-700' : 'text-rose-600')}>
                    {health.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />}{health.message}
                    {health.ok && <button className="ml-auto font-semibold text-navy underline" onClick={() => { addFile('canva', 'Canva Template', canva); setCanva(''); setHealth(null); }}>เพิ่มลิงก์</button>}
                  </p>
                )}
              </div>
              <ul className="space-y-2">
                {f.files.map((x, i) => (
                  <li key={i} className="flex items-center gap-3 rounded-xl bg-ice/50 px-3 py-2 text-sm">
                    <span className="text-navy">{FILE_ICON[x.file_type]}</span>
                    <span className="flex-1 truncate">{x.file_name}{x.canva_link && <span className="ml-1 text-xs text-slate-500">({x.canva_link})</span>}</span>
                    <span className="tag">{FILE_LABEL[x.file_type]}</span>
                    <button onClick={() => set('files', f.files.filter((_, j) => j !== i))} aria-label="ลบไฟล์" className="text-slate-400 hover:text-rose-500"><Trash2 size={15} /></button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {step === 3 && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => set('price_paid_coins', 0)} className={cx('rounded-2xl p-4 text-left ring-2 transition', !isPaid ? 'bg-success/10 ring-success' : 'bg-white ring-navy/10')}><p className="font-head font-bold text-navy">ฟรี</p><p className="text-xs text-slate-500">ทุกคนดาวน์โหลดได้ทันที</p></button>
                <button onClick={() => set('price_paid_coins', Math.max(MIN_PAID_PRICE, f.price_paid_coins))} className={cx('rounded-2xl p-4 text-left ring-2 transition', isPaid ? 'bg-amber-50 ring-gold' : 'bg-white ring-navy/10')}><p className="font-head font-bold text-navy">เสียเงิน</p><p className="text-xs text-slate-500">ขั้นต่ำ {MIN_PAID_PRICE} เหรียญเติม</p></button>
              </div>
              {isPaid && (
                <div className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-navy/10">
                  <div>
                    <label className="label" htmlFor="w-price">ราคา (เหรียญเติม)</label>
                    <div className="flex items-center gap-3">
                      <input id="w-price" type="number" min={MIN_PAID_PRICE} className="input w-32" value={f.price_paid_coins} onChange={(e) => set('price_paid_coins', Number(e.target.value))} />
                      <input type="range" min={MIN_PAID_PRICE} max={100} value={Math.min(100, f.price_paid_coins)} onChange={(e) => set('price_paid_coins', Number(e.target.value))} className="flex-1 accent-amber-500" aria-label="ราคา" />
                    </div>
                  </div>
                  <Toggle checked={f.allow_free_coins} onChange={(v) => set('allow_free_coins', v)} label={<span><b className="text-navy">เปิดรับเหรียญฟรีร่วมด้วย</b><br /><span className="text-xs text-slate-500">ช่วยให้ครูที่ทำภารกิจเข้าถึงผลงานได้ (ไม่นับเป็นรายได้)</span></span>} />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-amber-50 p-3"><p className="text-xs text-slate-500">เหรียญเติม</p><p className="flex items-center gap-1.5 font-head text-2xl font-extrabold text-amber-600"><CoinIcon type="paid" />{price.price_paid_coins}</p></div>
                    <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">เหรียญฟรี (คำนวณอัตโนมัติ)</p><p className="flex items-center gap-1.5 font-head text-2xl font-extrabold text-slate-500"><CoinIcon type="free" />{price.price_free_coins ?? '—'}</p></div>
                  </div>
                  {price.warnings.map((w) => <p key={w} className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{w}</p>)}
                  <p className="text-xs leading-relaxed text-slate-500">กติกา: เหรียญฟรี = ราคาเหรียญเติม × 5/3 ปัดขึ้นเป็นหลัก 5 (อยู่ในช่วง 1.5x–2x) · เพดานสูงสุด 60 เหรียญฟรี · ราคาเกิน {FREE_COIN_MAX_PAID_PRICE} เหรียญเติม ระบบรับเฉพาะเหรียญเติม</p>
                </div>
              )}
              {!stepValid.every(Boolean) && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">ยังกรอกไม่ครบ: {STEPS.filter((_, i) => !stepValid[i]).join(', ')} (บันทึกฉบับร่างได้)</p>}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </Modal>
  );
}
