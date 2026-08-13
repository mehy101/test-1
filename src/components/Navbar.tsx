import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun, LogOut, CalendarPlus, Check, Settings, HelpCircle, FolderPlus, Folder, Home } from 'lucide-react';
import { Logo } from './Logo';
import { useTheme } from '@/hooks/useTheme';
import { initGoogle, isGoogleConfigured, isSignedIn, restoreToken, signIn, signOut } from '@/lib/googleCalendar';
import type { Schedule } from '@/types';

interface Props {
  googleConnected: boolean;
  onGoogleChange: (connected: boolean) => void;
  onOpenGoogleSetup: () => void;
  onOpenOnboarding: () => void;
  onGoHome: () => void;
  schedules: Schedule[];
  activeScheduleId: string;
  onSwitchSchedule: (id: string) => void;
  onCreateSchedule: () => void;
}

export function Navbar({
  googleConnected,
  onGoogleChange,
  onOpenGoogleSetup,
  onOpenOnboarding,
  onGoHome,
  schedules,
  activeScheduleId,
  onSwitchSchedule,
  onCreateSchedule,
}: Props) {
  const [theme, toggleTheme] = useTheme();
  const [busy, setBusy] = useState(false);
  const [schedOpen, setSchedOpen] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);

  const handleGoogle = async () => {
    if (googleConnected) {
      setDisconnectOpen(true);
      return;
    }
    if (!isGoogleConfigured()) {
      onOpenGoogleSetup();
      return;
    }
    setBusy(true);
    try {
      await initGoogle();
      await signIn();
      onGoogleChange(isSignedIn());
    } catch {
      onGoogleChange(false);
    } finally {
      setBusy(false);
    }
  };

  const confirmDisconnect = () => {
    signOut();
    onGoogleChange(false);
    setDisconnectOpen(false);
  };

  useEffect(() => {
    if (!isGoogleConfigured()) return;
    initGoogle().then(() => {
      if (restoreToken()) {
        onGoogleChange(true);
      }
    }).catch(() => {});
  }, []);

  const activeSchedule = schedules.find((s) => s.id === activeScheduleId);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <button onClick={onGoHome} className="flex items-center gap-2.5 transition hover:opacity-80" title="Back to home">
          <Logo className="h-8 w-8" />
          <span className="font-display text-lg font-bold tracking-tight">Syllabus2Cal</span>
        </button>

        <div className="flex items-center gap-2">
          {/* Home button */}
          <button onClick={onGoHome} className="btn-ghost" aria-label="Home" title="Home">
            <Home className="h-4.5 w-4.5" />
            <span className="hidden lg:inline">Home</span>
          </button>

          {/* Schedule switcher */}
          <div className="relative">
            <button
              onClick={() => setSchedOpen(!schedOpen)}
              className="btn-ghost"
              title="Switch schedule"
            >
              <Folder className="h-4.5 w-4.5" />
              <span className="hidden max-w-[100px] truncate sm:inline">
                {activeSchedule?.name ?? 'Default'}
              </span>
            </button>
            <AnimatePresence>
              {schedOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setSchedOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
                  >
                    {schedules.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => { onSwitchSchedule(s.id); setSchedOpen(false); }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                          s.id === activeScheduleId
                            ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {s.name}
                        {s.id === activeScheduleId && <Check className="h-3.5 w-3.5" />}
                      </button>
                    ))}
                    <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                    <button
                      onClick={() => { onCreateSchedule(); setSchedOpen(false); }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-900/20"
                    >
                      <FolderPlus className="h-4 w-4" />
                      New Schedule
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Help / Guide */}
          <button onClick={onOpenOnboarding} className="btn-ghost" aria-label="Help / App Guide" title="App Guide">
            <HelpCircle className="h-4.5 w-4.5" />
            <span className="hidden lg:inline">Guide</span>
          </button>

          {/* Theme toggle */}
          <button onClick={toggleTheme} className="btn-ghost" aria-label="Toggle theme">
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'dark' ? (
                <motion.span key="sun" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                  <Sun className="h-4.5 w-4.5" />
                </motion.span>
              ) : (
                <motion.span key="moon" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                  <Moon className="h-4.5 w-4.5" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          {/* Google settings */}
          <button onClick={onOpenGoogleSetup} className="btn-ghost" aria-label="Google Calendar settings">
            <Settings className="h-4.5 w-4.5" />
          </button>

          {/* Google connect / disconnect */}
          <button onClick={handleGoogle} disabled={busy} className="btn-outline">
            {googleConnected ? (
              <>
                <Check className="h-4 w-4 text-emerald-500" />
                <span className="hidden sm:inline">Connected</span>
                <LogOut className="h-3.5 w-3.5 sm:hidden" />
              </>
            ) : (
              <>
                <CalendarPlus className="h-4 w-4" />
                <span className="hidden sm:inline">Connect Google</span>
                <span className="sm:hidden">Connect</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Disconnect confirmation modal */}
      <AnimatePresence>
        {disconnectOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setDisconnectOpen(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="card relative z-10 w-full max-w-sm p-6"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">
                  <LogOut className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-base font-bold">Disconnect Google Calendar?</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Are you sure you want to disconnect your Google Calendar? You'll need to sign in again to sync events.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button onClick={() => setDisconnectOpen(false)} className="btn-ghost">
                  Cancel
                </button>
                <button onClick={confirmDisconnect} className="btn-primary bg-rose-600 hover:bg-rose-700">
                  <LogOut className="h-4 w-4" /> Confirm Disconnect
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
