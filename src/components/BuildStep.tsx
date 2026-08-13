import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, CheckSquare, Square, UploadCloud, FileText, X, Loader2, ScanLine, Sparkles, Briefcase, GraduationCap, School, Clock, Building2, Calendar, Tag, Bell } from 'lucide-react';
import type { CourseMeta, DailyTask, ParsedFile, Persona, ReminderMode, SchoolScheduleMode, SyllabusEvent, WorkType } from '@/types';
import { parseFile, formatFileSize } from '@/lib/fileParser';
import { scanSyllabus } from '@/lib/syllabusScanner';
import { TIMEZONES } from '@/lib/timezones';
import { useToast } from '@/components/ToastProvider';
import { TYPE_OPTIONS } from './TypeBadge';

interface Props {
  meta: CourseMeta;
  onMetaChange: (m: CourseMeta) => void;
  events: SyllabusEvent[];
  onEvents: (e: SyllabusEvent[]) => void;
  onTasks: (t: DailyTask[]) => void;
  tasks: DailyTask[];
}

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.docx,.xlsx,.csv,.txt';

const PERSONA_OPTIONS: { value: Persona; label: string; icon: typeof Briefcase; desc: string }[] = [
  { value: 'university', label: 'University', icon: GraduationCap, desc: 'Lectures, labs, exams, assignments' },
  { value: 'school', label: 'School', icon: School, desc: 'Classes, homework, quizzes' },
  { value: 'work', label: 'Work', icon: Briefcase, desc: 'Shifts, deadlines, meetings' },
];

const PERSONA_TAGS: Record<Persona, string[]> = {
  university: ['Lecture', 'Lab', 'Midterm', 'Final Exam', 'Assignment', 'Holiday'],
  school: ['Class', 'Homework', 'Quiz', 'School Holiday', 'Exam'],
  work: ['Shift', 'Deadline', 'Meeting', 'Company Holiday', 'Payday'],
};

const WORK_TYPE_OPTIONS: { value: WorkType; label: string }[] = [
  { value: 'shift-roster', label: 'Shift Roster' },
  { value: 'project-milestones', label: 'Project Milestones' },
  { value: 'general-meetings', label: 'General Meetings' },
];

const SCHEDULE_MODE_OPTIONS: { value: SchoolScheduleMode; label: string }[] = [
  { value: 'weekly-timetable', label: 'Weekly Timetable' },
  { value: 'exam-term-calendar', label: 'Exam / Term Calendar' },
];

const REMINDER_OPTIONS: { value: ReminderMode; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: '10', label: '10 min' },
  { value: '30', label: '30 min' },
  { value: '60', label: '1 hr' },
];

export function BuildStep({ meta, onMetaChange, events, onEvents, onTasks, tasks }: Props) {
  const { notify } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [parsedFiles, setParsedFiles] = useState<ParsedFile[]>([]);
  const [rawText, setRawText] = useState('');

  const update = (id: string, patch: Partial<SyllabusEvent>) =>
    onEvents(events.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const remove = (id: string) => onEvents(events.filter((e) => e.id !== id));

  const [addType, setAddType] = useState<SyllabusEvent['type']>('Lecture');

  const addManual = () => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    onEvents([
      ...events,
      {
        id: `manual-${Date.now()}`,
        title: meta.courseCode ? `${meta.courseCode} ` : 'New Event',
        type: addType,
        startDate: `${date}T09:00:00`,
        endDate: `${date}T10:00:00`,
        description: '',
        selected: true,
        isTask: false,
      },
    ]);
  };

  // Deduplicate events by title + startDate + endDate before merging
  const dedupeEvents = (existing: SyllabusEvent[], incoming: SyllabusEvent[]): SyllabusEvent[] => {
    const seen = new Set(existing.map((e) => `${e.title}|${e.startDate}|${e.endDate}`));
    return incoming.filter((e) => {
      const key = `${e.title}|${e.startDate}|${e.endDate}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const toggleAll = (sel: boolean) => onEvents(events.map((e) => ({ ...e, selected: sel })));
  const allSelected = events.length > 0 && events.every((e) => e.selected);

  const removeFile = (idx: number) => {
    setParsedFiles(parsedFiles.filter((_, i) => i !== idx));
  };

  const doScan = (text: string) => {
    setScanning(true);
    setTimeout(() => {
      try {
        const result = scanSyllabus(text, meta);
        if (!result.valid) {
          notify(result.message, 'error');
        } else {
          // Merge events with deduplication
          const newEvents = dedupeEvents(events, result.events);
          const skipped = result.events.length - newEvents.length;
          onEvents([...events, ...newEvents]);
          onTasks([...tasks, ...result.tasks]);
          const msg = skipped > 0
            ? `${result.message} ${skipped} duplicate${skipped === 1 ? '' : 's'} skipped.`
            : result.message;
          notify(msg, 'success');
        }
      } catch (e) {
        notify((e as Error).message, 'error');
      } finally {
        setScanning(false);
      }
    }, 600);
  };

  const handleFile = async (file: File) => {
    setParsing(true);
    try {
      const parsed = await parseFile(file);
      setParsedFiles([...parsedFiles, parsed]);
      // Do NOT dump parsed text into the manual input box.
      // Auto-scan directly from parsed text.
      if (parsed.text.trim()) {
        setParsing(false);
        doScan(parsed.text);
        return;
      }
      notify(`Loaded ${file.name}`, 'success');
    } catch (e) {
      notify((e as Error).message, 'error');
    } finally {
      setParsing(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleScanClick = () => {
    const source = rawText.trim();
    if (!source) {
      notify('Paste syllabus text above to scan.', 'error');
      return;
    }
    doScan(source);
  };

  const personaInfo = PERSONA_OPTIONS.find((x) => x.value === meta.persona)!;

  // Validate and fix date ranges on update
  const updateEventDates = (id: string, field: 'startDate' | 'endDate', value: string) => {
    const ev = events.find((e) => e.id === id);
    if (!ev) return;
    const newStart = field === 'startDate' ? value : ev.startDate;
    const newEnd = field === 'endDate' ? value : ev.endDate;
    // Guardrail: if end is before start, swap them
    if (newEnd < newStart) {
      update(id, { startDate: newEnd, endDate: newStart });
    } else {
      update(id, { [field]: value });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Left: persona + upload + context card */}
      <div className="lg:col-span-2 space-y-4">
        {/* Persona selector */}
        <div className="card p-5">
          <h3 className="font-display text-base font-bold">Your Persona</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Choose how you'll use the app. This customizes the fields and AI tags below.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {PERSONA_OPTIONS.map((p) => {
              const PIcon = p.icon;
              const selected = meta.persona === p.value;
              return (
                <button
                  key={p.value}
                  onClick={() => onMetaChange({ ...meta, persona: p.value })}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition-all ${
                    selected
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                      : 'border-slate-200 hover:border-brand-300 dark:border-slate-700'
                  }`}
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${selected ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>
                    <PIcon className="h-4 w-4" />
                  </div>
                  <span className={`text-xs font-semibold ${selected ? 'text-brand-700 dark:text-brand-300' : 'text-slate-600 dark:text-slate-400'}`}>{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Persona-specific context card (University Details removed) */}
        {meta.persona !== 'university' && (
          <div className="card p-5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-500 text-white">
                <Tag className="h-4 w-4" />
              </div>
              <h3 className="font-display text-base font-bold">{personaInfo.label} Details</h3>
            </div>

            {/* Persona tag preview */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {PERSONA_TAGS[meta.persona].map((tag) => (
                <span key={tag} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {tag}
                </span>
              ))}
            </div>

            {/* School fields */}
            {meta.persona === 'school' && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5" />
                    Grade / Year Level
                  </label>
                  <input
                    value={meta.gradeLevel ?? ''}
                    onChange={(e) => onMetaChange({ ...meta, gradeLevel: e.target.value })}
                    placeholder="e.g. Grade 10"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5" />
                    School Name
                  </label>
                  <input
                    value={meta.schoolName ?? ''}
                    onChange={(e) => onMetaChange({ ...meta, schoolName: e.target.value })}
                    placeholder="e.g. Lincoln High"
                    className="input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Schedule Mode
                  </label>
                  <div className="mt-1 flex rounded-lg border border-slate-200 p-1 dark:border-slate-700">
                    {SCHEDULE_MODE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => onMetaChange({ ...meta, scheduleMode: opt.value })}
                        className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                          (meta.scheduleMode ?? 'weekly-timetable') === opt.value
                            ? 'bg-brand-500 text-white'
                            : 'text-slate-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="label flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Time Zone
                  </label>
                  <select
                    value={meta.timezone}
                    onChange={(e) => onMetaChange({ ...meta, timezone: e.target.value })}
                    className="input"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Work fields */}
            {meta.persona === 'work' && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5" />
                    Company / Department Name
                  </label>
                  <input
                    value={meta.companyName ?? ''}
                    onChange={(e) => onMetaChange({ ...meta, companyName: e.target.value })}
                    placeholder="e.g. Acme Corp — Engineering"
                    className="input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5" />
                    Work Type
                  </label>
                  <select
                    value={meta.workType ?? 'shift-roster'}
                    onChange={(e) => onMetaChange({ ...meta, workType: e.target.value as WorkType })}
                    className="input"
                  >
                    {WORK_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Default Work Hours Start
                  </label>
                  <input
                    type="time"
                    value={meta.workHoursStart ?? ''}
                    onChange={(e) => onMetaChange({ ...meta, workHoursStart: e.target.value })}
                    className="input dark:[color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="label flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Default Work Hours End
                  </label>
                  <input
                    type="time"
                    value={meta.workHoursEnd ?? ''}
                    onChange={(e) => onMetaChange({ ...meta, workHoursEnd: e.target.value })}
                    className="input dark:[color-scheme:dark]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Time Zone
                  </label>
                  <select
                    value={meta.timezone}
                    onChange={(e) => onMetaChange({ ...meta, timezone: e.target.value })}
                    className="input"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Reminder settings */}
        <div className="card p-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-white">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold">Google Calendar Reminders</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Customize or disable notifications for synced events.
              </p>
            </div>
          </div>
          <div className="mt-3 flex rounded-lg border border-slate-200 p-1 dark:border-slate-700">
            {REMINDER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => onMetaChange({ ...meta, reminderMode: opt.value })}
                className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                  (meta.reminderMode ?? 'off') === opt.value
                    ? 'bg-brand-500 text-white'
                    : 'text-slate-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Upload zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`card relative flex cursor-pointer flex-col items-center justify-center px-5 py-8 text-center transition-all ${
            dragging ? 'border-brand-500 ring-4 ring-brand-500/20' : ''
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
          />
          <motion.div
            animate={{ y: dragging ? -4 : 0 }}
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-lg shadow-brand-500/30"
          >
            {parsing ? <Loader2 className="h-6 w-6 animate-spin" /> : <UploadCloud className="h-6 w-6" />}
          </motion.div>
          <h3 className="mt-4 font-display text-base font-bold">
            {parsing ? 'Reading your file…' : 'Upload your syllabus'}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            PDF, Word, Excel, image, or text — scanning is automatic
          </p>
        </div>

        {/* File list */}
        <AnimatePresence>
          {parsedFiles.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
              {parsedFiles.map((pf, idx) => (
                <motion.div
                  key={`${pf.name}-${idx}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="card flex items-center gap-3 p-3"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                    <FileText className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{pf.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatFileSize(pf.size)} · {pf.images.length > 0 ? `${pf.images.length} image(s)` : 'Text ready'}
                    </p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFile(idx); }}
                    className="btn-ghost p-1.5 text-slate-400 hover:text-rose-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Manual text paste — stays empty, for manual input only */}
        <div>
          <label className="label flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            Paste syllabus text manually
          </label>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={5}
            placeholder="Type or paste syllabus text here, then click Scan…"
            className="input resize-y text-xs"
          />
          <button onClick={handleScanClick} disabled={scanning || !rawText.trim()} className="btn-primary mt-2 w-full">
            {scanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Scanning…
              </>
            ) : (
              <>
                <ScanLine className="h-4 w-4" />
                Scan Text
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right: events table */}
      <div className="lg:col-span-3 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">Your Course Events</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Upload your syllabus to auto-extract events. Tasks are routed to the Task Board.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={addType}
              onChange={(e) => setAddType(e.target.value as SyllabusEvent['type'])}
              className="input w-auto py-1.5 text-xs"
              title="Event type"
            >
              {TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <button onClick={addManual} className="btn-outline">
              <Plus className="h-4 w-4" />
              Add Event
            </button>
          </div>
        </div>

        {scanning && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card flex items-center gap-4 p-5">
            <div className="relative">
              <Loader2 className="h-7 w-7 animate-spin text-brand-500" />
              <span className="absolute inset-0 animate-ping rounded-full bg-brand-500/20" />
            </div>
            <div>
              <p className="font-semibold text-sm">Scanning for dates and events…</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Finding {PERSONA_TAGS[meta.persona].join(', ').toLowerCase()} in your document.</p>
            </div>
          </motion.div>
        )}

        {events.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
              <button onClick={() => toggleAll(!allSelected)} className="shrink-0 text-brand-600 dark:text-brand-400">
                {allSelected ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
              </button>
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {events.filter((e) => e.selected).length} of {events.length} selected
              </span>
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th className="w-10 px-4 py-2.5"></th>
                    <th className="min-w-[200px] px-2 py-2.5 font-semibold">Title</th>
                    <th className="px-2 py-2.5 font-semibold">Type</th>
                    <th className="px-2 py-2.5 font-semibold">Start</th>
                    <th className="px-2 py-2.5 font-semibold">End</th>
                    <th className="px-2 py-2.5 font-semibold">Description</th>
                    <th className="w-10 px-2 py-2.5"></th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/60">
                      <td className="px-4 py-2">
                        <button onClick={() => update(ev.id, { selected: !ev.selected })} className={ev.selected ? 'text-brand-600 dark:text-brand-400' : 'text-slate-300 dark:text-slate-600'}>
                          {ev.selected ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
                        </button>
                      </td>
                      <td className="min-w-[200px] px-2 py-2">
                        <textarea
                          value={ev.title}
                          onChange={(e) => update(ev.id, { title: e.target.value })}
                          rows={1}
                          className="w-full resize-none rounded-md border border-transparent bg-transparent px-2 py-1 font-medium outline-none focus:border-brand-400 focus:bg-white dark:focus:bg-slate-800"
                          style={{ minHeight: '2.25rem' }}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <select
                          value={ev.type}
                          onChange={(e) => update(ev.id, { type: e.target.value as SyllabusEvent['type'] })}
                          className="rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold outline-none focus:border-brand-400 focus:bg-white dark:focus:bg-slate-800"
                        >
                          {TYPE_OPTIONS.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="datetime-local"
                          value={ev.startDate.slice(0, 16)}
                          onChange={(e) => updateEventDates(ev.id, 'startDate', e.target.value + ':00')}
                          className="rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs outline-none focus:border-brand-400 focus:bg-white dark:focus:bg-slate-800 dark:[color-scheme:dark]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="datetime-local"
                          value={ev.endDate.slice(0, 16)}
                          onChange={(e) => updateEventDates(ev.id, 'endDate', e.target.value + ':00')}
                          className="rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs outline-none focus:border-brand-400 focus:bg-white dark:focus:bg-slate-800 dark:[color-scheme:dark]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          value={ev.description}
                          onChange={(e) => update(ev.id, { description: e.target.value })}
                          placeholder="—"
                          className="w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-slate-500 outline-none focus:border-brand-400 focus:bg-white dark:text-slate-400 dark:focus:bg-slate-800"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <button onClick={() => remove(ev.id)} className="btn-ghost p-1 text-slate-400 hover:text-rose-500">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60 md:hidden">
              {events.map((ev) => (
                <div key={ev.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <button onClick={() => update(ev.id, { selected: !ev.selected })} className={ev.selected ? 'text-brand-600 dark:text-brand-400' : 'text-slate-300 dark:text-slate-600'}>
                      {ev.selected ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
                    </button>
                    <div className="min-w-0 flex-1 space-y-2">
                      <textarea
                        value={ev.title}
                        onChange={(e) => update(ev.id, { title: e.target.value })}
                        rows={2}
                        className="w-full resize-none rounded-md border border-slate-200 bg-transparent px-2 py-1 font-medium outline-none focus:border-brand-400 dark:border-slate-700"
                      />
                      <select
                        value={ev.type}
                        onChange={(e) => update(ev.id, { type: e.target.value as SyllabusEvent['type'] })}
                        className="input text-xs"
                      >
                        {TYPE_OPTIONS.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                      <div className="grid grid-cols-2 gap-2">
                        <input type="datetime-local" value={ev.startDate.slice(0, 16)} onChange={(e) => updateEventDates(ev.id, 'startDate', e.target.value + ':00')} className="input text-xs dark:[color-scheme:dark]" />
                        <input type="datetime-local" value={ev.endDate.slice(0, 16)} onChange={(e) => updateEventDates(ev.id, 'endDate', e.target.value + ':00')} className="input text-xs dark:[color-scheme:dark]" />
                      </div>
                      <input value={ev.description} onChange={(e) => update(ev.id, { description: e.target.value })} placeholder="Description" className="input text-xs" />
                      <button onClick={() => remove(ev.id)} className="btn-ghost text-xs text-rose-500">
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {events.length === 0 && !scanning && (
          <div className="card flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="mt-4 font-semibold">No events yet</p>
            <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
              Upload your syllabus and events will be extracted automatically, or add them manually.
            </p>
            <div className="mt-5 flex gap-2">
              <button onClick={() => inputRef.current?.click()} className="btn-outline">
                <UploadCloud className="h-4 w-4" /> Upload
              </button>
              <button onClick={addManual} className="btn-primary">
                <Plus className="h-4 w-4" /> Add Event
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
