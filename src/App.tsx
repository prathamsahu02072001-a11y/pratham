import React, { useEffect, useState } from 'react';
import { Menu, Sparkles, UploadCloud } from 'lucide-react';
import type {
  AnalysisHistoryEntry,
  DatasetProfile,
  GeminiAnalysisResult,
  NavigationSection,
} from './types/datamind';
import { Sidebar } from './components/Sidebar';
import { OverviewPage } from './components/OverviewPage';
import { UploadPage } from './components/UploadPage';
import { ExplorerPage } from './components/ExplorerPage';
import { ProfilingPage } from './components/ProfilingPage';
import { QualityPage } from './components/QualityPage';
import { AdvisorPage } from './components/AdvisorPage';
import { AlgorithmsPage } from './components/AlgorithmsPage';
import { StatisticsPage } from './components/StatisticsPage';
import { InsightsPage } from './components/InsightsPage';
import { ReportsPage } from './components/ReportsPage';
import { SettingsPage } from './components/SettingsPage';

const HISTORY_STORAGE_KEY = 'datamind_ai_history_v1';
const AUTOSAVE_STORAGE_KEY = 'datamind_ai_autosave_v1';

const SECTION_TITLES: Record<NavigationSection, string> = {
  overview: 'Overview',
  upload: 'New Analysis',
  explorer: 'Dataset Explorer',
  profiling: 'Data Profiling',
  quality: 'Data Quality',
  advisor: 'AI Analytics Advisor',
  algorithms: 'Algorithm Recommendations',
  statistics: 'Statistical Techniques',
  insights: 'Business Insights',
  reports: 'Reports',
  settings: 'Settings',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavigationSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [autoSaveHistory, setAutoSaveHistory] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [history, setHistory] = useState<AnalysisHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item): item is AnalysisHistoryEntry =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              typeof item.datasetName === 'string' &&
              item.profile &&
              item.profile.overview &&
              Array.isArray(item.profile.columns) &&
              Array.isArray(item.profile.qualityIssues),
          ),
      );
    } catch {
      return [];
    }
  });

  const [activeProfile, setActiveProfile] = useState<DatasetProfile | null>(null);
  const [activeAiResult, setActiveAiResult] = useState<GeminiAnalysisResult | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [focusedObjectiveId, setFocusedObjectiveId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(AUTOSAVE_STORAGE_KEY, String(autoSaveHistory));
      if (autoSaveHistory) {
        const compactHistory = history.slice(0, 8).map((entry) => ({
          ...entry,
          profile: {
            ...entry.profile,
            previewRows: (entry.profile.previewRows ?? []).slice(0, 25),
            sampledRows: (entry.profile.sampledRows ?? []).slice(0, 80),
          },
        }));
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(compactHistory));
      }
    } catch {
      // Fallback: save only the latest 2 compact entries if browser quota is tight
      try {
        if (autoSaveHistory && history.length > 0) {
          const minimal = history.slice(0, 2).map((entry) => ({
            ...entry,
            profile: {
              ...entry.profile,
              previewRows: (entry.profile.previewRows ?? []).slice(0, 10),
              sampledRows: (entry.profile.sampledRows ?? []).slice(0, 30),
            },
          }));
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(minimal));
        }
      } catch {
        // Ignore if localStorage is completely unavailable
      }
    }
  }, [history, autoSaveHistory]);

  const upsertHistoryEntry = (profile: DatasetProfile, aiResult: GeminiAnalysisResult | null) => {
    const entry: AnalysisHistoryEntry = {
      id: profile.id,
      datasetName: profile.overview.datasetName,
      fileType: profile.overview.fileType,
      totalRows: profile.overview.totalRows,
      totalColumns: profile.overview.totalColumns,
      completenessRate: profile.overview.completenessRate,
      qualityIssuesCount: profile.qualityIssues.length,
      objectivesCount: aiResult?.analytical_objectives.length ?? 0,
      bestAlgorithmSummary:
        aiResult?.best_algorithm_per_objective[0]?.best_algorithm_name ?? 'Pending AI analysis',
      analyzedAt: new Date().toISOString(),
      profile,
      aiResult,
    };

    setHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== entry.id);
      return [entry, ...filtered].slice(0, 8);
    });
  };

  const handleProfileLoaded = (profile: DatasetProfile) => {
    setActiveProfile(profile);
    setActiveAiResult(null);
    setAiError(null);
    setFocusedObjectiveId(null);
    upsertHistoryEntry(profile, null);
  };

  const handleClearDataset = () => {
    setActiveProfile(null);
    setActiveAiResult(null);
    setAiError(null);
    setFocusedObjectiveId(null);
  };

  const handleLoadHistoryEntry = (entry: AnalysisHistoryEntry) => {
    setActiveProfile(entry.profile);
    setActiveAiResult(entry.aiResult);
    setAiError(null);
    setFocusedObjectiveId(null);
    setActiveSection('profiling');
  };

  const handleRunAiAnalysis = async (options?: {
    customQuestion?: string;
    selectedObjectiveFocus?: string;
  }) => {
    if (!activeProfile) return;
    setAnalyzingAi(true);
    setAiError(null);

    try {
      const compactProfile: DatasetProfile = {
        ...activeProfile,
        previewRows: [],
        sampledRows: activeProfile.sampledRows.slice(0, 5),
      };

      const res = await fetch('/api/advisor/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: compactProfile,
          customQuestion: options?.customQuestion,
          selectedObjectiveFocus: options?.selectedObjectiveFocus,
        }),
      });

      const rawText = await res.text();
      let data: { analysis?: GeminiAnalysisResult; error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          res.ok
            ? 'Received an unexpected non-JSON response from the server.'
            : `Server returned status ${res.status}. Please retry the AI analysis.`,
        );
      }

      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'Gemini AI analysis request failed.');
      }
      setActiveAiResult(data.analysis);
      upsertHistoryEntry(activeProfile, data.analysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to complete AI analysis.');
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleDeleteHistoryEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeProfile?.id === id) {
      handleClearDataset();
    }
  };

  return (
    <div className="min-h-screen flex bg-[#080d1a] text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        hasDataset={Boolean(activeProfile)}
        hasAiAnalysis={Boolean(activeAiResult)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Workspace Top Bar */}
        <header className="h-16 px-4 sm:px-8 border-b border-slate-800/80 bg-[#080d1a]/95 backdrop-blur-xs sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 whitespace-nowrap">DataMind AI</span>
              <span className="text-slate-600">/</span>
              <span className="font-medium text-slate-100 whitespace-nowrap">
                {SECTION_TITLES[activeSection]}
              </span>
              {activeProfile && (
                <>
                  <span className="hidden sm:inline text-slate-600">·</span>
                  <span
                    className="hidden sm:inline text-xs font-mono text-slate-400 truncate max-w-[240px]"
                    title={activeProfile.overview.datasetName}
                  >
                    {activeProfile.overview.datasetName}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeProfile && !activeAiResult && activeSection !== 'advisor' ? (
              <button
                type="button"
                onClick={() => setActiveSection('advisor')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Run AI Advisor</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection('upload')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>New Analysis</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1400px] w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewPage
              history={history}
              activeProfile={activeProfile}
              activeAiResult={activeAiResult}
              onNavigate={setActiveSection}
              onLoadHistoryEntry={handleLoadHistoryEntry}
              onStartFreshUpload={() => {
                handleClearDataset();
                setActiveSection('upload');
              }}
              onResetActiveSession={handleClearDataset}
              onResetWorkspace={() => {
                handleClearDataset();
                handleClearHistory();
              }}
              onDeleteHistoryEntry={handleDeleteHistoryEntry}
              onDeleteAllHistory={() => {
                handleClearDataset();
                handleClearHistory();
              }}
            />
          )}
          {activeSection === 'upload' && (
            <UploadPage
              activeProfile={activeProfile}
              onProfileLoaded={handleProfileLoaded}
              onClearDataset={handleClearDataset}
              onNavigate={setActiveSection}
            />
          )}
          {activeSection === 'explorer' && (
            <ExplorerPage profile={activeProfile} onNavigate={setActiveSection} />
          )}
          {activeSection === 'profiling' && (
            <ProfilingPage profile={activeProfile} onNavigate={setActiveSection} />
          )}
          {activeSection === 'quality' && (
            <QualityPage profile={activeProfile} onNavigate={setActiveSection} />
          )}
          {activeSection === 'advisor' && (
            <AdvisorPage
              profile={activeProfile}
              aiResult={activeAiResult}
              analyzing={analyzingAi}
              aiError={aiError}
              onRunAnalysis={handleRunAiAnalysis}
              onResetOptions={() => {
                setActiveAiResult(null);
                setAiError(null);
                setFocusedObjectiveId(null);
              }}
              onNavigate={setActiveSection}
              onFocusObjectiveForAlgorithms={(objectiveId) => {
                setFocusedObjectiveId(objectiveId);
                setActiveSection('algorithms');
              }}
            />
          )}
          {activeSection === 'algorithms' && (
            <AlgorithmsPage
              profile={activeProfile}
              aiResult={activeAiResult}
              focusedObjectiveId={focusedObjectiveId}
              onNavigate={setActiveSection}
            />
          )}
          {activeSection === 'statistics' && (
            <StatisticsPage
              profile={activeProfile}
              aiResult={activeAiResult}
              onNavigate={setActiveSection}
            />
          )}
          {activeSection === 'insights' && (
            <InsightsPage
              profile={activeProfile}
              aiResult={activeAiResult}
              onNavigate={setActiveSection}
            />
          )}
          {activeSection === 'reports' && (
            <ReportsPage
              profile={activeProfile}
              aiResult={activeAiResult}
              onNavigate={setActiveSection}
            />
          )}
          {activeSection === 'settings' && (
            <SettingsPage
              historyCount={history.length}
              autoSaveHistory={autoSaveHistory}
              onToggleAutoSave={setAutoSaveHistory}
              onClearHistory={handleClearHistory}
            />
          )}
        </main>
      </div>
    </div>
  );
}
