import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarPlus, Download, KanbanSquare, Table2, Check, Trash2, Layers } from 'lucide-react';
import { ToastProvider, useToast } from '@/components/ToastProvider';
import { Navbar } from '@/components/Navbar';
import { Landing } from '@/components/Landing';
import { BuildStep } from '@/components/BuildStep';
import { ExportStep } from '@/components/ExportStep';
import { TaskBoard } from '@/components/TaskBoard';
import { Flashcards } from '@/components/Flashcards';
import { GoogleSetupModal } from '@/components/GoogleSetupModal';
import { OnboardingModal } from '@/components/OnboardingModal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { setGoogleClientId, restoreToken, hasEnvClientId, isGoogleConfigured, signIn, initGoogle } from '@/lib/googleCalendar';
import type { CourseMeta, DailyTask, Flashcard, Persona, Schedule, SyllabusEvent } from '@/types';

type View = 'landing' | 'convert' | 'planner' | 'flashcards';
type Step = 0 | 1;

const STEPS = [
  { icon: CalendarPlus, label: 'Build Events' },
  { icon: Download, label: 'Export' },
];

function makeDefaultMeta(): CourseMeta {
  return {
    courseCode: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    termYear: String(new Date().getFullYear()),
    persona: 'university',
    reminderMode: 'off',
  };
}

function makeSchedule(name: string, persona: Persona = 'university'): Schedule {
  return {
    id: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    persona,
    meta: { ...makeDefaultMeta(), persona },
    events: [],
    tasks: [],
    createdAt: Date.now(),
  };
}

function loadSchedules(): Schedule[] {
  try {
    const raw = localStorage.getItem('s2c-schedules');
    if (raw) {
      const parsed = JSON.parse(raw) as Schedule[];
      if (parsed.length > 0) return parsed;
    }
  } catch {}
  const def = makeSchedule('Default');
  return [def];
}

function loadFlashcards(): Flashcard[] {
  try {
    const raw = localStorage.getItem('s2c-flashcards');
    if (raw) return JSON.parse(raw) as Flashcard[];
  } catch {}
  return [];
}

function AppInner() {
  const { notify } = useToast();
  const [view, setView] = useState<View>('landing');
  const [step, setStep] = useState<Step>(0);
  const [flashcards, setFlashcards] = useState<Flashcard[]>(loadFlashcards);

  const [googleConnected, setGoogleConnected] = useState(() => restoreToken());
  const [googleSetupOpen, setGoogleSetupOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const [schedules, setSchedules] = useState<Schedule[]>(loadSchedules);
  const [activeId, setActiveId] = useState<string>(() => {
    const stored = localStorage.getItem('s2c-active-schedule');
    const scheds = loadSchedules();
    return stored && scheds.some((s) => s.id === stored) ? stored : scheds[0].id;
  });

  const active = schedules.find((s) => s.id === activeId) ?? schedules[0];

  const meta = active.meta;
  const events = active.events;
  const tasks = active.tasks;

  // Persist schedules
  useEffect(() => {
    localStorage.setItem('s2c-schedules', JSON.stringify(schedules));
  }, [schedules]);
  useEffect(() => {
    localStorage.setItem('s2c-active-schedule', activeId);
  }, [activeId]);

  // First-visit onboarding
  useEffect(() => {
    if (!localStorage.getItem('s2c-onboarded')) {
      setOnboardingOpen(true);
    }
  }, []);

  const updateActive = (patch: Partial<Schedule>) => {
    setSchedules((prev) => prev.map((s) => (s.id === activeId ? { ...s, ...patch } : s)));
  };

  const onMetaChange = (m: CourseMeta) => updateActive({ meta: m, persona: m.persona });
  const onEvents = (e: SyllabusEvent[]) => updateActive({ events: e });
  const onTasks = (t: DailyTask[]) => updateActive({ tasks: t });

  // Persist flashcards
  useEffect(() => {
    localStorage.setItem('s2c-flashcards', JSON.stringify(flashcards));
  }, [flashcards]);

  const handleSaveGoogle = (clientId: string) => {
    setGoogleClientId(clientId);
    notify('Google Client ID saved! Click "Connect Google" to sign in.', 'success');
  };

  // If a Client ID is baked into the environment, skip the setup modal entirely
  // and go straight to the OAuth sign-in popup.
  const handleGoogleConnect = async () => {
    if (hasEnvClientId() || isGoogleConfigured()) {
      try {
        await initGoogle();
        await signIn();
        setGoogleConnected(true);
        notify('Connected to Google Calendar.', 'success');
      } catch (e) {
        setGoogleConnected(false);
        notify((e as Error).message || 'Google sign-in failed.', 'error');
      }
    } else {
      setGoogleSetupOpen(true);
    }
  };

  const handleCompleteOnboarding = () => {
    localStorage.setItem('s2c-onboarded', '1');
    setOnboardingOpen(false);
  };

  const handlePickPersona = (p: Persona) => {
    onMetaChange({ ...meta, persona: p });
  };

  const handleCreateSchedule = () => {
    const name = prompt('Name this schedule:', 'New Schedule');
    if (!name) return;
    const sched = makeSchedule(name.trim(), meta.persona);
    setSchedules([...schedules, sched]);
    setActiveId(sched.id);
    notify(`Created "${name}" schedule.`, 'success');
  };

  const handleSwitchSchedule = (id: string) => {
    setActiveId(id);
    setStep(0);
    setView('convert');
  };

  const handleClearWorkspace = () => {
    updateActive({ events: [], tasks: [] });
    setClearConfirmOpen(false);
    notify('Workspace cleared.', 'success');
  };

  const handleGoHome = () => setView('landing');

  // Landing page: full-screen, no nav bar
  if (view === 'landing') {
    return (
      <div className="min-h-screen">
        <Navbar
          googleConnected={googleConnected}
          onGoogleChange={setGoogleConnected}
          onOpenGoogleSetup={handleGoogleConnect}
          onOpenOnboarding={() => setOnboardingOpen(true)}
          onGoHome={handleGoHome}
          schedules={schedules}
          activeScheduleId={activeId}
          onSwitchSchedule={handleSwitchSchedule}
          onCreateSchedule={handleCreateSchedule}
        />
        <Landing
          onGetStarted={() => setView('convert')}
          onExploreServices={() => {
            setView('convert');
            setTimeout(() => {
              document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
          }}
        />
        <OnboardingModal
          open={onboardingOpen}
          onClose={() => setOnboardingOpen(false)}
          onComplete={handleCompleteOnboarding}
          onPickPersona={handlePickPersona}
        />
        <GoogleSetupModal
          open={googleSetupOpen && !hasEnvClientId()}
          onClose={() => setGoogleSetupOpen(false)}
          clientId={''}
          onSave={handleSaveGoogle}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar
        googleConnected={googleConnected}
        onGoogleChange={setGoogleConnected}
        onOpenGoogleSetup={handleGoogleConnect}
        onOpenOnboarding={() => setOnboardingOpen(true)}
        onGoHome={handleGoHome}
        schedules={schedules}
        activeScheduleId={activeId}
        onSwitchSchedule={handleSwitchSchedule}
        onCreateSchedule={handleCreateSchedule}
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {/* View toggle + clear workspace */}
        <div className="flex items-center justify-between">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              onClick={() => setView('convert')}
              className={`btn ${view === 'convert' ? 'bg-gradient-to-r from-brand-600 to-violet-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
            >
              <KanbanSquare className="h-4 w-4" /> Syllabus Converter
            </button>
            <button
              onClick={() => setView('planner')}
              className={`btn ${view === 'planner' ? 'bg-gradient-to-r from-brand-600 to-violet-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
            >
              <Table2 className="h-4 w-4" /> Task Board
            </button>
            <button
              onClick={() => setView('flashcards')}
              className={`btn ${view === 'flashcards' ? 'bg-gradient-to-r from-brand-600 to-violet-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
            >
              <Layers className="h-4 w-4" /> Flashcards
            </button>
          </div>

          {(events.length > 0 || tasks.length > 0) && view !== 'flashcards' && (
            <button
              onClick={() => setClearConfirmOpen(true)}
              className="btn-ghost text-xs text-rose-500 hover:text-rose-600"
              title="Delete entire schedule content"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear Workspace</span>
            </button>
          )}
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <AnimatePresence mode="wait">
          {view === 'convert' ? (
            <motion.div key="convert" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              <div className="mb-6 flex items-center gap-2 sm:gap-4">
                {STEPS.map((s, i) => {
                  const exportBlocked = i === 1 && events.length === 0;
                  return (
                  <div key={s.label} className="flex flex-1 items-center">
                    <button
                      onClick={() => { if (!exportBlocked) setStep(i as Step); }}
                      disabled={exportBlocked}
                      className={`flex items-center gap-2.5 ${exportBlocked ? 'cursor-not-allowed opacity-50' : ''}`}
                    >
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition ${
                        step === i
                          ? 'bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-lg shadow-brand-500/30'
                          : i < step
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {i < step ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                      </div>
                      <span className={`hidden text-sm font-semibold sm:inline ${step === i ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                        {s.label}
                      </span>
                    </button>
                    {i < STEPS.length - 1 && (
                      <div className={`mx-2 h-0.5 flex-1 rounded-full sm:mx-4 ${i < step ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'}`} />
                    )}
                  </div>
                  );
                })}
              </div>

              <div className="mt-6">
                {step === 0 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <BuildStep
                      meta={meta}
                      onMetaChange={onMetaChange}
                      events={events}
                      onEvents={onEvents}
                      onTasks={onTasks}
                      tasks={tasks}
                    />
                    <div className="mt-6 flex justify-end">
                      <button onClick={() => setStep(1)} disabled={events.length === 0} className="btn-primary">
                        Continue to Export
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <ExportStep
                      events={events}
                      googleConnected={googleConnected}
                      onRequireGoogle={handleGoogleConnect}
                      onOpenSetup={handleGoogleConnect}
                      reminderMode={meta.reminderMode ?? 'off'}
                    />
                    <div className="mt-6 flex justify-between">
                      <button onClick={() => setStep(0)} className="btn-ghost">Back</button>
                      <button onClick={() => setView('planner')} className="btn-outline">
                        <KanbanSquare className="h-4 w-4" /> Open Task Board
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          ) : view === 'planner' ? (
            <motion.div key="planner" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              <TaskBoard tasks={tasks} onTasks={onTasks} events={events} />
            </motion.div>
          ) : (
            <motion.div key="flashcards" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              <Flashcards cards={flashcards} onCards={setFlashcards} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mx-auto max-w-7xl px-6 py-10 text-center text-xs text-slate-400">
        Syllabus2Cal · Your syllabus, effortlessly on your calendar.
      </footer>

      <GoogleSetupModal
        open={googleSetupOpen && !hasEnvClientId()}
        onClose={() => setGoogleSetupOpen(false)}
        clientId={''}
        onSave={handleSaveGoogle}
      />

      <OnboardingModal
        open={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        onComplete={handleCompleteOnboarding}
        onPickPersona={handlePickPersona}
      />

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear Workspace?"
        message="This will delete all events and tasks in the current schedule. This cannot be undone."
        confirmLabel="Clear Everything"
        onConfirm={handleClearWorkspace}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}

export default App;
