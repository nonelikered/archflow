import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { PhaseStatus, PortalView, Project, ProjectPhase } from '../types/archflow';
import { PortalNav } from './PortalNav';

interface TimelineViewProps {
  project: Project;
  onAddPhase: (phase: ProjectPhase) => void;
  onChangePhaseStatus: (phaseId: string, status: PhaseStatus) => void;
  onDeletePhase: (phaseId: string) => void;
  onNavigate: (view: PortalView) => void;
  onSignOut: () => void;
}

export function TimelineView({
  project,
  onAddPhase,
  onChangePhaseStatus,
  onDeletePhase,
  onNavigate,
  onSignOut,
}: TimelineViewProps) {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<PhaseStatus>('Pending');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddPhase({
      id: `ph-${Date.now()}`,
      name: name.trim(),
      date: date.trim() || 'TBD',
      status,
    });
    setName('');
    setDate('');
    setStatus('Pending');
  };

  return (
    <div className="arch-blueprint-bg min-h-screen flex flex-col">
      <PortalNav
        mode="subview"
        activeView="timeline"
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12">
        <h1 className="font-display text-3xl font-bold text-white mb-1">
          Full Timeline
        </h1>
        <p className="text-xs text-slate-400 mb-8">Project: {project.name}</p>

        {/* form to add a new phase */}
        <form
          onSubmit={handleSubmit}
          className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-[#e5b53a] rounded-[3px] p-7 mb-8"
        >
          <div className="text-[11px] font-bold tracking-[0.16em] text-[#e5b53a] uppercase mb-5">
            Add Phase
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end mb-5">
            <div className="md:col-span-6">
              <label
                htmlFor="phase-name-input"
                className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
              >
                Phase / Milestone Name
              </label>
              <input
                id="phase-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Site Visit & Pre-Design"
                required
                className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="phase-date-input"
                className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
              >
                Date
              </label>
              <input
                id="phase-date-input"
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="e.g. Jun 2026"
                className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="phase-status-select"
                className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
              >
                Status
              </label>
              <select
                id="phase-status-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as PhaseStatus)}
                className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white focus:outline-none cursor-pointer"
              >
                <option value="Pending">Pending</option>
                <option value="Active">Active</option>
                <option value="Done">Done</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="bg-[#e5b53a] hover:bg-[#d4a328] text-slate-950 font-bold text-[11px] tracking-[0.14em] uppercase px-6 py-2.5 rounded-[3px] transition-colors cursor-pointer whitespace-nowrap"
          >
            + Add Phase
          </button>
        </form>

        {/* list of milestones and status dropdowns */}
        {project.phases.length === 0 ? (
          <div className="border border-dashed border-slate-800 rounded-[3px] py-12 text-center bg-[#0c111c]/60">
            <p className="text-xs text-slate-500">
              No milestone phases added yet. Add one above.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {project.phases.map((phase) => (
              <div
                key={phase.id}
                className="bg-[#0e1522] border border-slate-800/90 border-l-2 border-l-[#e5b53a] rounded-[3px] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {phase.status === 'Done' ? (
                    <span
                      className="w-6 h-6 rounded-full border border-emerald-500/60 bg-emerald-500/15 text-emerald-400 inline-flex items-center justify-center shrink-0"
                      aria-label="Done"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : phase.status === 'Active' ? (
                    <span
                      className="w-6 h-6 rounded-full border border-[#e5b53a] bg-[#e5b53a]/10 inline-flex items-center justify-center shrink-0"
                      aria-label="Active"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#e5b53a]" />
                    </span>
                  ) : (
                    <span
                      className="w-6 h-6 rounded-full border border-slate-700 bg-slate-800/60 inline-flex items-center justify-center shrink-0"
                      aria-label="Pending"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                    </span>
                  )}

                  <span className="text-sm font-semibold text-white truncate">
                    {phase.name}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                  <span className="text-xs text-slate-400 font-mono-num mr-1">
                    {phase.date}
                  </span>

                  <select
                    aria-label={`Status for ${phase.name}`}
                    value={phase.status}
                    onChange={(e) =>
                      onChangePhaseStatus(phase.id, e.target.value as PhaseStatus)
                    }
                    className={`bg-[#141c2b] border rounded-[2px] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer focus:outline-none focus:border-[#e5b53a] ${
                      phase.status === 'Done'
                        ? 'border-emerald-500/40 text-emerald-400'
                        : phase.status === 'Active'
                        ? 'border-[#e5b53a]/50 text-[#e5b53a]'
                        : 'border-slate-700 text-slate-300'
                    }`}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Active">Active</option>
                    <option value="Done">Done</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => onDeletePhase(phase.id)}
                    aria-label={`Delete milestone ${phase.name}`}
                    className="inline-flex items-center justify-center w-7 h-7 border border-rose-500/30 text-rose-400/80 hover:text-rose-300 hover:border-rose-400 rounded-[2px] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
