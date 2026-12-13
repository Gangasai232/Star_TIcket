import { useState, type FormEvent } from 'react';
import { ArrowRight, Calendar, MapPin, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { apiClient, ApiError } from '../api/client';
import type { User } from '../types';

interface AuthScreenProps {
  onAuthenticated: (token: string, user: User) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response =
        mode === 'login'
          ? await apiClient.login({ email, password })
          : await apiClient.register({ name, email, password });
      onAuthenticated(response.token, response.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to connect to the server');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Curated Live Experiences
          </div>

          <div className="space-y-4">
            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your front-row pass to{' '}
              <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 bg-clip-text text-transparent">
                unforgettable nights.
              </span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Discover concerts, tech summits, championship matches, and grand theatre with
              instant seat confirmation and zero-friction digital passes.
            </p>
          </div>

          {/* Preview Ticket Stub inspired by DICE & Fever */}
          <div className="relative max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#16192a] to-[#0f111c] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-dashed border-white/15 pb-4">
              <div>
                <span className="rounded-full bg-violet-500/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-violet-200">
                  Featured Drop • STR-CON-101
                </span>
                <h3 className="font-display mt-2 text-xl font-bold text-white">
                  Neon Horizons: Synthwave Live
                </h3>
              </div>
              <div className="rounded-xl bg-amber-400 px-3 py-2 text-center text-slate-950">
                <span className="block text-[10px] font-bold uppercase tracking-wider">VIP</span>
                <span className="font-display text-lg font-bold">$89</span>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                Starlight Dome, Austin
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-violet-400" />
                Instant QR &amp; Flexible Cancel
              </span>
            </div>
          </div>

          <div className="grid max-w-lg grid-cols-3 gap-4 pt-2 text-center sm:text-left">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <Ticket className="mx-auto h-5 w-5 text-amber-400 sm:mx-0" />
              <p className="mt-2 text-xs font-semibold text-white">Atomic Seat Lock</p>
              <p className="text-[11px] text-slate-400">Zero overselling guarantee</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <ShieldCheck className="mx-auto h-5 w-5 text-emerald-400 sm:mx-0" />
              <p className="mt-2 text-xs font-semibold text-white">Protected Passes</p>
              <p className="text-[11px] text-slate-400">Cancel anytime before start</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <Sparkles className="mx-auto h-5 w-5 text-violet-400 sm:mx-0" />
              <p className="mt-2 text-xs font-semibold text-white">Live Discovery</p>
              <p className="text-[11px] text-slate-400">Filter by city, date &amp; price</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-white/15 bg-[#111320]/90 p-7 shadow-2xl backdrop-blur-xl sm:p-8">
            <div role="tablist" aria-label="Authentication mode" className="mb-6 flex rounded-full border border-white/10 bg-black/30 p-1">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
                  mode === 'login' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
                  mode === 'register' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="font-display text-2xl font-bold text-white">
              {mode === 'login' ? 'Sign in to Star Ticket' : 'Create your Star Ticket pass'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {mode === 'login'
                ? 'Access upcoming events, manage bookings, and reserve seats.'
                : 'Join in seconds to book tickets across concerts, sports, and theatre.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-slate-300">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@starticket.com"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 disabled:opacity-60"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 border-t border-white/10 pt-5">
              <p className="mb-2.5 text-xs font-medium uppercase tracking-wider text-slate-400">
                Quick Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillDemoCredentials('alex@starticket.com', 'User123!')}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left text-xs transition hover:border-amber-400/50 hover:bg-white/10"
                >
                  <span className="block font-semibold text-white">Member Demo</span>
                  <span className="text-[11px] text-slate-400">alex@starticket.com</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoCredentials('admin@starticket.com', 'Admin123!')}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left text-xs transition hover:border-violet-400/50 hover:bg-white/10"
                >
                  <span className="block font-semibold text-violet-200">Admin Demo</span>
                  <span className="text-[11px] text-slate-400">admin@starticket.com</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
