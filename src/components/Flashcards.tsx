import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Layers,
  Plus,
  Trash2,
  Loader2,
  Sparkles,
  RotateCw,
  CheckCircle2,
  CircleDashed,
  Clock,
  Play,
  Pause,
  RotateCcw,
  X,
  ChevronLeft,
  ChevronRight,
  Upload,
  FileText,
} from 'lucide-react';
import type { Flashcard as FlashcardType, FlashcardStatus } from '@/types';
import { useToast } from '@/components/ToastProvider';
import { parseFile, formatFileSize } from '@/lib/fileParser';

interface Props {
  cards: FlashcardType[];
  onCards: (c: FlashcardType[]) => void;
}

const TIMER_PRESETS = [2, 5, 10, 15, 20, 30];

const STATUS_META: Record<FlashcardStatus, { label: string; icon: typeof CheckCircle2; style: string }> = {
  'new': { label: 'New', icon: CircleDashed, style: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400' },
  'mastered': { label: 'Mastered', icon: CheckCircle2, style: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  'needs-review': { label: 'Needs Review', icon: RotateCw, style: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
};

function makeId() {
  return `fc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function Flashcards({ cards, onCards }: Props) {
  const { notify } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [generating, setGenerating] = useState(false);
  const [studyMode, setStudyMode] = useState(false);
  const [studyIndex, setStudyIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Notes upload state
  const [notesText, setNotesText] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: number } | null>(null);
  const [parsing, setParsing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState(300);
  const [remaining, setRemaining] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [customMin, setCustomMin] = useState('');
  const [customSec, setCustomSec] = useState('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Persist cards
  useEffect(() => {
    localStorage.setItem('s2c-flashcards', JSON.stringify(cards));
  }, [cards]);

  // Timer countdown
  useEffect(() => {
    if (timerRunning && remaining > 0) {
      intervalRef.current = setInterval(() => {
        setRemaining((r) => {
          if (r <= 1) {
            setTimerRunning(false);
            notify('Study timer finished!', 'info');
            return 0;
          }
          return r - 1;
        });
      }, 1000);
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }
  }, [timerRunning]);

  const stats = useMemo(() => {
    const mastered = cards.filter((c) => c.status === 'mastered').length;
    const review = cards.filter((c) => c.status === 'needs-review').length;
    const fresh = cards.filter((c) => c.status === 'new').length;
    return { mastered, review, fresh, total: cards.length };
  }, [cards]);

  const addCard = () => {
    if (!front.trim() || !back.trim()) {
      notify('Both front and back are required.', 'error');
      return;
    }
    onCards([
      ...cards,
      { id: makeId(), front: front.trim(), back: back.trim(), status: 'new', createdAt: Date.now() },
    ]);
    setFront('');
    setBack('');
    setShowForm(false);
    notify('Flashcard added.', 'success');
  };

  const removeCard = (id: string) => {
    onCards(cards.filter((c) => c.id !== id));
    notify('Flashcard removed.', 'info');
  };

  const setStatus = (id: string, status: FlashcardStatus) => {
    onCards(cards.map((c) => (c.id === id ? { ...c, status } : c)));
  };

  // --- File upload handling ---
  const handleFile = async (file: File) => {
    const validTypes = ['.pdf', '.txt', '.docx'];
    const name = file.name.toLowerCase();
    const isValid = validTypes.some((ext) => name.endsWith(ext)) || file.type === 'text/plain';
    if (!isValid) {
      notify('Supported formats: PDF, TXT, DOCX', 'error');
      return;
    }

    setParsing(true);
    try {
      const parsed = await parseFile(file);
      if (parsed.text.trim()) {
        setNotesText(parsed.text);
        setUploadedFile({ name: file.name, size: file.size });
        notify(`Loaded "${file.name}" (${formatFileSize(file.size)}). Ready to generate.`, 'success');
      } else if (parsed.images.length > 0) {
        notify('This PDF appears to be image-based. Please paste your notes as text instead.', 'error');
      } else {
        notify('No readable text found in this file.', 'error');
      }
    } catch {
      notify('Failed to parse this file. Try pasting text instead.', 'error');
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const clearNotes = () => {
    setNotesText('');
    setUploadedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const generateCards = () => {
    const text = notesText.trim();
    if (!text) {
      notify('Upload your topic notes, slides, or study guide first, or paste text below.', 'error');
      return;
    }
    setGenerating(true);
    setTimeout(() => {
      const generated = generateFlashcardsFromText(text);
      if (generated.length === 0) {
        notify('Could not extract enough content. Try adding more detailed notes.', 'error');
      } else {
        onCards([...cards, ...generated]);
        notify(`Generated ${generated.length} flashcard${generated.length === 1 ? '' : 's'} from your notes.`, 'success');
      }
      setGenerating(false);
    }, 800);
  };

  // Timer controls
  const setTimer = (mins: number) => {
    setTimerSeconds(mins * 60);
    setRemaining(mins * 60);
    setTimerRunning(false);
  };

  const applyCustomTime = () => {
    const m = parseInt(customMin || '0', 10) || 0;
    const s = parseInt(customSec || '0', 10) || 0;
    if (m === 0 && s === 0) {
      notify('Enter a valid time.', 'error');
      return;
    }
    const total = m * 60 + s;
    setTimerSeconds(total);
    setRemaining(total);
    setTimerRunning(false);
    setCustomMin('');
    setCustomSec('');
  };

  const toggleTimer = () => {
    if (remaining === 0) {
      setRemaining(timerSeconds);
    }
    setTimerRunning((r) => !r);
  };

  const resetTimer = () => {
    setTimerRunning(false);
    setRemaining(timerSeconds);
  };

  const fmtTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  // Study mode
  const startStudy = () => {
    if (cards.length === 0) {
      notify('Add or generate flashcards first.', 'error');
      return;
    }
    setStudyIndex(0);
    setFlipped(false);
    setStudyMode(true);
  };

  const nextCard = () => {
    setFlipped(false);
    setStudyIndex((i) => (i + 1) % cards.length);
  };

  const prevCard = () => {
    setFlipped(false);
    setStudyIndex((i) => (i - 1 + cards.length) % cards.length);
  };

  // --- Study mode view ---
  if (studyMode && cards.length > 0) {
    const card = cards[studyIndex];
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold">Study Session</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Card {studyIndex + 1} of {cards.length} · Click card to flip
            </p>
          </div>
          <button onClick={() => setStudyMode(false)} className="btn-ghost">
            <X className="h-4 w-4" /> Exit Study
          </button>
        </div>

        {/* Timer in study mode */}
        <div className="card flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold ${remaining === 0 ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300' : 'bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300'}`}>
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-2xl font-bold tabular-nums">{fmtTime(remaining)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{timerRunning ? 'Running' : remaining === 0 ? 'Finished' : 'Paused'}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={toggleTimer} className="btn-outline px-3 py-2 text-sm">
              {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timerRunning ? 'Pause' : 'Start'}
            </button>
            <button onClick={resetTimer} className="btn-ghost p-2">
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Flashcard with 3D flip */}
        <div className="flex flex-col items-center">
          <div
            className="group h-80 w-full max-w-2xl cursor-pointer [perspective:1200px]"
            onClick={() => setFlipped(!flipped)}
          >
            <motion.div
              className="relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d]"
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.5 }}
            >
              {/* Front */}
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg [backface-visibility:hidden] dark:border-slate-700 dark:bg-slate-900">
                <span className="absolute left-4 top-4 rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                  Question
                </span>
                <p className="font-display text-xl font-bold">{card.front}</p>
                <p className="absolute bottom-4 text-xs text-slate-400">Click to flip</p>
              </div>
              {/* Back */}
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-brand-300 bg-gradient-to-br from-brand-50 to-violet-50 p-8 text-center shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)] dark:border-brand-700 dark:from-slate-900 dark:to-slate-800">
                <span className="absolute left-4 top-4 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
                  Answer
                </span>
                <p className="font-display text-xl font-bold">{card.back}</p>
                <p className="absolute bottom-4 text-xs text-slate-400">Click to flip back</p>
              </div>
            </motion.div>
          </div>

          {/* Status buttons */}
          <div className="mt-6 flex items-center gap-3">
            <button
              onClick={() => setStatus(card.id, 'needs-review')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${card.status === 'needs-review' ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30' : 'border border-slate-200 text-slate-600 hover:border-amber-300 dark:border-slate-700 dark:text-slate-300'}`}
            >
              <RotateCw className="h-4 w-4" /> Needs Review
            </button>
            <button
              onClick={() => setStatus(card.id, 'mastered')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${card.status === 'mastered' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30' : 'border border-slate-200 text-slate-600 hover:border-emerald-300 dark:border-slate-700 dark:text-slate-300'}`}
            >
              <CheckCircle2 className="h-4 w-4" /> Mastered
            </button>
          </div>

          {/* Nav */}
          <div className="mt-4 flex items-center gap-2">
            <button onClick={prevCard} className="btn-ghost p-2">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-500">{studyIndex + 1} / {cards.length}</span>
            <button onClick={nextCard} className="btn-ghost p-2">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Main hub view ---
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Flashcards</h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Upload your study notes to generate flashcards, or create custom cards manually.
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          <Plus className="h-4 w-4" /> Create Card
        </button>
      </div>

      {/* Notes upload area */}
      <div className="card p-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-500 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <h3 className="font-display text-base font-bold">Generate from Notes</h3>
        </div>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Upload your topic notes, slides, or study guide to generate custom flashcards.
        </p>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${
            dragOver
              ? 'border-brand-400 bg-brand-50 dark:bg-brand-900/20'
              : 'border-slate-300 hover:border-brand-300 dark:border-slate-700 dark:hover:border-brand-600'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.docx,text/plain"
            onChange={handleFileInput}
            className="hidden"
          />
          {parsing ? (
            <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
          ) : uploadedFile ? (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
                <FileText className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold">{uploadedFile.name}</p>
              <p className="text-xs text-slate-400">{formatFileSize(uploadedFile.size)} · Click to replace</p>
            </>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800">
                <Upload className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold">Drop your file here or click to browse</p>
              <p className="text-xs text-slate-400">PDF, TXT, or DOCX</p>
            </>
          )}
        </div>

        {/* Pasted text area */}
        <div className="mt-4">
          <label className="label">Or paste your notes directly</label>
          <textarea
            value={notesText}
            onChange={(e) => {
              setNotesText(e.target.value);
              if (e.target.value && uploadedFile) setUploadedFile(null);
            }}
            rows={5}
            placeholder="Paste your topic notes, slide content, or study guide text here..."
            className="input resize-y text-sm"
          />
        </div>

        {/* Action row */}
        {(notesText || uploadedFile) && (
          <div className="mt-4 flex items-center justify-between">
            <button onClick={clearNotes} className="btn-ghost text-xs text-slate-500">
              <X className="h-3.5 w-3.5" /> Clear
            </button>
            <button onClick={generateCards} disabled={generating} className="btn-primary">
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {generating ? 'Generating…' : 'Generate Flashcards'}
            </button>
          </div>
        )}
      </div>

      {/* Stats */}
      {cards.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="card p-4 text-center">
            <p className="font-display text-2xl font-bold text-slate-800 dark:text-white">{stats.total}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Total Cards</p>
          </div>
          <div className="card p-4 text-center">
            <p className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.mastered}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Mastered</p>
          </div>
          <div className="card p-4 text-center">
            <p className="font-display text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.review}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Needs Review</p>
          </div>
          <div className="card p-4 text-center">
            <p className="font-display text-2xl font-bold text-slate-500 dark:text-slate-300">{stats.fresh}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">New</p>
          </div>
        </div>
      )}

      {/* Study timer */}
      <div className="card p-5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-500 text-white">
            <Clock className="h-4 w-4" />
          </div>
          <h3 className="font-display text-base font-bold">Study Timer</h3>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {TIMER_PRESETS.map((m) => (
            <button
              key={m}
              onClick={() => setTimer(m)}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                timerSeconds === m * 60
                  ? 'bg-brand-500 text-white shadow'
                  : 'border border-slate-200 text-slate-600 hover:border-brand-300 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {m} min
            </button>
          ))}
        </div>
        {/* Custom time */}
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Custom:</span>
          <input
            type="number"
            min="0"
            max="99"
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value)}
            placeholder="MM"
            className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-brand-400 dark:border-slate-700 dark:bg-slate-800"
          />
          <span className="text-sm text-slate-400">:</span>
          <input
            type="number"
            min="0"
            max="59"
            value={customSec}
            onChange={(e) => setCustomSec(e.target.value)}
            placeholder="SS"
            className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-brand-400 dark:border-slate-700 dark:bg-slate-800"
          />
          <button onClick={applyCustomTime} className="btn-ghost px-3 py-1.5 text-sm">
            Set
          </button>
        </div>
        {/* Timer display */}
        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <p className={`font-display text-3xl font-bold tabular-nums ${remaining === 0 ? 'text-rose-500' : 'text-brand-600 dark:text-brand-400'}`}>
              {fmtTime(remaining)}
            </p>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {timerRunning ? 'Running' : remaining === 0 ? 'Finished' : 'Paused'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={toggleTimer} className="btn-outline px-3 py-2 text-sm">
              {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timerRunning ? 'Pause' : 'Start'}
            </button>
            <button onClick={resetTimer} className="btn-ghost p-2">
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Create form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="card overflow-hidden p-5"
          >
            <h3 className="font-display text-base font-bold">Create Custom Flashcard</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Front (Question)</label>
                <textarea
                  value={front}
                  onChange={(e) => setFront(e.target.value)}
                  rows={4}
                  placeholder="e.g. What is the capital of France?"
                  className="input resize-y text-sm"
                />
              </div>
              <div>
                <label className="label">Back (Answer)</label>
                <textarea
                  value={back}
                  onChange={(e) => setBack(e.target.value)}
                  rows={4}
                  placeholder="e.g. Paris"
                  className="input resize-y text-sm"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => { setShowForm(false); setFront(''); setBack(''); }} className="btn-ghost">
                Cancel
              </button>
              <button onClick={addCard} className="btn-primary">
                <Plus className="h-4 w-4" /> Add Card
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Card grid */}
      {cards.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card, idx) => {
            const SM = STATUS_META[card.status];
            const SIcon = SM.icon;
            return (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                className="card group relative p-5"
              >
                <div className="flex items-start justify-between">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${SM.style}`}>
                    <SIcon className="h-2.5 w-2.5" /> {SM.label}
                  </span>
                  <button
                    onClick={() => removeCard(card.id)}
                    className="text-slate-300 opacity-0 transition hover:text-rose-500 group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-3 font-semibold text-sm">{card.front}</p>
                <div className="my-3 border-t border-slate-100 dark:border-slate-800" />
                <p className="text-sm text-slate-500 dark:text-slate-400">{card.back}</p>
                <div className="mt-4 flex items-center gap-1.5">
                  {(['new', 'needs-review', 'mastered'] as FlashcardStatus[]).map((st) => {
                    const M = STATUS_META[st];
                    const MIcon = M.icon;
                    return (
                      <button
                        key={st}
                        onClick={() => setStatus(card.id, st)}
                        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                          card.status === st ? M.style : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title={M.label}
                      >
                        <MIcon className="h-2.5 w-2.5" /> {M.label}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
            <Layers className="h-6 w-6" />
          </div>
          <p className="mt-4 font-semibold">No flashcards yet</p>
          <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
            Upload your topic notes above to generate cards, or create custom ones to start studying.
          </p>
          <div className="mt-5">
            <button onClick={() => setShowForm(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> Create Card
            </button>
          </div>
        </div>
      )}

      {/* Start study session button */}
      {cards.length > 0 && (
        <div className="flex justify-center">
          <button onClick={startStudy} className="btn-primary flex items-center gap-2">
            <Layers className="h-4 w-4" /> Start Study Session
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Generate flashcards from study notes by extracting key terms, definitions,
 * Q&A pairs, and topic-based questions. Works on notes/slides/study guides
 * rather than syllabus calendar data.
 */
function generateFlashcardsFromText(text: string): FlashcardType[] {
  const cards: FlashcardType[] = [];
  const seen = new Set<string>();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 8);

  // Pattern 1: "Term: Definition" or "Term - Definition"
  for (const line of lines) {
    if (cards.length >= 25) break;
    const colonMatch = line.match(/^([^:]{3,80}):\s+(.{10,250})$/);
    if (colonMatch) {
      const front = colonMatch[1].trim();
      const back = colonMatch[2].trim();
      const key = front.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        cards.push({ id: makeId(), front, back, status: 'new', createdAt: Date.now() });
      }
      continue;
    }
    const dashMatch = line.match(/^([^–—-]{3,80})\s+[–—-]\s+(.{10,250})$/);
    if (dashMatch) {
      const front = dashMatch[1].trim();
      const back = dashMatch[2].trim();
      const key = front.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        cards.push({ id: makeId(), front, back, status: 'new', createdAt: Date.now() });
      }
    }
  }

  // Pattern 2: Lines containing "is" / "are" as definition
  for (const line of lines) {
    if (cards.length >= 25) break;
    const defMatch = line.match(/^([^.\n]{5,60})\s+(?:is|are)\s+([^.]{10,200})/i);
    if (defMatch) {
      const term = defMatch[1].trim();
      const front = `What ${term}?`;
      const key = front.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        cards.push({ id: makeId(), front, back: defMatch[2].trim(), status: 'new', createdAt: Date.now() });
      }
    }
  }

  // Pattern 3: Q&A pairs — lines starting with Q: or A: or Question:/Answer:
  for (let i = 0; i < lines.length - 1; i++) {
    if (cards.length >= 25) break;
    const qMatch = lines[i].match(/^(?:Q|Question)[:.)]?\s+(.+)$/i);
    if (qMatch) {
      const aMatch = lines[i + 1].match(/^(?:A|Answer)[:.)]?\s+(.+)$/i);
      if (aMatch) {
        const front = qMatch[1].trim();
        const key = front.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          cards.push({ id: makeId(), front, back: aMatch[1].trim(), status: 'new', createdAt: Date.now() });
        }
      }
    }
  }

  // Pattern 4: Bullet-point topics → "What is X?" cards
  for (const line of lines) {
    if (cards.length >= 25) break;
    const bulletMatch = line.match(/^[•\-*\u2022]\s+(.{5,120})$/);
    if (bulletMatch) {
      const topic = bulletMatch[1].trim().replace(/[.]+$/, '');
      const front = `What is ${topic}?`;
      const key = front.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        cards.push({ id: makeId(), front, back: topic, status: 'new', createdAt: Date.now() });
      }
    }
  }

  // Pattern 5: Sentence-based cards — split longer paragraphs into Q&A
  if (cards.length < 5) {
    const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.length > 30 && s.length < 200);
    for (const sentence of sentences) {
      if (cards.length >= 15) break;
      const keyMatch = sentence.match(/^([^,.\n]{5,50})\s+(?:is|are|was|were|refers to|means|describes)\s+(.+)/i);
      if (keyMatch) {
        const term = keyMatch[1].trim();
        const front = `What ${term}?`;
        const k = front.toLowerCase();
        if (!seen.has(k)) {
          seen.add(k);
          cards.push({ id: makeId(), front, back: sentence.trim(), status: 'new', createdAt: Date.now() });
        }
      }
    }
  }

  return cards.slice(0, 25);
}
