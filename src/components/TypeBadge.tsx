import type { EventType } from '@/types';

export const TYPE_STYLES: Record<EventType, string> = {
  Exam: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 ring-rose-500/20',
  'Final Exam': 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 ring-red-500/20',
  Midterm: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 ring-orange-500/20',
  Quiz: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 ring-amber-500/20',
  Assignment: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 ring-blue-500/20',
  Homework: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300 ring-sky-500/20',
  Lecture: 'bg-slate-200 text-slate-700 dark:bg-slate-700/50 dark:text-slate-300 ring-slate-500/20',
  Lab: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 ring-teal-500/20',
  Class: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 ring-indigo-500/20',
  Project: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 ring-purple-500/20',
  Reading: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 ring-emerald-500/20',
  Meeting: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300 ring-cyan-500/20',
  Shift: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 ring-violet-500/20',
  Deadline: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 ring-rose-500/20',
  Payday: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 ring-green-500/20',
  Holiday: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300 ring-pink-500/20',
  'School Holiday': 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300 ring-pink-500/20',
  'Company Holiday': 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300 ring-pink-500/20',
  Other: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 ring-slate-500/20',
};

export const TYPE_OPTIONS: EventType[] = [
  'Exam', 'Final Exam', 'Midterm', 'Quiz',
  'Assignment', 'Homework', 'Project', 'Reading',
  'Lecture', 'Lab', 'Class',
  'Meeting', 'Shift', 'Deadline', 'Payday',
  'Holiday', 'School Holiday', 'Company Holiday',
  'Other',
];

export function TypeBadge({ type }: { type: EventType }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TYPE_STYLES[type] ?? TYPE_STYLES.Other}`}>
      {type}
    </span>
  );
}
