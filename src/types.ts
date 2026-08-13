export type EventType =
  | 'Exam'
  | 'Assignment'
  | 'Lecture'
  | 'Lab'
  | 'Midterm'
  | 'Final Exam'
  | 'Holiday'
  | 'Project'
  | 'Reading'
  | 'Meeting'
  | 'Shift'
  | 'Deadline'
  | 'Payday'
  | 'Class'
  | 'Homework'
  | 'Quiz'
  | 'School Holiday'
  | 'Company Holiday'
  | 'Other';

export interface SyllabusEvent {
  id: string;
  title: string;
  type: EventType;
  startDate: string; // ISO 8601
  endDate: string; // ISO 8601
  description: string;
  selected: boolean;
  isTask: boolean;
}

export type Persona = 'work' | 'university' | 'school';

export type WorkType = 'shift-roster' | 'project-milestones' | 'general-meetings';
export type SchoolScheduleMode = 'weekly-timetable' | 'exam-term-calendar';

export type ReminderMode = 'off' | '10' | '30' | '60';

export interface CourseMeta {
  courseCode: string;
  timezone: string;
  termYear: string;
  persona: Persona;
  reminderMode: ReminderMode;
  // School
  gradeLevel?: string;
  schoolName?: string;
  scheduleMode?: SchoolScheduleMode;
  // Work
  companyName?: string;
  workType?: WorkType;
  workHoursStart?: string;
  workHoursEnd?: string;
}

export type TaskStatus = 'todo' | 'in-progress' | 'done';

export interface DailyTask {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  done: boolean;
  startTime?: string; // HH:MM
  endTime?: string; // HH:MM
  status?: TaskStatus;
}

export interface ParsedFile {
  name: string;
  size: number;
  type: string;
  text: string;
  images: { data: string; mimeType: string }[];
}

export interface Schedule {
  id: string;
  name: string;
  persona: Persona;
  meta: CourseMeta;
  events: SyllabusEvent[];
  tasks: DailyTask[];
  createdAt: number;
}

export type FlashcardStatus = 'new' | 'mastered' | 'needs-review';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  status: FlashcardStatus;
  createdAt: number;
}
