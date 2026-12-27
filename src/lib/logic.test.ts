import { describe, it, expect } from 'vitest';
import { computeFreeCoinPrice, normalizePrice } from './coins';
import { getWeekId, getWeekRange } from './week';
import { generateWeeklyMissions } from './missions';

describe('free-coin pricing', () => {
  it('matches seed cases', () => {
    expect(computeFreeCoinPrice(15)).toBe(25);
    expect(computeFreeCoinPrice(35)).toBe(60);
  });
  it('stays within 1.5x–2x and cap 60 for every allowed price', () => {
    for (let p = 15; p <= 40; p++) {
      const f = computeFreeCoinPrice(p)!;
      expect(f).toBeLessThanOrEqual(60);
      if (f < 60) { expect(f / p).toBeGreaterThanOrEqual(1.5); expect(f / p).toBeLessThanOrEqual(2); }
    }
  });
  it('removes free coins above 40 paid and enforces 15 minimum', () => {
    expect(computeFreeCoinPrice(41)).toBeNull();
    expect(normalizePrice({ price_paid_coins: 50, allow_free_coins: true })).toMatchObject({ allow_free_coins: false, price_free_coins: null });
    expect(normalizePrice({ price_paid_coins: 5, allow_free_coins: true }).price_paid_coins).toBe(15);
    expect(normalizePrice({ price_paid_coins: 0, allow_free_coins: true }).price_free_coins).toBeNull();
  });
});

describe('week id (Asia/Bangkok)', () => {
  it('2026-12-13 is W50 and flips at Bangkok Monday midnight', () => {
    expect(getWeekId(new Date('2026-12-13T09:00:00Z'))).toBe('2026-W50');
    // Sun 23:59 BKK = Sun 16:59Z → still W50; Mon 00:00 BKK = Sun 17:00Z → W51
    expect(getWeekId(new Date('2026-12-13T16:59:00Z'))).toBe('2026-W50');
    expect(getWeekId(new Date('2026-12-13T17:00:00Z'))).toBe('2026-W51');
  });
  it('handles ISO year boundary', () => {
    expect(getWeekId(new Date('2027-01-01T05:00:00Z'))).toBe('2026-W53');
    expect(getWeekId(new Date('2021-01-03T05:00:00Z'))).toBe('2020-W53');
  });
  it('week range starts Monday 00:00 Bangkok', () => {
    expect(getWeekRange(new Date('2026-12-13T09:00:00Z')).start.toISOString()).toBe('2026-12-06T17:00:00.000Z');
  });
});

describe('weekly missions', () => {
  it('6 missions, 1–5 each, 15–20 total, varied by salt', () => {
    const seen = new Set<string>();
    for (let s = 0; s < 50; s++) {
      const ms = generateWeeklyMissions('2026-W50', s);
      expect(ms).toHaveLength(6);
      const sum = ms.reduce((a, m) => a + m.reward_free_coins, 0);
      expect(sum).toBeGreaterThanOrEqual(15); expect(sum).toBeLessThanOrEqual(20);
      ms.forEach((m) => { expect(m.reward_free_coins).toBeGreaterThanOrEqual(1); expect(m.reward_free_coins).toBeLessThanOrEqual(5); });
      expect(ms.some((m) => m.kind === 'review')).toBe(true);
      seen.add(ms.map((m) => m.title + m.reward_free_coins).join());
    }
    expect(seen.size).toBeGreaterThan(10);
  });
});
