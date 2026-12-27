import { useEffect, useMemo, useState } from 'react';
import { Camera, CloudOff, Loader2, Save, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { dataService } from '../services/dataService';
import { clearDraft, loadDraft, useAutoSave } from '../services/drafts';
import { Modal, Stars } from './ui';
import { cx, timeAgo } from '../lib/format';
import type { ReviewChecklist } from '../types';

interface ReviewDraft { activityId: string; rating: number; checklist: ReviewChecklist; note: string; images: { name: string; dataUrl: string }[] }
const EMPTY: ReviewDraft = { activityId: '', rating: 0, checklist: { taught_for_real: false, multigrade: false, local_material: false }, note: '', images: [] };

/** Shrinks a photo to ≤640px JPEG data URL so it fits LocalStorage (Supabase Storage in production). */
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 640 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = reject;
      img.src = fr.result as string;
    };
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

export function ReviewFormModal() {
  const { reviewForm, openReviewForm, db, me, run, online, weekId } = useApp();
  const open = !!reviewForm && !!me;
  const [d, setD] = useState<ReviewDraft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    if (!open) return;
    const saved = loadDraft<ReviewDraft>('review');
    if (saved && (saved.data.note || saved.data.rating) && (!reviewForm?.activityId || saved.data.activityId === reviewForm.activityId)) {
      setD(saved.data); setRestored(true);
    } else { setD({ ...EMPTY, activityId: reviewForm?.activityId ?? '' }); setRestored(false); }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const savedAt = useAutoSave('review', d, open);

  const options = useMemo(() => {
    if (!db || !me) return [];
    const mine = new Set(db.user_library.filter((l) => l.user_id === me.id).map((l) => l.activity_id));
    return db.activities.filter((a) => a.status === 'published' && a.creator_id !== me.id)
      .sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)))
      .map((a) => ({ a, inLib: mine.has(a.id), reviewed: db.reviews.some((r) => r.user_id === me.id && r.activity_id === a.id && r.week_id === weekId) }));
  }, [db, me, weekId]);

  if (!open) return null;
  const sel = options.find((o) => o.a.id === d.activityId);
  const issues: string[] = [];
  if (sel?.reviewed) issues.push('คุณรีวิวกิจกรรมนี้ไปแล้วในสัปดาห์นี้');
  if (d.note && d.note.trim().length < 20) issues.push(`เขียนเพิ่มอีก ${20 - d.note.trim().length} ตัวอักษร`);
  const canSubmit = !!d.activityId && d.rating > 0 && d.checklist.taught_for_real && d.note.trim().length >= 20 && !sel?.reviewed;

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    const imgs = await Promise.all([...files].slice(0, 3 - d.images.length).map(async (f) => ({ name: f.name, dataUrl: await resizeImage(f) })));
    setD((x) => ({ ...x, images: [...x.images, ...imgs].filter((v, i, arr) => arr.findIndex((y) => y.dataUrl === v.dataUrl) === i) }));
  };
  const submit = async () => {
    setBusy(true);
    const r = await run(() => dataService.submitReview(me!.id, { activity_id: d.activityId, rating: d.rating, checklist: d.checklist, note: d.note, images: d.images, mission_id: reviewForm?.missionId }),
      'ส่งรีวิวแล้ว ขอบคุณที่แบ่งปันประสบการณ์! ความคืบหน้าภารกิจอัปเดตแล้ว');
    setBusy(false);
    if (r) { clearDraft('review'); setD(EMPTY); openReviewForm(null); }
  };
  const ck = (k: keyof ReviewChecklist, label: string) => (
    <label className={cx('flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm ring-1 transition', d.checklist[k] ? 'bg-success/10 ring-success/40' : 'ring-navy/10 hover:bg-ice/50')}>
      <input type="checkbox" className="h-4 w-4 accent-green-500" checked={d.checklist[k]} onChange={(e) => setD({ ...d, checklist: { ...d.checklist, [k]: e.target.checked } })} />{label}
    </label>
  );

  return (
    <Modal open onClose={() => openReviewForm(null)} size="md" title="รีวิวกิจกรรมไว 1 นาที"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            {online ? <Save size={13} /> : <CloudOff size={13} className="text-amber-500" />}
            {savedAt ? `Auto-saved ${timeAgo(savedAt)}` : 'ร่างจะถูกบันทึกอัตโนมัติ'}{!online && ' · ออฟไลน์'}
          </span>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => { clearDraft('review'); setD({ ...EMPTY, activityId: d.activityId }); }}>ล้างร่าง</button>
            <button className="btn-primary" disabled={!canSubmit || busy} onClick={submit}>{busy && <Loader2 size={15} className="animate-spin" />}ส่งรีวิว</button>
          </div>
        </div>
      }>
      {restored && <p className="mb-3 rounded-xl bg-ice px-3 py-2 text-sm text-navy">📝 กู้คืนร่างรีวิวที่ยังไม่ได้ส่งให้แล้ว</p>}
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="rv-act">1. เลือกกิจกรรมที่นำไปสอน</label>
          <select id="rv-act" className="input" value={d.activityId} onChange={(e) => setD({ ...d, activityId: e.target.value })}>
            <option value="">— เลือกกิจกรรม —</option>
            {options.map(({ a, inLib, reviewed }) => <option key={a.id} value={a.id} disabled={reviewed}>{inLib ? '📥 ' : ''}{a.title}{reviewed ? ' (รีวิวแล้วสัปดาห์นี้)' : ''}</option>)}
          </select>
        </div>
        <div>
          <span className="label">2. ให้คะแนน</span>
          <Stars value={d.rating} size={28} onChange={(v) => setD({ ...d, rating: v })} />
        </div>
        <div>
          <span className="label">3. เช็กลิสต์</span>
          <div className="grid gap-2 sm:grid-cols-3">{ck('taught_for_real', 'สอนจริงแล้ว *')}{ck('multigrade', 'ใช้ในห้องรวมชั้น')}{ck('local_material', 'ใช้วัสดุท้องถิ่น')}</div>
        </div>
        <div>
          <label className="label" htmlFor="rv-note">4. เล่าสั้น ๆ ว่าเด็ก ๆ เป็นอย่างไร</label>
          <textarea id="rv-note" className="input min-h-24" maxLength={500} placeholder="เช่น เด็ก ป.2 ช่วยน้อง ป.1 นับเมล็ดถั่ว เข้าใจการบวกเร็วขึ้น..." value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} />
          <p className="mt-1 text-right text-xs text-slate-400">{d.note.length}/500</p>
        </div>
        <div>
          <span className="label">5. แนบรูปหลักฐาน (สูงสุด 3 รูป)</span>
          <div className="flex flex-wrap gap-2">
            {d.images.map((img, i) => (
              <div key={i} className="group relative h-20 w-20 overflow-hidden rounded-xl ring-1 ring-navy/10">
                <img src={img.dataUrl} alt={img.name} className="h-full w-full object-cover" />
                <button onClick={() => setD({ ...d, images: d.images.filter((_, j) => j !== i) })} aria-label="ลบรูป" className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-rose-500 opacity-0 transition group-hover:opacity-100"><Trash2 size={12} /></button>
              </div>
            ))}
            {d.images.length < 3 && (
              <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-navy/20 text-navy/60 transition hover:border-sky hover:bg-ice/50">
                <Camera size={22} /><input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
              </label>
            )}
          </div>
        </div>
        {issues.length > 0 && <ul className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{issues.map((x) => <li key={x}>• {x}</li>)}</ul>}
        <p className="text-xs text-slate-400">ระบบตรวจซ้ำเบื้องต้น: รีวิวกิจกรรมเดิมได้ 1 ครั้ง/สัปดาห์ และรูปหลักฐานต้องไม่ซ้ำกับรีวิวอื่น</p>
      </div>
    </Modal>
  );
}
