import { motion } from 'framer-motion';
import {
  CalendarPlus,
  FileScan,
  KanbanSquare,
  Layers,
  ArrowRight,
  Sparkles,
  Clock,
  CheckCircle2,
  Brain,
} from 'lucide-react';
import { Logo } from './Logo';

interface Props {
  onGetStarted: () => void;
  onExploreServices: () => void;
}

const FEATURES = [
  {
    icon: FileScan,
    title: 'Syllabus Parsing',
    desc: 'Upload PDF, Word, Excel, or images. Our scanner extracts dates, times, and event types automatically — no manual data entry.',
    gradient: 'from-brand-500 to-violet-500',
  },
  {
    icon: CalendarPlus,
    title: 'Google Calendar Sync',
    desc: 'Push extracted events directly to your Google Calendar with customizable reminders. Stay in sync across all your devices.',
    gradient: 'from-emerald-500 to-teal-500',
  },
  {
    icon: KanbanSquare,
    title: 'Task Board Management',
    desc: 'Assignments and deadlines are routed to a weekly task board with time blocks, progress tracking, and status management.',
    gradient: 'from-amber-500 to-orange-500',
  },
  {
    icon: Layers,
    title: 'AI Flashcards',
    desc: 'Generate study flashcards from your materials or create them manually. Flip cards in 3D, track mastery, and study with a built-in timer.',
    gradient: 'from-rose-500 to-pink-500',
  },
];

const STEPS = [
  { icon: FileScan, label: 'Upload', desc: 'Drop your syllabus or paste text' },
  { icon: Sparkles, label: 'Auto-Extract', desc: 'Events & tasks are classified' },
  { icon: CalendarPlus, label: 'Sync', desc: 'Export to Google Calendar' },
  { icon: Brain, label: 'Study', desc: 'Flashcards & task board' },
];

export function Landing({ onGetStarted, onExploreServices }: Props) {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/4 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl dark:bg-brand-500/10" />
          <div className="absolute right-1/4 top-40 h-80 w-80 translate-x-1/2 rounded-full bg-violet-500/15 blur-3xl dark:bg-violet-500/10" />
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <div className="mb-6 flex justify-center">
              <Logo className="h-16 w-16" />
            </div>
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Your Syllabus,
              <br />
              <span className="bg-gradient-to-r from-brand-600 via-violet-600 to-brand-600 bg-clip-text text-transparent">
                Effortlessly on Your Calendar
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
              Upload any syllabus and we'll extract lectures, exams, and assignments automatically —
              then sync them to Google Calendar, organize tasks on a weekly board, and generate AI
              flashcards for studying.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                onClick={onGetStarted}
                className="btn-primary w-full sm:w-auto"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={onExploreServices}
                className="btn-outline w-full sm:w-auto"
              >
                Explore Services
              </button>
            </div>
          </motion.div>

          {/* Stats strip */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4"
          >
            {[
              { value: 'PDF · Word · Excel', label: 'File formats' },
              { value: '1-click', label: 'Google Calendar sync' },
              { value: '3D flip', label: 'Flashcard study' },
              { value: '100%', label: 'Local & private' },
            ].map((s) => (
              <div key={s.label} className="card p-4 text-center">
                <p className="font-display text-sm font-bold text-brand-600 dark:text-brand-400">{s.value}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="services" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mb-12 text-center"
        >
          <h2 className="font-display text-3xl font-bold sm:text-4xl">Everything You Need</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-600 dark:text-slate-400">
            Four powerful tools working together to turn your syllabus into a complete study workflow.
          </p>
        </motion.div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="card group p-6 transition-all hover:-translate-y-1 hover:shadow-xl"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${f.gradient} text-white shadow-lg`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mb-12 text-center"
        >
          <h2 className="font-display text-3xl font-bold sm:text-4xl">How It Works</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-600 dark:text-slate-400">
            From syllabus to study session in four simple steps.
          </p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="card relative p-6 text-center"
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">
                  Step {i + 1}
                </div>
                <div className="mx-auto mt-2 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-display text-base font-bold">{s.label}</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{s.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="card relative overflow-hidden p-10 text-center"
        >
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-500/10 via-violet-500/10 to-transparent" />
          <Clock className="mx-auto h-10 w-10 text-brand-500" />
          <h2 className="mt-4 font-display text-3xl font-bold">Ready to save hours of manual entry?</h2>
          <p className="mx-auto mt-3 max-w-lg text-slate-600 dark:text-slate-400">
            Start by uploading your syllabus. Events, tasks, and flashcards are just a click away.
          </p>
          <button
            onClick={onGetStarted}
            className="btn-primary mx-auto mt-6 flex items-center gap-2"
          >
            <CheckCircle2 className="h-5 w-5" />
            Get Started Now
          </button>
        </motion.div>
      </section>

      <footer className="mx-auto max-w-7xl px-6 pb-10 text-center text-xs text-slate-400">
        Syllabus2Cal · Your syllabus, effortlessly on your calendar.
      </footer>
    </div>
  );
}
