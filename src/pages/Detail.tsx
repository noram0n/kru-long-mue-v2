import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, Check, Download, ExternalLink, EyeOff, Flag, Lock, Loader2, Pause, Play, Printer, Star, Unlock, UserCheck, UserPlus, Users } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { activityStats, dataService, hasAccess } from '../services/dataService';
import { BookmarkButton } from '../components/ActivityCard';
import { Avatar, CoinIcon, Cover, EmptyState, Page, Stars, Watermark } from '../components/ui';
import { FILE_LABEL, categoryLabel, gradeLabel, materialLabel, subjectLabel, MATERIALS } from '../lib/labels';
import { cx, timeAgo } from '../lib/format';
import { navigate } from '../store/router';
import type { Activity, ActivityFile } from '../types';

function mockDownload(a: Activity, f: ActivityFile) {
  const body = `ครูลงมือ — ไฟล์จำลอง\n\n${a.title}\n${a.description}\n\nวัตถุประสงค์:\n${(a.objectives ?? []).map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\nขั้นตอน:\n${(a.steps ?? []).map((x, i) => `${i + 1}. ${x}`).join('\n')}\n`;
  const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }));
  const el = document.createElement('a');
  el.href = url; el.download = `${(f.file_name ?? a.title).replace(/\.[a-z0-9]+$/i, '')}.txt`; el.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Preview({ a, file, locked }: { a: Activity; file: ActivityFile; locked: boolean }) {
  const [page, setPage] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setPage(0); setPlaying(false); }, [file.id]);
  const pages = file.file_type === 'ppt' ? 6 : 3;
  const maxPage = locked ? 1 : pages;
  const content = (
    <div className="absolute inset-3">
      {file.file_type === 'pdf' || file.file_type === 'ppt' ? (
        <div className={cx('mx-auto flex h-full flex-col overflow-hidden bg-white p-4 shadow-md', file.file_type === 'pdf' ? 'aspect-[1/1.414]' : 'w-full')}>
          <div className="mb-3 flex items-center justify-between border-b border-navy/10 pb-2 text-[10px] text-slate-400"><span>{a.title}</span><span>หน้า {page + 1}/{pages}</span></div>
          {page === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <span className="text-5xl">{a.cover_emoji}</span>
              <p className="mt-2 font-head text-base font-bold text-navy">{a.title}</p>
              <p className="text-xs text-slate-500">{categoryLabel(a.category_type)} · {gradeLabel(a.grade_levels)}</p>
              <div className="mt-4 w-full space-y-1.5">{[90, 75, 82, 60].map((w, i) => <div key={i} className="h-2 rounded bg-slate-100" style={{ width: `${w}%` }} />)}</div>
            </div>
          ) : (
            <div className="flex-1 space-y-2">
              <p className="font-head text-sm font-bold text-navy">{a.steps?.[page - 1] ? `ขั้นที่ ${page}` : 'กิจกรรมเสริม'}</p>
              <p className="text-xs text-slate-600">{a.steps?.[page - 1] ?? a.description}</p>
              <div className="grid grid-cols-3 gap-2 pt-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-square rounded-lg border-2 border-dashed border-sky/60" />)}</div>
              <div className="space-y-1.5 pt-2">{[95, 70, 85].map((w, i) => <div key={i} className="h-2 rounded bg-slate-100" style={{ width: `${w}%` }} />)}</div>
            </div>
          )}
        </div>
      ) : file.file_type === 'video' ? (
        <div className="relative grid h-full w-full place-items-center bg-gradient-to-br from-navy to-[#35538c]">
          <motion.span animate={playing ? { rotate: [0, -8, 8, 0], y: [0, -8, 0] } : {}} transition={{ repeat: Infinity, duration: 1.6 }} className="text-7xl">{a.cover_emoji}</motion.span>
          <button onClick={() => setPlaying((p) => (locked ? false : !p))} className="absolute grid h-16 w-16 place-items-center rounded-full bg-white/90 text-navy shadow-lg transition hover:scale-110" aria-label={playing ? 'หยุด' : 'เล่น'}>{playing ? <Pause /> : <Play className="ml-1" />}</button>
          <div className="absolute bottom-3 left-4 right-4 h-1.5 overflow-hidden rounded-full bg-white/20"><motion.div className="h-full bg-gold" animate={{ width: playing ? '100%' : '8%' }} transition={{ duration: playing ? 30 : 0.3, ease: 'linear' }} /></div>
          {locked && <span className="absolute left-3 top-3 rounded-full bg-black/40 px-2 py-0.5 text-xs text-white">ตัวอย่าง 15 วินาที</span>}
        </div>
      ) : file.file_type === 'canva' ? (
        <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#00c4cc] to-[#7d2ae8] p-6 text-center text-white">
          <div>
            <p className="font-head text-2xl font-extrabold">Canva Template</p>
            <p className="mt-1 text-sm opacity-90">{file.is_verified ? '✓ ตรวจลิงก์แล้ว (Link Health Check)' : '⚠ ยังไม่ผ่านการตรวจลิงก์'}</p>
            {!locked && file.canva_link && <a href={file.canva_link} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#7d2ae8]">เปิดใน Canva <ExternalLink size={14} /></a>}
          </div>
        </div>
      ) : (
        <Cover a={a} className="h-full w-full" />
      )}
      {locked && <Watermark />}
    </div>
  );
  return (
    <div className="card overflow-hidden">
      <div className="relative grid aspect-[4/3] place-items-center bg-slate-100 p-3">{content}</div>
      {(file.file_type === 'pdf' || file.file_type === 'ppt') && (
        <div className="flex items-center justify-between border-t border-navy/5 px-4 py-2 text-sm">
          <button className="btn-ghost !px-3 !py-1" disabled={page === 0} onClick={() => setPage(page - 1)}>‹ ก่อนหน้า</button>
          <span className="text-xs text-slate-500">{locked ? `ดูตัวอย่างได้ ${maxPage} หน้า จาก ${pages}` : `หน้า ${page + 1} / ${pages}`}</span>
          <button className="btn-ghost !px-3 !py-1" disabled={page >= maxPage - 1} onClick={() => setPage(page + 1)}>ถัดไป ›</button>
        </div>
      )}
    </div>
  );
}

export function DetailPage({ id }: { id: string }) {
  const { db, me, run, requireLogin, openReport, openReviewForm, openUpload, setTopUpOpen } = useApp();
  const [fileIdx, setFileIdx] = useState(0);
  const [method, setMethod] = useState<'paid' | 'free'>('paid');
  const [busy, setBusy] = useState(false);
  useEffect(() => { dataService.recordView(id); setFileIdx(0); }, [id]);
  const a = db?.activities.find((x) => x.id === id);
  useEffect(() => { if (a && !a.allow_free_coins) setMethod('paid'); }, [a]);
  if (!db) return null;
  if (!a || (a.status !== 'published' && a.creator_id !== me?.id && me?.role !== 'admin' && !(a.status === 'archived' && db.user_library.some((l) => l.user_id === me?.id && l.activity_id === a.id))))
    return <Page><EmptyState emoji="🙈" title="ไม่พบผลงานนี้ หรือผลงานถูกซ่อนอยู่" action={<a href="#/" className="btn-primary">กลับหน้าแรก</a>} /></Page>;

  const creator = db.users.find((u) => u.id === a.creator_id);
  const files = db.activity_files.filter((f) => f.activity_id === a.id);
  const file = files[fileIdx] ?? files[0];
  const access = hasAccess(db, me?.id ?? null, a);
  const isFree = a.price_paid_coins === 0;
  const locked = !isFree && !access;
  const lib = me ? db.user_library.find((l) => l.user_id === me.id && l.activity_id === a.id) : undefined;
  const following = !!me && db.follows.some((f) => f.follower_id === me.id && f.creator_id === a.creator_id);
  const s = activityStats(db, a);
  const reviews = db.reviews.filter((r) => r.activity_id === a.id && (r.status === 'visible' || me?.role === 'admin' || a.creator_id === me?.id));
  const canModerate = me && (me.role === 'admin' || me.id === a.creator_id);
  const cost = method === 'paid' ? a.price_paid_coins : a.price_free_coins ?? 0;
  const balance = method === 'paid' ? me?.paid_coins_balance ?? 0 : me?.free_coins_balance ?? 0;
  const owned = isFree ? !!lib || a.creator_id === me?.id : access;
  const short = me && !access && !isFree && balance < cost;

  const unlock = async () => {
    if (!requireLogin()) return;
    setBusy(true);
    const ok = await run(() => dataService.unlockActivity(me!.id, a.id, isFree ? 'free' : method).then(() => true), isFree ? 'เพิ่มเข้าคลังสื่อแล้ว กำลังดาวน์โหลด' : `ปลดล็อกสำเร็จ! ใช้ ${cost} ${method === 'paid' ? 'เหรียญเติม' : 'เหรียญฟรี'}`);
    if (ok && isFree && file) mockDownload(a, file);
    setBusy(false);
  };

  return (
    <Page>
      <button onClick={() => history.length > 1 ? history.back() : navigate('/')} className="no-print mb-4 inline-flex items-center gap-1 text-sm font-semibold text-navy hover:underline"><ArrowLeft size={16} />ย้อนกลับ</button>
      {a.status !== 'published' && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-2 text-sm text-amber-800 ring-1 ring-amber-200">สถานะผลงาน: {a.status === 'draft' ? 'ฉบับร่าง (ยังไม่เผยแพร่)' : a.status === 'archived' ? 'ซ่อนชั่วคราว' : 'ถูกซ่อนโดยแอดมิน'}</p>}
      <div className="no-print grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Left: preview */}
        <div className="space-y-3">
          {file ? <Preview a={a} file={file} locked={locked} /> : <Cover a={a} className="aspect-[4/3] rounded-2xl" />}
          {files.length > 1 && (
            <div className="flex gap-2">{files.map((f, i) => <button key={f.id} onClick={() => setFileIdx(i)} className={i === fileIdx ? 'chip-on !text-xs' : 'chip-off !text-xs'}>{FILE_LABEL[f.file_type]}</button>)}</div>
          )}
          {locked && <p className="flex items-center gap-2 text-xs text-slate-500"><Lock size={13} />สื่อเสียเงินแสดงพรีวิวพร้อมลายน้ำ ปลดล็อกเพื่อดูไฟล์เต็มและดาวน์โหลด</p>}
        </div>
        {/* Right: info & purchase */}
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <span className="tag !bg-navy !text-white">{categoryLabel(a.category_type)}</span>
            {a.subjects.map((x) => <span key={x} className="tag">{subjectLabel(x)}</span>)}
            <span className="tag">{gradeLabel(a.grade_levels)}</span>
            {a.is_multigrade && <span className="tag !bg-peach"><Users size={11} />ห้องรวมหลายชั้น</span>}
          </div>
          <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">{a.title}</h1>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Stars value={s.avgRating} /> <span>{s.avgRating ? s.avgRating.toFixed(1) : 'ยังไม่มีรีวิว'} · {s.reviews} รีวิว · {s.bookmarks} บันทึก · {s.views.toLocaleString()} เข้าชม</span>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-ice/60 p-3">
            <a href={`#/profile/${creator?.id}`} className="flex min-w-0 items-center gap-3 hover:underline">
              <Avatar user={creator} size={42} />
              <span className="min-w-0"><span className="block truncate font-semibold text-navy">{creator?.name}</span><span className="block truncate text-xs text-slate-500">{creator?.school_name}</span></span>
            </a>
            {me?.id !== creator?.id && (
              <motion.button whileTap={{ scale: 0.92 }} onClick={() => requireLogin() && run(() => dataService.toggleFollow(me!.id, a.creator_id), (v) => (v ? `ติดตาม ${creator?.name} แล้ว` : 'เลิกติดตามแล้ว'))}
                className={following ? 'btn-ghost !py-1.5' : 'btn-primary !py-1.5'}>{following ? <><UserCheck size={15} />กำลังติดตาม</> : <><UserPlus size={15} />Follow</>}</motion.button>
            )}
          </div>
          <p className="leading-relaxed text-slate-700">{a.description}</p>

          <div className="card space-y-3 p-4">
            {isFree ? (
              <p className="flex items-center gap-2 font-head font-bold text-green-700"><Check size={18} />ผลงานฟรี ดาวน์โหลดได้ทันที</p>
            ) : access ? (
              <p className="flex items-center gap-2 font-head font-bold text-green-700"><Unlock size={18} />{a.creator_id === me?.id ? 'ผลงานของคุณ' : `ปลดล็อกแล้ว (${lib?.access_type === 'free_coins' ? 'ด้วยเหรียญฟรี' : 'ด้วยเหรียญเติม'}) ดาวน์โหลดซ้ำได้ตลอด`}</p>
            ) : (
              <fieldset className="space-y-2">
                <legend className="mb-2 font-head text-sm font-bold text-navy">เลือกวิธีชำระ</legend>
                <label className={cx('flex cursor-pointer items-center gap-3 rounded-xl p-3 ring-2 transition', method === 'paid' ? 'bg-amber-50 ring-gold' : 'ring-navy/10')}>
                  <input type="radio" name="pay" className="accent-amber-500" checked={method === 'paid'} onChange={() => setMethod('paid')} />
                  <CoinIcon type="paid" /><span className="flex-1 font-semibold">{a.price_paid_coins} เหรียญเติม</span><span className="text-xs text-slate-500">มี {me?.paid_coins_balance ?? 0}</span>
                </label>
                {a.allow_free_coins && a.price_free_coins != null ? (
                  <label className={cx('flex cursor-pointer items-center gap-3 rounded-xl p-3 ring-2 transition', method === 'free' ? 'bg-slate-50 ring-silver' : 'ring-navy/10')}>
                    <input type="radio" name="pay" className="accent-slate-500" checked={method === 'free'} onChange={() => setMethod('free')} />
                    <CoinIcon type="free" /><span className="flex-1 font-semibold">{a.price_free_coins} เหรียญฟรี</span><span className="text-xs text-slate-500">มี {me?.free_coins_balance ?? 0}</span>
                  </label>
                ) : (
                  <p className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500"><AlertTriangle size={14} className="mt-0.5 shrink-0" />{a.price_paid_coins > 40 ? 'ราคาเกิน 40 เหรียญเติม ระบบรับเฉพาะเหรียญเติม' : 'ครีเอเตอร์เลือกรับเฉพาะเหรียญเติม'}</p>
                )}
                {a.allow_free_coins && <p className="text-[11px] text-slate-400">อัตราเหรียญฟรี ≈1.67x ของราคาเหรียญเติม ปัดขึ้นหลัก 5 · เพดาน 60</p>}
              </fieldset>
            )}
            <div className="flex gap-2">
              {owned ? (
                <button className="btn-green flex-1 py-3" onClick={() => file && (file.file_type === 'canva' && file.canva_link ? window.open(file.canva_link, '_blank') : mockDownload(a, file))}><Download size={18} />{file?.file_type === 'canva' ? 'เปิด Canva Template' : 'ดาวน์โหลด'}</button>
              ) : short ? (
                <button className="btn flex-1 bg-gold py-3 text-white hover:bg-amber-600" onClick={() => (method === 'paid' ? setTopUpOpen(true) : navigate('/missions'))}>
                  {method === 'paid' ? 'เหรียญไม่พอ — เติมเหรียญ' : 'เหรียญฟรีไม่พอ — ไปทำภารกิจ'}
                </button>
              ) : (
                <button className="btn-primary flex-1 py-3" onClick={unlock} disabled={busy}>{busy ? <Loader2 size={18} className="animate-spin" /> : isFree ? <Download size={18} /> : <Unlock size={18} />}{isFree ? 'รับฟรีและดาวน์โหลด' : `ปลดล็อกด้วย ${cost} ${method === 'paid' ? 'เหรียญเติม' : 'เหรียญฟรี'}`}</button>
              )}
              <div className="grid place-items-center rounded-full px-3 ring-1 ring-navy/10"><BookmarkButton activityId={a.id} withLabel /></div>
            </div>
            {a.creator_id === me?.id && <button className="btn-ghost w-full" onClick={() => openUpload({ editId: a.id })}>แก้ไขผลงาน</button>}
          </div>
        </div>
      </div>

      {/* Bottom details (print area) */}
      <section className="print-area card mt-8 space-y-6 p-5 sm:p-8">
        <div className="print-only mb-4 border-b pb-3">
          <p className="text-xs">ครูลงมือ · แผนการสอนแบบลงมือทำ</p>
          <h1 className="text-2xl font-bold">{a.title}</h1>
          <p className="text-sm">{categoryLabel(a.category_type)} · {gradeLabel(a.grade_levels)} · {a.subjects.map(subjectLabel).join(', ')} · {a.duration_minutes} นาที · โดย {creator?.name}</p>
        </div>
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">รายละเอียดกิจกรรม</h2>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => window.print()}><Printer size={16} />พิมพ์ใบกิจกรรม (A4)</button>
            <button className="btn-ghost !text-rose-600" onClick={() => requireLogin() && openReport({ type: 'activity', id: a.id, allowRefund: !!lib && lib.access_type !== 'free' })}><Flag size={16} />รายงานปัญหา/ขอคืนเหรียญ</button>
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 font-bold">🎯 วัตถุประสงค์</h3>
            <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">{a.objectives?.map((o) => <li key={o}>{o}</li>)}</ul>
          </div>
          <div>
            <h3 className="mb-2 font-bold">🧺 วัสดุท้องถิ่นที่ใช้</h3>
            {a.local_materials.length ? <div className="flex flex-wrap gap-2">{a.local_materials.map((m) => <span key={m} className="tag !text-sm">{MATERIALS.find((x) => x.id === m)?.emoji} {materialLabel(m)}</span>)}</div> : <p className="text-sm text-slate-500">ไม่ต้องใช้วัสดุพิเศษ</p>}
            <p className="mt-2 text-sm text-slate-600">⏱ เวลาที่ใช้ประมาณ {a.duration_minutes} นาที</p>
          </div>
        </div>
        <div>
          <h3 className="mb-3 font-bold">🪜 ขั้นตอนการสอนทีละขั้น</h3>
          <ol className="space-y-2">{a.steps?.map((st, i) => (
            <li key={i} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy font-head text-sm font-bold text-white print:bg-white print:ring-1 print:ring-black">{i + 1}</span><p className="pt-0.5 text-sm text-slate-700">{st}</p></li>
          ))}</ol>
        </div>
        {a.multigrade_tips && (
          <div className="rounded-2xl bg-peach/40 p-4">
            <h3 className="mb-1 font-bold">👫 คำแนะนำสำหรับห้องเรียนรวมหลายชั้น</h3>
            <p className="text-sm text-slate-700">{a.multigrade_tips}</p>
          </div>
        )}
        {!!a.indicators?.length && (
          <div>
            <h3 className="mb-2 font-bold">📏 ตัวชี้วัด</h3>
            <div className="flex flex-wrap gap-2">{a.indicators.map((x) => <span key={x} className="tag !text-sm">{x}</span>)}</div>
          </div>
        )}
        <div className="print-only mt-6 border-t pt-3 text-sm">
          <p className="font-bold">บันทึกหลังสอน</p>
          <div className="mt-2 h-24 border" />
        </div>
      </section>

      {/* Reviews */}
      <section className="no-print mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">รีวิวจากครูที่สอนจริง ({s.reviews})</h2>
          {me?.id !== a.creator_id && <button className="btn-primary" onClick={() => requireLogin() && openReviewForm({ activityId: a.id })}><Star size={16} />เขียนรีวิว</button>}
        </div>
        {reviews.length === 0 ? <EmptyState emoji="⭐" title="ยังไม่มีรีวิว" hint="เป็นคนแรกที่เล่าประสบการณ์การใช้กิจกรรมนี้" /> : (
          <ul className="space-y-3">
            <AnimatePresence>
              {reviews.map((r) => {
                const u = db.users.find((x) => x.id === r.user_id);
                return (
                  <motion.li layout key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cx('card p-4', r.status !== 'visible' && 'opacity-60 ring-2 ring-amber-200')}>
                    <div className="flex items-start gap-3">
                      <Avatar user={u} />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-navy">{u?.name}</span><Stars value={r.rating} size={13} /><span className="text-xs text-slate-400">{timeAgo(r.created_at)}</span>
                          {r.status !== 'visible' && <span className="rounded-full bg-amber-100 px-2 text-xs text-amber-700">{r.status === 'hidden' ? 'ซ่อนอยู่' : 'ถูกรายงาน'}</span>}
                        </div>
                        <div className="my-1.5 flex flex-wrap gap-1">
                          {r.checklist_data.taught_for_real && <span className="tag !bg-success/15 !text-green-800">✓ สอนจริง</span>}
                          {r.checklist_data.multigrade && <span className="tag">ห้องรวมชั้น</span>}
                          {r.checklist_data.local_material && <span className="tag">ใช้วัสดุท้องถิ่น</span>}
                        </div>
                        <p className="text-sm text-slate-700">{r.observation_note}</p>
                        {r.image_evidence_urls.length > 0 && <div className="mt-2 flex gap-2">{r.image_evidence_urls.map((src, i) => <img key={i} src={src} alt="รูปหลักฐาน" className="h-20 w-20 rounded-xl object-cover" />)}</div>}
                      </div>
                      <div className="flex flex-col gap-1">
                        {me && me.id !== r.user_id && <button onClick={() => openReport({ type: 'review', id: r.id, allowRefund: false })} className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500" title="รายงานรีวิว" aria-label="รายงานรีวิว"><Flag size={15} /></button>}
                        {canModerate && <button onClick={() => run(() => dataService.setReviewStatus(me!.id, r.id, r.status === 'hidden' ? 'visible' : 'hidden'), r.status === 'hidden' ? 'แสดงรีวิวแล้ว' : 'ซ่อนรีวิวแล้ว')} className="rounded-full p-1.5 text-slate-400 hover:bg-ice hover:text-navy" title={r.status === 'hidden' ? 'แสดงรีวิว' : 'ซ่อนรีวิว'} aria-label="ซ่อน/แสดงรีวิว"><EyeOff size={15} /></button>}
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </section>
    </Page>
  );
}

