import React, { useEffect, useState } from 'react';
import type { Project } from '../types/archflow';
import { clampProgress, parsePhasesText } from '../utils/portalLogic';

interface LoginModalProps {
  onClose: () => void;
  onLogin: (
    username: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onSwitchToSignup: () => void;
}

// login and sign up popups
export function LoginModal({
  onClose,
  onLogin,
  onSwitchToSignup,
}: LoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const result = await onLogin(username, password);
      if (!result.ok) {
        setError(result.error || 'Incorrect credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="w-full max-w-[420px] bg-[#0c1017] border border-[#e5b53a]/80 p-8 sm:p-9 shadow-2xl">
        <h2
          id="login-modal-title"
          className="text-base font-bold text-center text-white mb-6"
        >
          Login Portal
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-username" className="sr-only">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError('');
              }}
              placeholder="Username"
              required
              autoFocus
              className="w-full bg-[#1a2029] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="sr-only">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="Password"
              required
              className="w-full bg-[#1a2029] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#e5b53a] hover:bg-[#d4a328] text-slate-950 font-bold text-xs tracking-[0.14em] uppercase py-3 rounded-[2px] transition-colors cursor-pointer"
          >
            Login
          </button>
        </form>

        {error && (
          <p role="alert" className="text-center text-xs text-rose-400 mt-3">
            {error}
          </p>
        )}

        <div className="text-center text-xs text-slate-400 mt-5">
          New client?{' '}
          <button
            type="button"
            onClick={onSwitchToSignup}
            className="text-[#e5b53a] font-semibold hover:underline cursor-pointer"
          >
            Create Account
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="block mx-auto mt-4 text-[11px] tracking-[0.14em] uppercase text-slate-400 hover:text-white cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

interface SignupModalProps {
  onClose: () => void;
  onRegister: (payload: {
    firstName: string;
    lastName: string;
    username: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onSwitchToLogin: () => void;
}

export function SignupModal({
  onClose,
  onRegister,
  onSwitchToLogin,
}: SignupModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await onRegister({ firstName, lastName, username, password });
      if (!result.ok) {
        setError(result.error ?? 'Unable to create account.');
        setCreated(false);
      } else {
        setCreated(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signup-modal-title"
    >
      <div className="w-full max-w-[420px] bg-[#0c1017] border border-[#e5b53a]/80 p-8 sm:p-9 shadow-2xl">
        <h2
          id="signup-modal-title"
          className="text-base font-bold text-center text-white mb-6"
        >
          Create Account
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="signup-first-name" className="sr-only">
              First Name
            </label>
            <input
              id="signup-first-name"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First Name"
              required
              autoFocus
              className="w-full bg-[#1a2029] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-last-name" className="sr-only">
              Last Name
            </label>
            <input
              id="signup-last-name"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last Name"
              required
              className="w-full bg-[#1a2029] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-username" className="sr-only">
              Username
            </label>
            <input
              id="signup-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              required
              className="w-full bg-[#1a2029] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="sr-only">
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              className="w-full bg-[#1a2029] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#e5b53a] hover:bg-[#d4a328] text-slate-950 font-bold text-xs tracking-[0.14em] uppercase py-3 rounded-[2px] transition-colors cursor-pointer"
          >
            Register
          </button>
        </form>

        {error && (
          <p role="alert" className="text-center text-xs text-rose-400 mt-3">
            {error}
          </p>
        )}

        {created && (
          <p role="status" className="text-center text-xs text-emerald-400 mt-3 font-medium">
            Account created!
          </p>
        )}

        <div className="text-center text-xs text-slate-400 mt-4">
          Have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-[#e5b53a] font-semibold hover:underline cursor-pointer"
          >
            Back to Login
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="block mx-auto mt-4 text-[11px] tracking-[0.14em] uppercase text-slate-400 hover:text-white cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

interface NewProjectModalProps {
  onClose: () => void;
  onCreate: (project: Project, phasesRaw: string) => Promise<void> | void;
}

// popup to create a new project
export function NewProjectModal({ onClose, onCreate }: NewProjectModalProps) {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [phase, setPhase] = useState('');
  const [progress, setProgress] = useState('20');
  const [phasesRaw, setPhasesRaw] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !location.trim() || !phase.trim()) return;

    const parsedPhases = parsePhasesText(phasesRaw);
    onCreate(
      {
        id: `proj-${Date.now()}`,
        name: name.trim(),
        location: location.trim(),
        phase: phase.trim(),
        progress: clampProgress(progress),
        documents: [],
        phases:
          parsedPhases.length > 0
            ? parsedPhases
            : [
                {
                  id: `ph-${Date.now()}`,
                  name: 'Site Visit & Surveying',
                  date: 'TBD',
                  status: 'Pending',
                },
              ],
        revisions: [],
      },
      phasesRaw
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-project-modal-title"
    >
      <div className="w-full max-w-[460px] bg-[#0c1017] border border-[#e5b53a]/80 p-8 shadow-2xl">
        <h2
          id="new-project-modal-title"
          className="font-display text-xl font-bold text-[#e5b53a] mb-6"
        >
          New Project
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="new-proj-name"
              className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
            >
              Project Name
            </label>
            <input
              id="new-proj-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Residencia De La Cruz"
              required
              autoFocus
              className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-proj-location"
              className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
            >
              Location
            </label>
            <input
              id="new-proj-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Banilad, Cebu City"
              required
              className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-proj-phase"
              className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
            >
              Current Phase
            </label>
            <input
              id="new-proj-phase"
              type="text"
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
              placeholder="e.g. Design Phase"
              required
              className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-proj-progress"
              className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
            >
              Overall Progress (%)
            </label>
            <input
              id="new-proj-progress"
              type="number"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(e.target.value)}
              placeholder="e.g. 20"
              required
              className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-proj-phases"
              className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
            >
              Phases (One per line, format: Phase Name | Date)
            </label>
            <textarea
              id="new-proj-phases"
              rows={3}
              value={phasesRaw}
              onChange={(e) => setPhasesRaw(e.target.value)}
              placeholder={'e.g.\nSite Visit | Mar 10\nDesign | Apr 5\nConstruction | Jun 2026'}
              className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center gap-4 pt-2">
            <button
              type="submit"
              className="flex-1 bg-[#e5b53a] hover:bg-[#d4a328] text-slate-950 font-bold text-xs tracking-[0.14em] uppercase py-3 rounded-[2px] transition-colors cursor-pointer"
            >
              Add Project
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-slate-400 hover:text-white px-3 py-2 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
