import React from 'react';
import { Check, FileText } from 'lucide-react';
import type { PortalView, Project } from '../types/archflow';
import { computeRevisionMetrics } from '../utils/portalLogic';
import { PortalNav } from './PortalNav';

interface DashboardViewProps {
  displayName: string;
  project: Project;
  onNavigate: (view: PortalView) => void;
  onSignOut: () => void;
}

export function DashboardView({
  displayName,
  project,
  onNavigate,
  onSignOut,
}: DashboardViewProps) {
  const revisionMetrics = computeRevisionMetrics(project.revisions);
  const visiblePhases = project.phases.slice(0, 4);
  const visibleDocs = project.documents.slice(0, 4);
  const visibleRevisions = project.revisions.slice(0, 3);

  return (
    <div className="arch-blueprint-bg min-h-screen flex flex-col">
      <PortalNav
        mode="dashboard"
        activeView="dashboard"
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 flex flex-col justify-between">
        <div>
          {/* user greeting + active project badge */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
            <div>
              <div className="text-[11px] font-bold tracking-[0.18em] text-[#e5b53a] uppercase mb-2">
                Good Day
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white text-balance">
                Welcome, <span className="text-[#e5b53a]">{displayName}</span>
              </h1>
            </div>

            <div className="sm:text-right">
              <div className="text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">
                Active Project
              </div>
              <div className="text-base font-bold text-white mt-0.5">{project.name}</div>
              <div className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-0.5 bg-[#111927] border border-[#e5b53a]/40 rounded-[2px] text-[11px] font-semibold text-[#e5b53a]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#e5b53a]" aria-hidden="true" />
                <span>{project.phase}</span>
              </div>
            </div>
          </div>

          {/* 3 main cards: project status, docs, and revision log */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            <section className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-[#e5b53a] rounded-[3px] p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <h2 className="text-[11px] font-bold tracking-[0.14em] text-[#e5b53a] uppercase">
                    Project Status
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('timeline')}
                    className="text-xs text-slate-400 hover:text-[#e5b53a] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Full Timeline →
                  </button>
                </div>

                <div className="mb-4">
                  <div className="text-base font-bold text-white">{project.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{project.location}</div>
                </div>

                <div className="border-t border-slate-800/80 pt-4 space-y-3.5">
                  {visiblePhases.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      No milestones scheduled yet.
                    </p>
                  ) : (
                    visiblePhases.map((phase) => (
                      <div
                        key={phase.id}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {phase.status === 'Done' ? (
                            <span
                              className="w-5 h-5 rounded-full border border-emerald-500/60 bg-emerald-500/15 text-emerald-400 inline-flex items-center justify-center shrink-0"
                              aria-label="Done"
                            >
                              <Check className="w-3 h-3" />
                            </span>
                          ) : phase.status === 'Active' ? (
                            <span
                              className="w-5 h-5 rounded-full border border-[#e5b53a] bg-[#e5b53a]/10 inline-flex items-center justify-center shrink-0"
                              aria-label="Active"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[#e5b53a]" />
                            </span>
                          ) : (
                            <span
                              className="w-5 h-5 rounded-full border border-slate-700 bg-slate-800/60 inline-flex items-center justify-center shrink-0"
                              aria-label="Pending"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                            </span>
                          )}
                          <span className="text-slate-200 font-medium truncate">
                            {phase.name}
                          </span>
                        </div>
                        <span className="text-[#e5b53a] font-mono-num shrink-0">
                          {phase.date}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800/60">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-slate-400">Overall Progress</span>
                  <span className="text-[#e5b53a] font-bold font-mono-num">
                    {project.progress}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#e5b53a] transition-all duration-300"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>
            </section>

            <section className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-[#e5b53a] rounded-[3px] p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <h2 className="text-[11px] font-bold tracking-[0.14em] text-[#e5b53a] uppercase">
                    Document Center
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('documents')}
                    className="text-xs text-slate-400 hover:text-[#e5b53a] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Upload →
                  </button>
                </div>

                {visibleDocs.length === 0 ? (
                  <div className="py-12 text-center border-b border-slate-800/60">
                    <p className="text-xs text-slate-500">No documents uploaded yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/70 border-b border-slate-800/60">
                    {visibleDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText
                            className="w-3.5 h-3.5 text-[#e5b53a] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-slate-200 font-medium truncate">
                            {doc.name}
                          </span>
                          {doc.isLatest && (
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400 border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 rounded-[2px] shrink-0">
                              Latest
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                            doc.status === 'Approved'
                              ? 'text-emerald-400'
                              : doc.status === 'In Review'
                              ? 'text-sky-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {doc.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 bg-[#141d2e] border-l-2 border-[#e5b53a] p-3.5 text-xs text-slate-400 leading-relaxed">
                <strong className="text-[#e5b53a]">Version Control:</strong> Files tagged{' '}
                <em className="text-slate-300">Latest</em> are the current approved versions.
                Always open these to avoid using outdated drawings.
              </div>
            </section>

            <section className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-[#e5b53a] rounded-[3px] p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <h2 className="text-[11px] font-bold tracking-[0.14em] text-[#e5b53a] uppercase">
                    Revision Log
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('revisions')}
                    className="text-xs text-slate-400 hover:text-[#e5b53a] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Log Change →
                  </button>
                </div>

                <div className="grid grid-cols-12 gap-2 pb-2 border-b border-slate-800/80 text-[10px] font-bold tracking-[0.12em] uppercase text-slate-400">
                  <div className="col-span-6">Change Request</div>
                  <div className="col-span-3">Date</div>
                  <div className="col-span-3 text-right">Status</div>
                </div>

                {visibleRevisions.length === 0 ? (
                  <div className="py-7 text-center">
                    <p className="text-xs text-slate-500">No revisions logged yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/60">
                    {visibleRevisions.map((rev) => (
                      <div
                        key={rev.id}
                        className="grid grid-cols-12 gap-2 py-2.5 text-xs items-center"
                      >
                        <div className="col-span-6 text-slate-200 truncate">{rev.title}</div>
                        <div className="col-span-3 text-slate-400 font-mono-num truncate">
                          {rev.date}
                        </div>
                        <div className="col-span-3 text-right">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              rev.status === 'Approved'
                                ? 'text-emerald-400'
                                : rev.status === 'In Review'
                                ? 'text-sky-400'
                                : 'text-[#e5b53a]'
                            }`}
                          >
                            {rev.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-4 border border-slate-800 divide-x divide-slate-800 bg-[#0b101b] mt-4">
                  <div className="py-3.5 px-2 text-center">
                    <div className="text-lg font-bold text-[#e5b53a] font-mono-num">
                      {revisionMetrics.total}
                    </div>
                    <div className="text-[9px] font-bold tracking-[0.12em] text-slate-400 uppercase mt-1">
                      Total
                    </div>
                  </div>
                  <div className="py-3.5 px-2 text-center">
                    <div className="text-lg font-bold text-emerald-400 font-mono-num">
                      {revisionMetrics.approved}
                    </div>
                    <div className="text-[9px] font-bold tracking-[0.12em] text-slate-400 uppercase mt-1">
                      Approved
                    </div>
                  </div>
                  <div className="py-3.5 px-2 text-center">
                    <div className="text-lg font-bold text-sky-400 font-mono-num">
                      {revisionMetrics.inReview}
                    </div>
                    <div className="text-[9px] font-bold tracking-[0.12em] text-slate-400 uppercase mt-1">
                      In Review
                    </div>
                  </div>
                  <div className="py-3.5 px-2 text-center">
                    <div className="text-lg font-bold text-[#e5b53a] font-mono-num">
                      {revisionMetrics.pending}
                    </div>
                    <div className="text-[9px] font-bold tracking-[0.12em] text-slate-400 uppercase mt-1">
                      Pending
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 bg-[#141d2e] border-l-2 border-[#e5b53a] p-3.5 text-xs text-slate-400 leading-relaxed">
                <strong className="text-[#e5b53a]">Scope Watch:</strong> Each approved revision may
                affect the project timeline and budget. All changes are logged here to prevent
                undocumented scope creep.
              </div>
            </section>
          </div>
        </div>

        <footer className="border-t border-[#e5b53a]/20 mt-14 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>ARCH—FLOW &copy; 2026 — Proposed for ARCH Architects</div>
          <div>By: Grumo · Despojo · Mariveles · Torred</div>
        </footer>
      </main>
    </div>
  );
}
