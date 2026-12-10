import React from 'react';
import {
  LayoutDashboard,
  UploadCloud,
  Table2,
  BarChart3,
  ShieldAlert,
  Sparkles,
  Cpu,
  Sigma,
  Briefcase,
  FileText,
  Settings,
  X,
} from 'lucide-react';
import type { NavigationSection } from '../types/datamind';

interface SidebarProps {
  activeSection: NavigationSection;
  onSelect: (section: NavigationSection) => void;
  hasDataset: boolean;
  hasAiAnalysis: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: NavigationSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresDataset?: boolean;
  requiresAi?: boolean;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'upload', label: 'New Analysis', icon: UploadCloud },
  { id: 'explorer', label: 'Dataset Explorer', icon: Table2, requiresDataset: true },
  { id: 'profiling', label: 'Data Profiling', icon: BarChart3, requiresDataset: true },
  { id: 'quality', label: 'Data Quality', icon: ShieldAlert, requiresDataset: true },
  { id: 'advisor', label: 'AI Analytics Advisor', icon: Sparkles, requiresDataset: true },
  { id: 'algorithms', label: 'Algorithm Recommendations', icon: Cpu, requiresDataset: true },
  { id: 'statistics', label: 'Statistical Techniques', icon: Sigma, requiresDataset: true },
  { id: 'insights', label: 'Business Insights', icon: Briefcase, requiresDataset: true },
  { id: 'reports', label: 'Reports', icon: FileText, requiresDataset: true },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelect,
  hasDataset,
  hasAiAnalysis,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-[#0b1120] border-r border-slate-800/90 w-[260px] shrink-0">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => {
            onSelect('overview');
            onCloseMobile();
          }}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
        >
          <span className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap">
            DataMind AI
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800/70"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const needsAiHint =
            (item.id === 'algorithms' ||
              item.id === 'statistics' ||
              item.id === 'insights') &&
            hasDataset &&
            !hasAiAnalysis;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive
                  ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-blue-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {needsAiHint && (
                <span className="text-[11px] text-slate-500 shrink-0">Ready</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-3.5 border-t border-slate-800/80 text-xs text-slate-500">
        <p className="text-slate-400 font-medium">Universal Analytics Workbench</p>
        <p className="mt-0.5 leading-relaxed">
          Transform Raw Data into Intelligent Business Decisions.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{navContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
}
