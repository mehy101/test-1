import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Plus, Trash2, Check, ListChecks, CalendarDays, Clock, Pencil, X } from 'lucide-react';
import type { DailyTask, SyllabusEvent, TaskStatus } from '@/types';
import { TypeBadge } from './TypeBadge';

interface Props {
  tasks: DailyTask[];
  onTasks: (t: DailyTask[]) => void;
  events: SyllabusEvent[];
}

function startOfWeek(d: Date): Date {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  const day = date.getDay();
  date.setDate(date.getDate() - day);
  return date;
}

function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_LABELS: Record<TaskStatus, string> = {
  'todo': 'To Do',
  'in-progress': 'In Progress',
  'done': 'Completed',
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  'todo': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  'in-progress': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  'done': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
};

export function TaskBoard({ tasks, onTasks, events }: Props) {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [newTask, setNewTask] = useState<Record<string, string>>({});
  const [newStart, setNewStart] = useState<Record<string, string>>({});
  const [newEnd, setNewEnd] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [weekStart]);

  const tasksByDate = useMemo(() => {
    const map: Record<string, DailyTask[]> = {};
    tasks.forEach((t) => { (map[t.date] ??= []).push(t); });
    return map;
  }, [tasks]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, SyllabusEvent[]> = {};
    events.forEach((e) => {
      const d = e.startDate.slice(0, 10);
      (map[d] ??= []).push(e);
    });
    return map;
  }, [events]);

  // Auto-populate: convert events scheduled for today into task items
  useEffect(() => {
    const today = fmtDate(new Date());
    const existingTitles = new Set(tasks.filter((t) => t.date === today).map((t) => t.title));
    const newTasks: DailyTask[] = [];
    events.forEach((ev) => {
      const evDate = ev.startDate.slice(0, 10);
      if (evDate === today && !existingTitles.has(ev.title)) {
        newTasks.push({
          id: `auto-${ev.id}`,
          date: today,
          title: ev.title,
          done: false,
          startTime: ev.startDate.slice(11, 16) || undefined,
          endTime: ev.endDate.slice(11, 16) || undefined,
          status: 'todo',
        });
      }
    });
    if (newTasks.length > 0) {
      onTasks([...tasks, ...newTasks]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  const weekProgress = useMemo(() => {
    const weekDates = new Set(days.map(fmtDate));
    const weekTasks = tasks.filter((t) => weekDates.has(t.date));
    const done = weekTasks.filter((t) => t.done).length;
    return { done, total: weekTasks.length };
  }, [tasks, days]);

  const addTask = (date: string) => {
    const title = (newTask[date] ?? '').trim();
    if (!title) return;
    onTasks([
      ...tasks,
      {
        id: `task-${Date.now()}-${Math.random()}`,
        date,
        title,
        done: false,
        startTime: newStart[date] || undefined,
        endTime: newEnd[date] || undefined,
        status: 'todo',
      },
    ]);
    setNewTask({ ...newTask, [date]: '' });
    setNewStart({ ...newStart, [date]: '' });
    setNewEnd({ ...newEnd, [date]: '' });
  };

  const toggle = (id: string) => onTasks(tasks.map((t) => {
    if (t.id !== id) return t;
    const done = !t.done;
    return { ...t, done, status: done ? 'done' : 'todo' as TaskStatus };
  }));

  const cycleStatus = (id: string) => onTasks(tasks.map((t) => {
    if (t.id !== id) return t;
    const order: TaskStatus[] = ['todo', 'in-progress', 'done'];
    const next = order[(order.indexOf(t.status ?? 'todo') + 1) % order.length];
    return { ...t, status: next, done: next === 'done' };
  }));

  const remove = (id: string) => onTasks(tasks.filter((t) => t.id !== id));

  const updateTask = (id: string, patch: Partial<DailyTask>) =>
    onTasks(tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const monthLabel = `${weekStart.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;

  return (
    <div className="space-y-5">
      {/* Header + progress */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Daily Planner</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Add tasks with time blocks, track progress, and manage your week.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">
            <ListChecks className="h-4 w-4" />
            {weekProgress.done} of {weekProgress.total} this week
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setWeekStart(new Date(new Date(weekStart).setDate(weekStart.getDate() - 7)))} className="btn-ghost p-2">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={() => setWeekStart(startOfWeek(new Date()))} className="btn-ghost px-3 text-sm font-semibold">
              Today
            </button>
            <button onClick={() => setWeekStart(new Date(new Date(weekStart).setDate(weekStart.getDate() + 7)))} className="btn-ghost p-2">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="card p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-600 dark:text-slate-300">Weekly Progress</span>
          <span className="text-slate-500 dark:text-slate-400">{monthLabel}</span>
        </div>
        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500"
            initial={{ width: 0 }}
            animate={{ width: `${weekProgress.total ? (weekProgress.done / weekProgress.total) * 100 : 0}%` }}
            transition={{ type: 'spring', stiffness: 200, damping: 30 }}
          />
        </div>
      </div>

      {/* Week grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {days.map((day) => {
          const dateKey = fmtDate(day);
          const dayTasks = tasksByDate[dateKey] ?? [];
          const dayEvents = eventsByDate[dateKey] ?? [];
          const isToday = fmtDate(new Date()) === dateKey;
          return (
            <div key={dateKey} className={`card flex flex-col p-3 ${isToday ? 'ring-2 ring-brand-500/40' : ''}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{DOW[day.getDay()]}</p>
                  <p className={`font-display text-lg font-bold ${isToday ? 'text-brand-600 dark:text-brand-400' : ''}`}>
                    {day.getDate()}
                  </p>
                </div>
                {dayTasks.length > 0 && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {dayTasks.filter((t) => t.done).length}/{dayTasks.length}
                  </span>
                )}
              </div>

              {/* Syllabus events on this day */}
              <div className="mt-2 space-y-1.5">
                {dayEvents.map((ev) => (
                  <div key={ev.id} className="rounded-lg bg-slate-50 px-2 py-1.5 text-xs dark:bg-slate-800/60">
                    <p className="font-semibold leading-tight">{ev.title}</p>
                    <div className="mt-0.5"><TypeBadge type={ev.type} /></div>
                  </div>
                ))}
              </div>

              {/* Tasks */}
              <div className="mt-2 flex-1 space-y-1.5">
                <AnimatePresence>
                  {dayTasks.map((t) => (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="group rounded-lg px-1.5 py-1"
                    >
                      {editingId === t.id ? (
                        <div className="space-y-1.5 rounded-lg border border-brand-300 bg-white p-2 dark:bg-slate-800">
                          <input
                            value={t.title}
                            onChange={(e) => updateTask(t.id, { title: e.target.value })}
                            className="w-full rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-brand-400 dark:border-slate-700"
                            autoFocus
                          />
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3 w-3 shrink-0 text-slate-400" />
                            <input
                              type="time"
                              value={t.startTime ?? ''}
                              onChange={(e) => updateTask(t.id, { startTime: e.target.value })}
                              className="min-w-0 flex-1 rounded border border-slate-200 px-1.5 py-1 text-xs outline-none focus:border-brand-400 dark:border-slate-700 dark:bg-slate-800 dark:[color-scheme:dark]"
                            />
                            <span className="shrink-0 text-xs text-slate-400">to</span>
                            <input
                              type="time"
                              value={t.endTime ?? ''}
                              onChange={(e) => updateTask(t.id, { endTime: e.target.value })}
                              className="min-w-0 flex-1 rounded border border-slate-200 px-1.5 py-1 text-xs outline-none focus:border-brand-400 dark:border-slate-700 dark:bg-slate-800 dark:[color-scheme:dark]"
                            />
                          </div>
                          <div className="flex justify-end gap-1">
                            <button onClick={() => setEditingId(null)} className="btn-ghost p-1 text-xs">
                              <X className="h-3 w-3" /> Done
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-1.5">
                          <button
                            onClick={() => toggle(t.id)}
                            className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition ${
                              t.done
                                ? 'border-brand-500 bg-brand-500 text-white'
                                : 'border-slate-300 text-transparent dark:border-slate-600'
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <div className="min-w-0 flex-1">
                            <span className={`block text-xs leading-tight ${t.done ? 'text-slate-400 line-through dark:text-slate-600' : 'text-slate-700 dark:text-slate-200'}`}>
                              {t.title}
                            </span>
                            {(t.startTime || t.endTime) && (
                              <span className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                                <Clock className="h-2.5 w-2.5" />
                                {t.startTime ?? ''}{t.endTime ? ` – ${t.endTime}` : ''}
                              </span>
                            )}
                            <button
                              onClick={() => cycleStatus(t.id)}
                              className={`mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_STYLES[t.status ?? 'todo']}`}
                            >
                              {STATUS_LABELS[t.status ?? 'todo']}
                            </button>
                          </div>
                          <div className="flex shrink-0 items-center opacity-0 transition group-hover:opacity-100">
                            <button onClick={() => setEditingId(t.id)} className="p-1 text-slate-400 hover:text-brand-500">
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button onClick={() => remove(t.id)} className="p-1 text-slate-400 hover:text-rose-500">
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Add task with time blocks */}
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center gap-1">
                  <input
                    value={newTask[dateKey] ?? ''}
                    onChange={(e) => setNewTask({ ...newTask, [dateKey]: e.target.value })}
                    onKeyDown={(e) => e.key === 'Enter' && addTask(dateKey)}
                    placeholder="Add task…"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-xs outline-none focus:border-brand-400 dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button onClick={() => addTask(dateKey)} className="btn-ghost shrink-0 p-1.5 text-brand-600 dark:text-brand-400">
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5 px-0.5">
                  <Clock className="h-3 w-3 shrink-0 text-slate-400" />
                  <input
                    type="time"
                    value={newStart[dateKey] ?? ''}
                    onChange={(e) => setNewStart({ ...newStart, [dateKey]: e.target.value })}
                    className="min-w-0 flex-1 rounded border border-slate-200 bg-transparent px-1.5 py-1 text-xs outline-none focus:border-brand-400 dark:border-slate-700 dark:bg-slate-800 dark:[color-scheme:dark]"
                  />
                  <span className="shrink-0 text-xs text-slate-400">–</span>
                  <input
                    type="time"
                    value={newEnd[dateKey] ?? ''}
                    onChange={(e) => setNewEnd({ ...newEnd, [dateKey]: e.target.value })}
                    className="min-w-0 flex-1 rounded border border-slate-200 bg-transparent px-1.5 py-1 text-xs outline-none focus:border-brand-400 dark:border-slate-700 dark:bg-slate-800 dark:[color-scheme:dark]"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {tasks.length === 0 && events.length === 0 && (
        <div className="card flex flex-col items-center justify-center py-12 text-center">
          <CalendarDays className="h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Add a task to any day above, or extract events from a syllabus to see them here.
          </p>
        </div>
      )}
    </div>
  );
}
