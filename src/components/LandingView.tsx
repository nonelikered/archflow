import React, { useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface LandingViewProps {
  isAuthenticated: boolean;
  onOpenLogin: () => void;
  onGoToProjects: () => void;
}

const TEAM_MEMBERS = [
  'Carlos Benedict B. Grumo',
  'Earl Joshua L. Despojo',
  'Herbert Christian L. Mariveles',
  'Jytred V. Torred',
];

const MISSION_POINTS = [
  'Centralize project communication into one secure dashboard.',
  'Eliminate manual file sharing errors and version confusion.',
  'Automate revision logging and permit status tracking.',
  'Provide transparency throughout the construction lifecycle.',
];

export function LandingView({
  isAuthenticated,
  onOpenLogin,
  onGoToProjects,
}: LandingViewProps) {
  const [heroLoaded, setHeroLoaded] = useState(true);

  const handlePrimaryCta = () => {
    if (isAuthenticated) {
      onGoToProjects();
    } else {
      onOpenLogin();
    }
  };

  return (
    <div className="min-h-screen bg-[#05070a] text-slate-100 flex flex-col">
      {/* top hero banner */}
      <section className="relative min-h-[88vh] flex flex-col justify-between px-6 lg:px-16 py-8 overflow-hidden bg-gradient-to-b from-[#0b1322] via-[#070b14] to-[#05070a]">
        {heroLoaded && (
          <img
            src="./src/assets/images/hero_architecture_towers_1795491334437.jpg"
            alt="Modern glass and steel architectural towers looking upward at dusk"
            referrerPolicy="no-referrer"
            onError={() => setHeroLoaded(false)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#05070a]/80 via-[#05070a]/35 to-[#05070a]"
        />

        <header className="relative z-10 flex justify-center pt-1">
          <BrandLogo size="lg" />
        </header>

        <div className="relative z-10 max-w-6xl w-full mx-auto my-auto py-12">
          <div className="bg-[#0a101d]/90 backdrop-blur-sm border-l-2 border-[#e5b53a] px-8 sm:px-10 py-10 max-w-[540px] shadow-2xl">
            <h1 className="font-display text-4xl sm:text-5xl font-bold leading-[1.12] text-white tracking-tight text-balance mb-4">
              Bridging Design &amp; Delivery
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
              A specialized Project Management and Client Portal designed specifically for ARCH Architects to streamline the architectural workflow.
            </p>
          </div>
        </div>

        <div className="relative z-10 h-12" aria-hidden="true" />
      </section>

      {/* about us, our team, and mission */}
      <main className="bg-[#05070a] px-6 lg:px-16 py-20 border-t border-white/5">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#e5b53a] mb-5">
                About ARCH—FLOW
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed mb-4">
                ArchFlow is a centralized bridge between the architectural team and their clients. We have moved away from scattered messaging apps and physical file transfers to create a streamlined, digital workflow that prioritizes transparency and efficiency.
              </p>
              <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed mb-8">
                Our platform serves as a secure portal for document management, milestone tracking, and real-time project updates for modern architectural needs.
              </p>

              <h3 className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#e5b53a] mb-4">
                Project Team
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm text-slate-200">
                {TEAM_MEMBERS.map((member) => (
                  <li key={member} className="flex items-center gap-2.5">
                    <span className="w-0.5 h-4 bg-[#e5b53a] shrink-0" aria-hidden="true" />
                    <span>{member}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#e5b53a] mb-5">
                The Mission
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed mb-6">
                Traditional architectural management often suffers from bottlenecked approvals and fragmented communication. Manual systems relying on phone calls or physical storage lead to version control risks and project delays.
              </p>

              <p className="text-sm font-semibold text-white mb-4">
                We built ARCH—FLOW to:
              </p>
              <ul className="space-y-3 text-sm text-slate-300">
                {MISSION_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span
                      className="mt-2 w-1.5 h-1.5 rounded-full bg-[#e5b53a] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-[#05070a] border-t border-white/10 px-6 lg:px-16 pt-12 pb-24">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 text-sm">
            <div>
              <h4 className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#e5b53a] mb-2.5">
                The Challenge
              </h4>
              <p className="text-slate-400 leading-relaxed">
                Overcoming manual bottlenecks and fragmented communication in the architectural industry.
              </p>
            </div>
            <div>
              <h4 className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#e5b53a] mb-2.5">
                The Solution
              </h4>
              <p className="text-slate-400 leading-relaxed">
                A secure, automated portal for real-time document management and project transparency.
              </p>
            </div>
            <div>
              <h4 className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#e5b53a] mb-2.5">
                Contact Us
              </h4>
              <p className="text-slate-400 leading-relaxed">
                Have questions? Reach out to us at:
                <br />
                <strong className="text-white font-semibold">Arch-Flow@gmail.com</strong> or{' '}
                <strong className="text-white font-semibold">0957-750-7405</strong>
              </p>
            </div>
          </div>
          <p className="text-center text-xs text-slate-600 mt-10">
            &copy; 2026 ARCH—FLOW | Proposed for ARCH Architects
          </p>
        </div>
      </footer>

      {/* floating login button at the bottom */}
      <div className="fixed bottom-7 left-1/2 -translate-x-1/2 z-30">
        <button
          type="button"
          onClick={handlePrimaryCta}
          className="bg-[#e5b53a] hover:bg-[#d4a328] text-slate-950 font-bold text-xs tracking-[0.14em] uppercase px-8 py-3.5 rounded-[3px] transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shadow-[0_12px_30px_rgba(0,0,0,0.85)] ring-1 ring-black/40"
        >
          {isAuthenticated ? 'Open Project Portal' : 'Login Portal'}
        </button>
      </div>
    </div>
  );
}
