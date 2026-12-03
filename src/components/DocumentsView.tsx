import React, { useRef, useState } from 'react';
import { FileText, FolderOpen, Star, X } from 'lucide-react';
import type { DocumentStatus, PortalView, Project } from '../types/archflow';
import { PortalNav } from './PortalNav';

interface DocumentsViewProps {
  project: Project;
  onUploadFiles: (files: FileList | null) => void;
  onChangeDocStatus: (docId: string, status: DocumentStatus) => void;
  onToggleLatest: (docId: string) => void;
  onDeleteDoc: (docId: string) => void;
  onNavigate: (view: PortalView) => void;
  onSignOut: () => void;
}

export function DocumentsView({
  project,
  onUploadFiles,
  onChangeDocStatus,
  onToggleLatest,
  onDeleteDoc,
  onNavigate,
  onSignOut,
}: DocumentsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleOpenPicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="arch-blueprint-bg min-h-screen flex flex-col">
      <PortalNav
        mode="subview"
        activeView="documents"
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        aria-label="Upload project documents"
        onChange={(e) => {
          onUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12">
        <h1 className="font-display text-3xl font-bold text-white mb-1">
          Document Center
        </h1>
        <p className="text-xs text-slate-400 mb-8">Project: {project.name}</p>

        {/* drag and drop upload area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            onUploadFiles(e.dataTransfer.files);
          }}
          className={`border border-dashed rounded-[3px] px-6 py-12 text-center transition-colors mb-8 ${
            isDragging
              ? 'border-[#e5b53a] bg-[#e5b53a]/15'
              : 'border-[#e5b53a]/50 bg-[#e5b53a]/[0.06]'
          }`}
        >
          <div className="flex justify-center mb-3">
            <FolderOpen className="w-9 h-9 text-[#e5b53a]" aria-hidden="true" />
          </div>
          <p className="text-xs text-slate-300 mb-1">
            <button
              type="button"
              onClick={handleOpenPicker}
              className="text-[#e5b53a] font-semibold hover:underline cursor-pointer"
            >
              Click to upload
            </button>{' '}
            or drag &amp; drop files here
          </p>
          <p className="text-[11px] text-slate-500 mb-5">
            PDF, PNG, JPG, DWG — any file type accepted
          </p>
          <button
            type="button"
            onClick={handleOpenPicker}
            className="bg-[#e5b53a] hover:bg-[#d4a328] text-slate-950 font-bold text-[11px] tracking-[0.14em] uppercase px-6 py-2.5 rounded-[3px] transition-colors cursor-pointer whitespace-nowrap"
          >
            Upload Document
          </button>
        </div>

        {/* list of uploaded files */}
        {project.documents.length === 0 ? (
          <div className="border border-dashed border-slate-800 rounded-[3px] py-14 px-6 text-center bg-[#0c111c]/60">
            <div className="flex justify-center mb-3">
              <FileText className="w-8 h-8 text-slate-600" aria-hidden="true" />
            </div>
            <p className="text-xs text-slate-500">
              No documents yet. Upload one above.
            </p>
          </div>
        ) : (
          <div className="bg-[#0e1522] border border-slate-800/90 border-t-2 border-t-[#e5b53a] rounded-[3px] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-bold tracking-[0.14em] uppercase text-slate-400">
                  <th className="py-3.5 px-5">Document Name</th>
                  <th className="py-3.5 px-4">Size</th>
                  <th className="py-3.5 px-4">Uploaded</th>
                  <th className="py-3.5 px-4">Version</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {project.documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-slate-100">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#e5b53a] shrink-0" aria-hidden="true" />
                        <span>{doc.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono-num whitespace-nowrap">
                      {doc.size}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono-num whitespace-nowrap">
                      {doc.date}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onToggleLatest(doc.id)}
                        aria-label={`Toggle latest version tag for ${doc.name}`}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap ${
                          doc.isLatest
                            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400'
                            : 'border-slate-700 bg-slate-800/40 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Star className="w-2.5 h-2.5" aria-hidden="true" />
                        <span>{doc.isLatest ? 'Latest' : 'Archive'}</span>
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Status for ${doc.name}`}
                        value={doc.status}
                        onChange={(e) =>
                          onChangeDocStatus(doc.id, e.target.value as DocumentStatus)
                        }
                        className={`bg-[#141c2b] border rounded-[2px] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer focus:outline-none focus:border-[#e5b53a] ${
                          doc.status === 'Approved'
                            ? 'border-emerald-500/40 text-emerald-400'
                            : doc.status === 'In Review'
                            ? 'border-sky-500/40 text-sky-400'
                            : 'border-[#e5b53a]/40 text-[#e5b53a]'
                        }`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Review">In Review</option>
                        <option value="Approved">Approved</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteDoc(doc.id)}
                        aria-label={`Delete ${doc.name}`}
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
      </main>
    </div>
  );
}
