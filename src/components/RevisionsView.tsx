import React, { useState } from 'react';
import { FileEdit, X } from 'lucide-react';
import type { PortalView, Project, RevisionItem, RevisionStatus } from '../types/archflow';
import { computeRevisionMetrics } from '../utils/portalLogic';
import { PortalNav } from './PortalNav';

interface RevisionsViewProps {
  project: Project;
  onAddRevision: (revision: RevisionItem) => void;
  onChangeRevisionStatus: (revisionId: string, status: RevisionStatus) => void;
  onDeleteRevision: (revisionId: string) => void;
  onNavigate: (view: PortalView) => void;
  onSignOut: () => void;
}

export function RevisionsView({
  project,
  onAddRevision,
  onChangeRevisionStatus,
  onDeleteRevision,
  onNavigate,
  onSignOut,
}: RevisionsViewProps) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<RevisionStatus>('Pending');

  const metrics = computeRevisionMetrics(project.revisions);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddRevision({
      id: `rev-${Date.now()}`,
      title: title.trim(),
      date: date.trim() || 'TBD',
      status,
    });
    setTitle('');
    setDate('');
    setStatus('Pending');
  };

  return (
    <div className="arch-blueprint-bg min-h-screen flex flex-col">
      <PortalNav
        mode="subview"
        activeView="revisions"
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12">
        <h1 className="font-display text-3xl font-bold text-white mb-1">
          Revision Log
        </h1>
        <p className="text-xs text-slate-400 mb-8">Project: {project.name}</p>

        {/* status count cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-[#e5b53a] rounded-[3px] py-5 px-4 text-center">
            <div className="text-2xl font-bold text-[#e5b53a] font-mono-num">
              {metrics.total}
            </div>
            <div className="text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mt-1.5">
              Total
            </div>
          </div>

          <div className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-emerald-500 rounded-[3px] py-5 px-4 text-center">
            <div className="text-2xl font-bold text-emerald-400 font-mono-num">
              {metrics.approved}
            </div>
            <div className="text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mt-1.5">
              Approved
            </div>
          </div>

          <div className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-sky-500 rounded-[3px] py-5 px-4 text-center">
            <div className="text-2xl font-bold text-sky-400 font-mono-num">
              {metrics.inReview}
            </div>
            <div className="text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mt-1.5">
              In Review
            </div>
          </div>

          <div className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-[#e5b53a] rounded-[3px] py-5 px-4 text-center">
            <div className="text-2xl font-bold text-[#e5b53a] font-mono-num">
              {metrics.pending}
            </div>
            <div className="text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mt-1.5">
              Pending
            </div>
          </div>
        </div>

        {/* form to add a change request */}
        <form
          onSubmit={handleSubmit}
          className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-[#e5b53a] rounded-[3px] p-7 mb-8"
        >
          <div className="text-[11px] font-bold tracking-[0.16em] text-[#e5b53a] uppercase mb-5">
            Add Revision
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end mb-5">
            <div className="md:col-span-6">
              <label
                htmlFor="revision-title-input"
                className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
              >
                Change Request
              </label>
              <input
                id="revision-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Increase living room width +0.5m"
                required
                className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="revision-date-input"
                className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
              >
                Date
              </label>
              <input
                id="revision-date-input"
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="e.g. May 15"
                className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="revision-status-select"
                className="block text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-1.5"
              >
                Status
              </label>
              <select
                id="revision-status-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as RevisionStatus)}
                className="w-full bg-[#151c28] border border-slate-700/80 focus:border-[#e5b53a] rounded-[2px] px-3.5 py-2.5 text-sm text-white focus:outline-none cursor-pointer"
              >
                <option value="Pending">Pending</option>
                <option value="In Review">In Review</option>
                <option value="Approved">Approved</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="bg-[#e5b53a] hover:bg-[#d4a328] text-slate-950 font-bold text-[11px] tracking-[0.14em] uppercase px-6 py-2.5 rounded-[3px] transition-colors cursor-pointer whitespace-nowrap"
          >
            + Add Revision
          </button>
        </form>

        {/* change requests table */}
        <section className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-[#e5b53a] rounded-[3px] p-7">
          <div className="text-[11px] font-bold tracking-[0.16em] text-[#e5b53a] uppercase mb-5">
            All Change Requests
          </div>

          {project.revisions.length === 0 ? (
            <div>
              <div className="grid grid-cols-12 gap-2 pb-3 border-b border-slate-800 text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400">
                <div className="col-span-6">Change Request</div>
                <div className="col-span-3">Date</div>
                <div className="col-span-3">Status</div>
              </div>
              <div className="py-12 text-center">
                <div className="flex justify-center mb-3">
                  <FileEdit className="w-7 h-7 text-slate-600" aria-hidden="true" />
                </div>
                <p className="text-xs text-slate-500">
                  No revisions yet. Add one above.
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400">
                    <th className="pb-3 pr-4">Change Request</th>
                    <th className="pb-3 px-4">Date</th>
                    <th className="pb-3 px-4">Status</th>
                    <th className="pb-3 pl-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {project.revisions.map((rev) => (
                    <tr key={rev.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 pr-4 font-semibold text-white">
                        {rev.title}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 font-mono-num whitespace-nowrap">
                        {rev.date}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Status for revision ${rev.title}`}
                          value={rev.status}
                          onChange={(e) =>
                            onChangeRevisionStatus(rev.id, e.target.value as RevisionStatus)
                          }
                          className={`bg-[#141c2b] border rounded-[2px] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer focus:outline-none focus:border-[#e5b53a] ${
                            rev.status === 'Approved'
                              ? 'border-emerald-500/40 text-emerald-400'
                              : rev.status === 'In Review'
                              ? 'border-sky-500/40 text-sky-400'
                              : 'border-[#e5b53a]/40 text-[#e5b53a]'
                          }`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Review">In Review</option>
                          <option value="Approved">Approved</option>
                        </select>
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteRevision(rev.id)}
                          aria-label={`Delete revision ${rev.title}`}
                          className="inline-flex items-center justify-center w-7 h-7 border border-rose-500/30 text-rose-400/80 hover:text-rose-300 hover:border-rose-400 rounded-[2px] transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
