import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ArrowRight, ArrowLeft, Check, Briefcase, GraduationCap, School, Upload, ScanLine, CalendarPlus, KanbanSquare } from 'lucide-react';
import type { Persona } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
  onPickPersona?: (p: Persona) => void;
}

const STEPS = [
  {
    icon: Briefcase,
    title: 'Choose Your Persona',
    body: 'Start by selecting how you\'ll use the app — Work, University, or School. This tailors the fields and labels to your context.',
    personaChoice: true,
  },
  {
    icon: Upload,
    title: 'Upload Your Syllabus',
    body: 'Drag and drop a PDF, Word doc, Excel file, image, or just paste the text. The app reads the content automatically.',
  },
  {
    icon: ScanLine,
    title: 'Review Extracted Events',
    body: 'The scanner finds dates, exams, assignments, and lectures in your file. Review the events table, edit any details, and select what you want to sync.',
  },
  {
    icon: CalendarPlus,
    title: 'Connect Google Calendar',
    body: 'Click "Connect Google Calendar" in the top bar, enter your Google Client ID (one-time setup), and sign in with Google. Your events sync straight to your calendar.',
  },
  {
    icon: KanbanSquare,
    title: 'Manage Daily Tasks',
    body: 'Switch to the Task Board to add custom tasks with time blocks, mark them as in-progress or completed, and track your weekly progress.',
  },
];

const PERSONAS: { value: Persona; label: string; icon: typeof Briefcase; desc: string }[] = [
  { value: 'work', label: 'Work', icon: Briefcase, desc: 'Meetings, deadlines, and project milestones' },
  { value: 'university', label: 'University', icon: GraduationCap, desc: 'Courses, exams, assignments, and lectures' },
  { value: 'school', label: 'School', icon: School, desc: 'Classes, homework, and test dates' },
];

export function OnboardingModal({ open, onClose, onComplete, onPickPersona }: Props) {
  const [step, setStep] = useState(0);
  const [persona, setPersona] = useState<Persona | null>(null);

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      if (persona && onPickPersona) onPickPersona(persona);
      onComplete();
      setStep(0);
      setPersona(null);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleSkip = () => {
    if (persona && onPickPersona) onPickPersona(persona);
    onClose();
    setStep(0);
    setPersona(null);
  };

  const current = STEPS[step];
  const Icon = current.icon;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={handleSkip} />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="card relative z-10 w-full max-w-lg p-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-500 text-white">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h2 className="font-display text-lg font-bold">{current.title}</h2>
              </div>
              <button onClick={handleSkip} className="btn-ghost p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Progress dots */}
            <div className="mt-4 flex items-center gap-1.5">
              {STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${i === step ? 'w-8 bg-brand-500' : i < step ? 'w-4 bg-emerald-500' : 'w-4 bg-slate-200 dark:bg-slate-700'}`}
                />
              ))}
            </div>

            {/* Body */}
            <div className="mt-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <p className="text-sm text-slate-600 dark:text-slate-400">{current.body}</p>

                  {/* Persona selection on step 0 */}
                  {current.personaChoice && (
                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {PERSONAS.map((p) => {
                        const PIcon = p.icon;
                        const selected = persona === p.value;
                        return (
                          <button
                            key={p.value}
                            onClick={() => setPersona(p.value)}
                            className={`rounded-xl border-2 p-4 text-left transition-all ${
                              selected
                                ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                                : 'border-slate-200 hover:border-brand-300 dark:border-slate-700'
                            }`}
                          >
                            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${selected ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>
                              <PIcon className="h-5 w-5" />
                            </div>
                            <p className="mt-3 font-display text-sm font-bold">{p.label}</p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{p.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="mt-6 flex items-center justify-between">
              <button onClick={handleSkip} className="text-xs font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                Skip Tutorial
              </button>
              <div className="flex items-center gap-2">
                {step > 0 && (
                  <button onClick={handleBack} className="btn-ghost">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                )}
                <button onClick={handleNext} className="btn-primary">
                  {step === STEPS.length - 1 ? (
                    <>
                      <Check className="h-4 w-4" />
                      Get Started
                    </>
                  ) : (
                    <>
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
