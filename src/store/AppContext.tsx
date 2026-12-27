import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { DB, User, ReportTarget } from '../types';
import { AppError, dataService, setSimulatedOnline } from '../services/dataService';
import { getWeekId } from '../lib/week';
import { useHashRoute, type Route } from './router';

export interface Toast { id: number; kind: 'success' | 'error' | 'info'; text: string }
export interface ReviewFormTarget { activityId?: string; missionId?: string }
export interface ReportTargetState { type: ReportTarget; id: string; allowRefund: boolean }

interface Ctx {
  db: DB | null;
  me: User | null;
  weekId: string;
  route: Route;
  online: boolean;
  setOnline(v: boolean): void;
  refresh(): Promise<void>;
  /** Runs a mutation: shows a toast on success, converts AppError into an error toast, then reloads data. */
  run<T>(fn: () => Promise<T>, success?: string | ((r: T) => string)): Promise<T | undefined>;
  toast(text: string, kind?: Toast['kind']): void;
  toasts: Toast[];
  requireLogin(): boolean;
  // global modals
  authOpen: boolean; setAuthOpen(v: boolean): void;
  topUpOpen: boolean; setTopUpOpen(v: boolean): void;
  reviewForm: ReviewFormTarget | null; openReviewForm(t: ReviewFormTarget | null): void;
  upload: { editId?: string } | null; openUpload(v: { editId?: string } | null): void;
  reportTarget: ReportTargetState | null; openReport(v: ReportTargetState | null): void;
  // coin fly animation
  coinFly: { id: number; x: number; y: number; amount: number } | null;
  flyCoins(from: DOMRect, amount: number): void;
  coinTargetRef: React.MutableRefObject<HTMLElement | null>;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const route = useHashRoute();
  const [db, setDb] = useState<DB | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [online, setOnlineState] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [authOpen, setAuthOpen] = useState(false);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [reviewForm, openReviewForm] = useState<ReviewFormTarget | null>(null);
  const [upload, openUpload] = useState<{ editId?: string } | null>(null);
  const [reportTarget, openReport] = useState<ReportTargetState | null>(null);
  const [coinFly, setCoinFly] = useState<Ctx['coinFly']>(null);
  const coinTargetRef = useRef<HTMLElement | null>(null);
  const weekId = getWeekId();

  const refresh = useCallback(async () => {
    await dataService.ensureWeek();
    const [data, id] = await Promise.all([dataService.getData(), dataService.getCurrentUserId()]);
    setDb(data);
    setMeId(id && data.users.some((u) => u.id === id) ? id : null);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  // roll over to a new week automatically while the app is open
  useEffect(() => { const t = setInterval(refresh, 60_000); return () => clearInterval(t); }, [refresh]);

  const toast = useCallback((text: string, kind: Toast['kind'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const run = useCallback(async <T,>(fn: () => Promise<T>, success?: string | ((r: T) => string)) => {
    try {
      const r = await fn();
      if (success) toast(typeof success === 'function' ? success(r) : success, 'success');
      await refresh();
      return r;
    } catch (e) {
      toast(e instanceof AppError ? e.message : 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง', 'error');
      if (!(e instanceof AppError)) console.error(e);
      await refresh();
      return undefined;
    }
  }, [refresh, toast]);

  const me = useMemo(() => db?.users.find((u) => u.id === meId) ?? null, [db, meId]);
  const requireLogin = useCallback(() => { if (me) return true; setAuthOpen(true); return false; }, [me]);

  const setOnline = useCallback((v: boolean) => {
    setSimulatedOnline(v); setOnlineState(v);
    toast(v ? 'กลับมาออนไลน์แล้ว ข้อมูลร่างยังอยู่ครบ' : 'จำลองโหมดออฟไลน์: การส่งข้อมูลจะถูกระงับ แต่ร่างจะ Auto-Save ในเครื่อง', 'info');
  }, [toast]);

  const flyCoins = useCallback((from: DOMRect, amount: number) => {
    setCoinFly({ id: Date.now(), x: from.left + from.width / 2, y: from.top + from.height / 2, amount });
    setTimeout(() => setCoinFly(null), 1400);
  }, []);

  const value: Ctx = {
    db, me, weekId, route, online, setOnline, refresh, run, toast, toasts, requireLogin,
    authOpen, setAuthOpen, topUpOpen, setTopUpOpen, reviewForm, openReviewForm, upload, openUpload, reportTarget, openReport,
    coinFly, flyCoins, coinTargetRef,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside provider');
  return c;
}
