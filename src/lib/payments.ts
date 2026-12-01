import "server-only";

/**
 * Payment provider boundary. Handly ships with a built-in card processor so the
 * marketplace works end to end without third-party keys. To go live, implement
 * this interface with Stripe Connect (PaymentIntents with application_fee_amount,
 * transfers on release, refunds) and swap the export at the bottom of this file.
 */
export type ChargeInput = { amount: number; cardNumber: string; expiry: string; cvc: string; postcode?: string; description: string };
export type ChargeResult = { ok: true; reference: string; brand: string; last4: string } | { ok: false; error: string; field?: "card" | "expiry" | "cvc" };

export interface PaymentProvider {
  charge(input: ChargeInput): Promise<ChargeResult>;
  chargeSaved(input: { amount: number; last4: string; description: string }): Promise<ChargeResult>;
  refund(input: { reference: string; amount: number }): Promise<{ ok: boolean }>;
  transfer(input: { providerId: string; amount: number }): Promise<{ ok: boolean; reference: string }>;
}

function luhn(num: string) {
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = Number(num[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function brandOf(num: string) {
  if (/^4/.test(num)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(num)) return "Mastercard";
  if (/^3[47]/.test(num)) return "Amex";
  return "Card";
}

const ref = (p: string) => `${p}_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`;

const handlyPay: PaymentProvider = {
  async charge({ cardNumber, expiry, cvc }) {
    const num = cardNumber.replace(/\D/g, "");
    if (num.length < 13 || !luhn(num)) return { ok: false, error: "Your card number is incomplete or invalid.", field: "card" };
    const m = expiry.replace(/\s/g, "").match(/^(\d{2})\/?(\d{2})$/);
    if (!m) return { ok: false, error: "Enter the expiry date as MM / YY.", field: "expiry" };
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    const now = new Date();
    if (month < 1 || month > 12 || year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1))
      return { ok: false, error: "Your card has expired.", field: "expiry" };
    if (!/^\d{3,4}$/.test(cvc)) return { ok: false, error: "Your card's security code is incomplete.", field: "cvc" };
    if (num === "4000000000000002") return { ok: false, error: "Your card was declined. Try a different card.", field: "card" };
    if (num === "4000000000009995") return { ok: false, error: "Your card has insufficient funds.", field: "card" };
    await new Promise((r) => setTimeout(r, 700));
    return { ok: true, reference: ref("pay"), brand: brandOf(num), last4: num.slice(-4) };
  },
  async chargeSaved({ last4 }) {
    await new Promise((r) => setTimeout(r, 300));
    return { ok: true, reference: ref("pay"), brand: "Visa", last4 };
  },
  async refund() {
    return { ok: true };
  },
  async transfer() {
    return { ok: true, reference: ref("tr") };
  },
};

export const payments: PaymentProvider = handlyPay;
