'use client';
import { useState } from 'react';
import { Logo, Icon } from '@/components/ui';
import { api } from '@/lib/client';

// حسابات تجريبية تظهر على صفحة الدخول (للنسخة التجريبية فقط).
// تظهر لو ضبطت NEXT_PUBLIC_DEMO_LOGIN=1 و NEXT_PUBLIC_DEMO_PASSWORD في الاستضافة. غير كده الصفحة زي ما هي.
const DEMO_ON = process.env.NEXT_PUBLIC_DEMO_LOGIN === '1' && !!process.env.NEXT_PUBLIC_DEMO_PASSWORD;
const DEMO_PW = process.env.NEXT_PUBLIC_DEMO_PASSWORD || '';
const DEMO_ACCOUNTS = [
  { user: 'demo', title: 'مالك', hint: 'كل الفروع + التقارير + المخزن الرئيسي' },
  { user: 'demobranch', title: 'فرع', hint: 'يشوف مخزون الكل ويعدّل ويبيع في فرعه فقط' },
];

export default function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function login(u, p) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api('/api/auth/login', { method: 'POST', body: { username: u.trim(), password: p } });
      window.location.href = '/dashboard';
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    login(username, password);
  }

  function demoLogin(a) {
    setUsername(a.user);
    setPassword(DEMO_PW);
    login(a.user, DEMO_PW);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo size={56} />
          <h1 className="mt-4 text-3xl font-bold tracking-tight">Matrix</h1>
          <p className="mt-1.5 text-sm text-slate-400">نظام المبيعات والمخزون متعدد الفروع</p>
        </div>

        <form onSubmit={submit} className="panel space-y-4 p-6" autoComplete="on">
          <div>
            <label className="label" htmlFor="username">اسم المستخدم</label>
            <input id="username" name="username" className="input" dir="ltr" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
          </div>
          <div>
            <label className="label" htmlFor="password">كلمة المرور</label>
            <div className="relative">
              <input id="password" name="password" type={show ? 'text' : 'password'} className="input pe-16" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 end-2 my-1.5 rounded-lg px-2.5 text-xs text-slate-400 hover:bg-white/10 hover:text-white">
                {show ? 'إخفاء' : 'إظهار'}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200">
              <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary w-full py-3" disabled={busy || !username || !password}>
            {busy ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}
          </button>
        </form>

        {DEMO_ON && (
          <section className="panel mt-4 space-y-3 p-4" aria-label="حسابات تجريبية">
            <div>
              <h2 className="text-sm font-semibold">جرّب النظام بحساب تجريبي</h2>
              <p className="mt-1 text-[11px] leading-5 text-slate-400">بيانات وهمية. اضغط على الحساب لتسجيل الدخول مباشرة.</p>
            </div>
            {DEMO_ACCOUNTS.map((a) => (
              <button key={a.user} type="button" disabled={busy} onClick={() => demoLogin(a)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-start transition hover:bg-white/[0.07] disabled:opacity-60">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">دخول كـ {a.title}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">{a.hint}</span>
                  <span className="mt-1 block text-[11px] text-slate-500" dir="ltr" style={{ textAlign: 'right' }}>{a.user} / {DEMO_PW}</span>
                </span>
                <Icon name="logout" size={18} className="shrink-0 text-brand-300 [transform:scaleX(-1)]" />
              </button>
            ))}
          </section>
        )}

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <Icon name="lock" size={13} /> اتصال مشفّر وجلسة محمية
        </p>
      </div>
    </main>
  );
}
