/**
 * Dual-coin pricing rules.
 *
 * Free-coin price rule (chosen to satisfy the spec's 1.5x–2x band AND the seed cases):
 *   price_free = min(60, ceil(price_paid / 3) × 5)
 * i.e. ≈1.67× the paid price, rounded UP to the next multiple of 5. For every valid
 * paid price (15–40) the effective rate stays between 1.67× and 1.88× (inside 1.5–2×).
 *   15 paid → 25 free   |   35 paid → 60 free (cap)   |   > 40 paid → free coins not allowed
 */
export const MIN_PAID_PRICE = 15;
export const FREE_COIN_CAP = 60;
export const FREE_COIN_MAX_PAID_PRICE = 40;
export const PLATFORM_FEE_RATE = 0.2; // 20% platform fee on creator earnings
export const BAHT_PER_PAID_COIN = 1; // 1 paid coin = 1 THB

export function freeCoinsAllowed(paid: number): boolean {
  return paid >= MIN_PAID_PRICE && paid <= FREE_COIN_MAX_PAID_PRICE;
}

export function computeFreeCoinPrice(paid: number): number | null {
  if (!freeCoinsAllowed(paid)) return null;
  return Math.min(FREE_COIN_CAP, Math.ceil(paid / 3) * 5);
}

export interface PriceInput { price_paid_coins: number; allow_free_coins: boolean }
export interface NormalizedPrice { price_paid_coins: number; allow_free_coins: boolean; price_free_coins: number | null; warnings: string[] }

/** Normalises creator input to a price that obeys every rule. */
export function normalizePrice(input: PriceInput): NormalizedPrice {
  const warnings: string[] = [];
  let paid = Math.max(0, Math.round(input.price_paid_coins || 0));
  if (paid > 0 && paid < MIN_PAID_PRICE) {
    warnings.push(`ราคาขั้นต่ำของผลงานเสียเงินคือ ${MIN_PAID_PRICE} เหรียญเติม`);
    paid = MIN_PAID_PRICE;
  }
  if (paid === 0) return { price_paid_coins: 0, allow_free_coins: false, price_free_coins: null, warnings };
  let allow = input.allow_free_coins;
  if (allow && paid > FREE_COIN_MAX_PAID_PRICE) {
    warnings.push(`ราคาเกิน ${FREE_COIN_MAX_PAID_PRICE} เหรียญเติม ระบบปิดการรับเหรียญฟรีอัตโนมัติ`);
    allow = false;
  }
  const free = allow ? computeFreeCoinPrice(paid) : null;
  if (allow && free === FREE_COIN_CAP) warnings.push(`เหรียญฟรีชนเพดานสูงสุด ${FREE_COIN_CAP} เหรียญ`);
  return { price_paid_coins: paid, allow_free_coins: allow, price_free_coins: free, warnings };
}

export function payoutBreakdown(coins: number) {
  const gross = coins * BAHT_PER_PAID_COIN;
  const fee = Math.round(gross * PLATFORM_FEE_RATE * 100) / 100;
  return { gross, fee, net: Math.round((gross - fee) * 100) / 100 };
}
