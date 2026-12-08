import { Shell } from '@/components/admin/shell';
import { Icon } from '@/components/icons';
import { useState } from 'react';
import { Button, Field, Input } from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';
import { saveUpiSettings, useUpiSettings, type UpiSettings } from '@/lib/data';

// Guests pay the ₹249 booking fee to this UPI ID from the app.
function UpiSettingsSection() {
  const { data } = useUpiSettings();
  return data ? <UpiSettingsForm saved={data} /> : null;
}

function UpiSettingsForm({ saved }: { saved: UpiSettings }) {
  const [upiId, setUpiId] = useState(saved.upi_id);
  const [upiName, setUpiName] = useState(saved.upi_name);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | string>('idle');
  const validId = !upiId.trim() || /^[\w.-]{2,}@[a-zA-Z][\w.-]*$/.test(upiId.trim());
  async function save() {
    setState('saving');
    try { await saveUpiSettings({ upi_id: upiId, upi_name: upiName }); setState('saved'); }
    catch (caught) { setState(caught instanceof Error ? caught.message : 'Could not save.'); }
  }
  return <section className="mx-4 mt-4 space-y-3 rounded-2xl border border-line p-4">
    <div><p className="text-[15px] font-bold">Booking fee payments</p>
      <p className="mt-1 text-[13px] leading-5 text-muted">Guests pay the ₹249 booking fee by UPI to this ID when they book in the app. Leave it empty to collect the fee at the stay.</p></div>
    <Field label="UPI ID" error={validId ? null : 'Looks like name@bank, for example vagago@okaxis'}>
      <Input value={upiId} onChange={(event) => { setUpiId(event.target.value); setState('idle'); }} placeholder="yourname@okaxis" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" />
    </Field>
    <Field label="Name guests see" hint="As shown in UPI apps, for example VagaGo">
      <Input value={upiName} onChange={(event) => { setUpiName(event.target.value); setState('idle'); }} placeholder="VagaGo" maxLength={60} />
    </Field>
    <Button className="w-full" disabled={!validId || state === 'saving'} onClick={() => void save()}>{state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : 'Save'}</Button>
    {state !== 'idle' && state !== 'saving' && state !== 'saved' ? <p className="text-[13px] text-danger">{state}</p> : null}
  </section>;
}

export default function Account() {
  const { username, signOut } = useAuth();
  return <Shell title="Account">
    <div className="flex items-center gap-4 px-4 pt-6 pb-2">
      <div className="grid size-14 place-items-center rounded-full bg-forest text-[22px] font-bold text-white uppercase">{username.slice(0, 1)}</div>
      <div><p className="text-[18px] font-bold capitalize">{username}</p><p className="text-[13px] text-muted">VagaGo admin</p></div>
    </div>
    <UpiSettingsSection />
    <section className="mx-4 mt-4 rounded-2xl border border-line p-4">
      <p className="text-[15px] font-bold">Install on your phone</p>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[14px] leading-6 text-muted">
        <li>Open this page in Safari (iPhone) or Chrome (Android).</li>
        <li>Tap Share, then <b className="text-ink">Add to Home Screen</b> (Chrome: menu ⋮ → Install app).</li>
        <li>Open VagaGo Admin from your home screen.</li>
      </ol>
    </section>
    <div className="px-4 pt-6">
      <Button variant="danger" className="w-full" onClick={() => void signOut()}><span className="inline-flex items-center gap-2"><Icon name="logout" size={18} />Sign out</span></Button>
    </div>
  </Shell>;
}
