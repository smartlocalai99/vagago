import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { readCache, writeCache } from '@/lib/cache';
import { supabase } from '@/lib/supabase';

// Where guests send the booking fee. Set in the admin dashboard (Account → Booking fee payments).
export type UpiPayee = { id: string; name: string };
export type UpiApp = 'gpay' | 'phonepe' | 'paytm' | 'any';

const cacheKey = '@vagago/upi-payee:v1';
let loaded: UpiPayee | null | undefined;
let pending: Promise<UpiPayee | null> | null = null;

async function fetchPayee(): Promise<UpiPayee | null> {
  const { data, error } = await supabase.from('app_settings').select('key, value').in('key', ['upi_id', 'upi_name']);
  if (error) throw error;
  const id = data.find((row) => row.key === 'upi_id')?.value.trim();
  const name = data.find((row) => row.key === 'upi_name')?.value.trim();
  return id ? { id, name: name || 'VagaGo' } : null;
}

// The payee is read once per app launch (the cached copy shows instantly meanwhile).
export function useUpiPayee() {
  const [payee, setPayee] = useState<UpiPayee | null | undefined>(loaded);
  useEffect(() => {
    if (loaded !== undefined) return;
    let live = true;
    void readCache<UpiPayee | null>(cacheKey).then((cached) => { if (live && cached && loaded === undefined) setPayee(cached.value); });
    pending ??= fetchPayee().then((value) => { loaded = value; writeCache(cacheKey, value); return value; }).finally(() => { pending = null; });
    void pending.then((value) => { if (live) setPayee(value); }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  return payee;
}

function payQuery(payee: UpiPayee, amount: number, note: string) {
  const params: [string, string][] = [['pa', payee.id], ['pn', payee.name], ['am', amount.toFixed(2)], ['cu', 'INR'], ['tn', note]];
  return params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
}

// iPhone apps answer to their own address; Android shows its UPI app chooser for upi://.
const appLinks: Record<UpiApp, string[]> = {
  gpay: ['tez://upi/pay', 'gpay://upi/pay'],
  phonepe: ['phonepe://pay'],
  paytm: ['paytmmp://pay', 'paytm://upi/pay'],
  any: ['upi://pay'],
};

// Opens the UPI app with the payee, amount and note filled in. False when no such app is installed.
export async function openUpiPayment(app: UpiApp, payee: UpiPayee, amount: number, note: string) {
  const query = payQuery(payee, amount, note);
  for (const base of appLinks[app]) {
    try {
      await Linking.openURL(`${base}?${query}`);
      return true;
    } catch {
      // Try the next address for this app.
    }
  }
  return false;
}
