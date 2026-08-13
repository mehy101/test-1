import type { CourseMeta, DailyTask, EventType, Persona, SyllabusEvent } from '@/types';

/**
 * Local syllabus date scanner — no external API.
 * Scans plain text for lines containing dates and event keywords,
 * validates that the text actually contains schedule-like content,
 * then converts matches into calendar events or tasks.
 * Classification is persona-aware so tags match the user's role.
 * Items are intelligently split: true events go to the calendar,
 * tasks/assignments go to the task board.
 */

const MONTHS: Record<string, number> = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

const PERSONA_TAGS: Record<Persona, EventType[]> = {
  university: ['Lecture', 'Lab', 'Midterm', 'Final Exam', 'Assignment', 'Holiday'],
  school: ['Class', 'Homework', 'Quiz', 'School Holiday', 'Exam'],
  work: ['Shift', 'Deadline', 'Meeting', 'Company Holiday', 'Payday'],
};

const KEYWORD_MAP: { keywords: string[]; type: EventType }[] = [
  { keywords: ['final exam', 'finals'], type: 'Final Exam' },
  { keywords: ['midterm', 'mid-term', 'midterm exam'], type: 'Midterm' },
  { keywords: ['exam', 'test', 'quiz', 'assessment'], type: 'Exam' },
  { keywords: ['shift', 'roster', 'on-call', 'on call'], type: 'Shift' },
  { keywords: ['payday', 'pay day', 'salary', 'payroll'], type: 'Payday' },
  { keywords: ['deadline', 'due date', 'due', 'submit', 'submission'], type: 'Deadline' },
  { keywords: ['company holiday', 'public holiday', 'stat holiday', 'bank holiday'], type: 'Company Holiday' },
  { keywords: ['meeting', 'standup', 'stand-up', 'sync', '1:1', 'one-on-one', 'team meeting', 'all-hands', 'town hall', 'review meeting', 'kickoff'], type: 'Meeting' },
  { keywords: ['homework', 'hw', 'problem set', 'worksheet'], type: 'Homework' },
  { keywords: ['class', 'session', 'period', 'lesson'], type: 'Class' },
  { keywords: ['lecture', 'lectures'], type: 'Lecture' },
  { keywords: ['lab', 'laboratory', 'lab session'], type: 'Lab' },
  { keywords: ['assignment', 'essay', 'report', 'paper', 'project', 'presentation', 'demo', 'milestone', 'deliverable', 'pitch'], type: 'Assignment' },
  { keywords: ['reading', 'read', 'chapter', 'textbook'], type: 'Reading' },
  { keywords: ['holiday', 'break', 'recess', 'no school', 'no classes', 'vacation', 'reading week', 'spring break', 'winter break'], type: 'Holiday' },
];

const TASK_TYPES: Set<EventType> = new Set([
  'Assignment', 'Homework', 'Reading', 'Deadline', 'Project',
]);

function classifyType(text: string, persona: Persona): EventType {
  const lower = text.toLowerCase();
  const priority = PERSONA_TAGS[persona];

  for (const { keywords, type } of KEYWORD_MAP) {
    if (keywords.some((k) => lower.includes(k))) {
      if (priority.includes(type)) return type;
      for (const pt of priority) {
        const personaKeywords = KEYWORD_MAP.find((k) => k.type === pt);
        if (personaKeywords && personaKeywords.keywords.some((k) => lower.includes(k))) {
          return pt;
        }
      }
      return type;
    }
  }
  return 'Other';
}

interface DateMatch {
  month: number;
  day: number;
  year?: number;
  index: number;
}

const DATE_RE = /\b(\d{1,2})\s*(?:\/|\-|\s)\s*(\d{1,2})(?:\s*(?:\/|\-|\s)\s*(\d{4}))?\b|\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:,?\s*(\d{4}))?|\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:,?\s*(\d{4}))?/gi;

function findDatesInLine(line: string): DateMatch[] {
  const matches: DateMatch[] = [];
  let m: RegExpExecArray | null;
  DATE_RE.lastIndex = 0;
  while ((m = DATE_RE.exec(line)) !== null) {
    if (m[1] && m[2]) {
      const month = parseInt(m[1], 10);
      const day = parseInt(m[2], 10);
      const year = m[3] ? parseInt(m[3], 10) : undefined;
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        matches.push({ month, day, year, index: m.index });
      }
    } else if (m[4] && m[5]) {
      const month = MONTHS[m[4].toLowerCase()];
      const day = parseInt(m[5], 10);
      const year = m[6] ? parseInt(m[6], 10) : undefined;
      if (day >= 1 && day <= 31) {
        matches.push({ month, day, year, index: m.index });
      }
    } else if (m[7] && m[8]) {
      const day = parseInt(m[7], 10);
      const month = MONTHS[m[8].toLowerCase()];
      const year = m[9] ? parseInt(m[9], 10) : undefined;
      if (day >= 1 && day <= 31) {
        matches.push({ month, day, year, index: m.index });
      }
    }
  }
  return matches;
}

const TIME_RE = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/gi;

function findTimeInLine(line: string): { hour: number; minute: number } | null {
  TIME_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TIME_RE.exec(line)) !== null) {
    let hour = parseInt(m[1], 10);
    const minute = m[2] ? parseInt(m[2], 10) : 0;
    const meridiem = m[3]?.toLowerCase();
    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return { hour, minute };
    }
  }
  return null;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toISO(month: number, day: number, year: number, hour: number, minute: number): string {
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00`;
}

function cleanTitle(line: string): string {
  let title = line.replace(/\t/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (title.length > 120) title = title.slice(0, 117) + '...';
  return title;
}

function dedupe(events: SyllabusEvent[]): SyllabusEvent[] {
  const seen = new Set<string>();
  return events.filter((e) => {
    const key = `${e.title}|${e.startDate}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const ALL_KEYWORDS = KEYWORD_MAP.flatMap((k) => k.keywords);

export function hasScheduleData(text: string): boolean {
  if (!text.trim()) return false;
  const lines = text.split(/\r?\n/);
  let dateLines = 0;
  let keywordHits = 0;
  for (const line of lines) {
    const dates = findDatesInLine(line);
    if (dates.length > 0) dateLines++;
    const lower = line.toLowerCase();
    if (ALL_KEYWORDS.some((k) => lower.includes(k))) keywordHits++;
  }
  return dateLines >= 2 || (dateLines >= 1 && keywordHits >= 1);
}

export interface ScanResult {
  events: SyllabusEvent[];
  tasks: DailyTask[];
  valid: boolean;
  message: string;
}

function parseTermYear(termYear: string): number {
  const m = /\b(\d{4})\b/.exec(termYear);
  if (m) return parseInt(m[1], 10);
  const n = parseInt(termYear, 10);
  return isNaN(n) ? new Date().getFullYear() : n;
}

export function scanSyllabus(text: string, meta: CourseMeta): ScanResult {
  if (!text.trim()) {
    return { events: [], tasks: [], valid: false, message: 'No text was found in the file. If it\'s an image, try pasting the text manually.' };
  }

  if (!hasScheduleData(text)) {
    return {
      events: [],
      tasks: [],
      valid: false,
      message: 'No valid schedule data or dates were found in this file. Make sure you uploaded a syllabus or schedule document.',
    };
  }

  const defaultYear = parseTermYear(meta.termYear);
  const lines = text.split(/\r?\n/);
  const events: SyllabusEvent[] = [];
  const tasks: DailyTask[] = [];
  let eventIdx = 0;
  let taskIdx = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.length < 3) continue;

    const dates = findDatesInLine(line);
    if (dates.length === 0) continue;

    const wordCount = line.split(/\s+/).length;
    if (wordCount < 2) continue;

    const type = classifyType(line, meta.persona);
    const time = findTimeInLine(line);
    const isTask = TASK_TYPES.has(type);

    for (const dm of dates) {
      const year = dm.year ?? defaultYear;
      const dateStr = `${year}-${pad(dm.month)}-${pad(dm.day)}`;
      let title = cleanTitle(line);
      const prefix = meta.courseCode || meta.companyName || meta.schoolName || '';
      if (prefix && !title.toLowerCase().startsWith(prefix.toLowerCase())) {
        title = `${prefix} — ${title}`;
      }

      if (isTask) {
        // Route to task board
        tasks.push({
          id: `scan-task-${Date.now()}-${taskIdx++}`,
          date: dateStr,
          title,
          done: false,
          startTime: time ? `${pad(time.hour)}:${pad(time.minute)}` : undefined,
          status: 'todo',
        });
      } else {
        // Route to calendar events
        let startHour = 9;
        let startMin = 0;
        let endHour = 10;
        let endMin = 0;

        const isExamType = type === 'Exam' || type === 'Midterm' || type === 'Final Exam' || type === 'Quiz';
        const isMeetingType = type === 'Lecture' || type === 'Meeting' || type === 'Lab' || type === 'Class' || type === 'Shift';

        if (isExamType) {
          startHour = time?.hour ?? 9;
          startMin = time?.minute ?? 0;
          endHour = startHour + 2;
          endMin = startMin;
        } else if (isMeetingType) {
          if (type === 'Shift' && meta.workHoursStart) {
            const [sh, sm] = meta.workHoursStart.split(':').map(Number);
            startHour = sh; startMin = sm;
            if (meta.workHoursEnd) {
              const [eh, em] = meta.workHoursEnd.split(':').map(Number);
              endHour = eh; endMin = em;
            } else { endHour = startHour + 8; endMin = startMin; }
          } else {
            startHour = time?.hour ?? 9;
            startMin = time?.minute ?? 0;
            endHour = startHour + 1;
            endMin = startMin + 15;
            if (endMin >= 60) { endHour += 1; endMin -= 60; }
          }
        } else {
          startHour = time?.hour ?? 9;
          startMin = time?.minute ?? 0;
          endHour = startHour + 1;
          endMin = startMin;
        }

        events.push({
          id: `scan-${Date.now()}-${eventIdx++}`,
          title,
          type,
          startDate: toISO(dm.month, dm.day, year, startHour, startMin),
          endDate: toISO(dm.month, dm.day, year, endHour, endMin),
          description: line,
          selected: true,
          isTask: false,
        });
      }
    }
  }

  events.sort((a, b) => a.startDate.localeCompare(b.startDate));
  const dedupedEvents = dedupe(events);

  const totalItems = dedupedEvents.length + tasks.length;
  if (totalItems === 0) {
    return {
      events: [],
      tasks: [],
      valid: false,
      message: 'No valid schedule data or dates were found in this file. Make sure you uploaded a syllabus or schedule document.',
    };
  }

  const parts: string[] = [];
  if (dedupedEvents.length > 0) parts.push(`${dedupedEvents.length} event${dedupedEvents.length === 1 ? '' : 's'}`);
  if (tasks.length > 0) parts.push(`${tasks.length} task${tasks.length === 1 ? '' : 's'}`);
  const message = `Found ${parts.join(' and ')} from your syllabus.`;

  return {
    events: dedupedEvents,
    tasks,
    valid: true,
    message,
  };
}
