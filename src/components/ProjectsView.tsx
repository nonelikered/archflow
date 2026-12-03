import React from 'react';
import { MapPin, Trash2 } from 'lucide-react';
import type { PortalView, Project } from '../types/archflow';
import { PortalNav } from './PortalNav';

interface ProjectsViewProps {
  displayName: string;
  username: string;
  projects: Project[];
  onSelectProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onOpenNewProject: () => void;
  onNavigate: (view: PortalView) => void;
  onSignOut: () => void;
}

export function ProjectsView({
  displayName,
  username,
  projects,
  onSelectProject,
  onDeleteProject,
  onOpenNewProject,
  onNavigate,
  onSignOut,
}: ProjectsViewProps) {
  return (
    <div className="arch-blueprint-bg min-h-screen flex flex-col">
      <PortalNav
        mode="projects"
        activeView="projects"
        username={username}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-14">
        <div className="text-[11px] font-bold tracking-[0.18em] text-[#e5b53a] uppercase mb-2">
          Project Selection
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white text-balance">
          Welcome back, <span className="text-[#e5b53a]">{displayName}</span>
        </h1>
        <p className="text-sm text-slate-400 mt-2">
          Select a project to manage, or create a new one.
        </p>

        <div className="border-b border-[#e5b53a]/25 my-8" />

        {/* grid of project cards you can click */}
        {projects.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-slate-400">
              No projects yet. Create one to get started.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {projects.map((project) => (
              <div
                key={project.id}
                className="relative group bg-[#0f1623] border border-slate-800/90 border-l-2 border-l-[#e5b53a] rounded-[3px] transition-all hover:border-slate-700 hover:-translate-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  className="w-full p-6 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e5b53a] rounded-[3px]"
                >
                  <h2 className="text-base font-bold text-[#e5b53a] pr-8 mb-1.5 truncate">
                    {project.name}
                  </h2>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-4">
                    <MapPin className="w-3.5 h-3.5 text-rose-400/80 shrink-0" aria-hidden="true" />
                    <span className="truncate">{project.location}</span>
                  </div>

                  <div className="inline-block bg-[#192232] border border-[#e5b53a]/40 text-[#e5b53a] text-[10px] font-bold uppercase tracking-[0.12em] px-2.5 py-1 rounded-[2px] mb-6">
                    {project.phase}
                  </div>

                  <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-[#e5b53a] transition-all duration-300"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                  <div className="text-xs text-slate-400 font-mono-num">
                    {project.progress}% complete
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteProject(project.id)}
                  aria-label={`Delete project ${project.name}`}
                  title={`Delete ${project.name}`}
                  className="absolute top-4 right-4 p-1.5 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer rounded-sm"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenNewProject}
            className="bg-[#e5b53a] hover:bg-[#d4a328] text-slate-950 font-bold text-xs tracking-[0.14em] uppercase px-7 py-3.5 rounded-[3px] transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            + Create New Project
          </button>
        </div>
      </main>
    </div>
  );
}
