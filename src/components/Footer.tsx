import { Trash2 } from 'lucide-react';
import type { PageId } from '../types';

interface FooterProps {
  onNavigate: (page: PageId) => void;
  onClearAllData: () => void;
  hasSessionData: boolean;
}

export function Footer({ onNavigate, onClearAllData, hasSessionData }: FooterProps) {
  const go = (page: PageId) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#0B1F3A] text-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5 text-lg font-display font-bold text-white">
              <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path
                  d="M16 3L5 7.5V15.5C5 22.1 9.7 27.9 16 29.5C22.3 27.9 27 22.1 27 15.5V7.5L16 3Z"
                  fill="#0D9488"
                />
                <path
                  d="M8.5 16.5H12.2L14.2 12L17.4 20.5L19.6 15.2L21 16.5H23.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>HealthGuard AI</span>
            </div>
            <p className="text-sm text-slate-300 max-w-sm leading-relaxed">
              Understand Your Health. Detect Risks Early. Educational health risk screening trained on the publicly available Pima Indians Diabetes Dataset with session-only privacy.
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Navigation</h3>
            <ul className="grid grid-cols-2 gap-2 text-sm text-slate-300">
              <li>
                <button type="button" onClick={() => go('home')} className="hover:text-white transition-colors cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('assessment')} className="hover:text-white transition-colors cursor-pointer">
                  Health Assessment
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('dashboard')} className="hover:text-white transition-colors cursor-pointer">
                  Dashboard &amp; ML
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('assistant')} className="hover:text-white transition-colors cursor-pointer">
                  AI Assistant
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('safety')} className="hover:text-white transition-colors cursor-pointer">
                  Privacy &amp; Safety
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Session Privacy</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Entered health values are kept only in your browser session memory and are never stored permanently on any database.
            </p>
            {hasSessionData && (
              <button
                type="button"
                onClick={onClearAllData}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Session Data
              </button>
            )}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-400">
          <p>
            Dataset: Pima Indians Diabetes Dataset (UCI / NIDDK, 768 public de-identified records) · Educational project
          </p>
          <p>Not a medical device or diagnostic tool.</p>
        </div>
      </div>
    </footer>
  );
}
