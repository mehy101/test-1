import { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck2, Download, Loader2, CalendarOff, KeyRound } from 'lucide-react';
import type { ReminderMode, SyllabusEvent } from '@/types';
import { syncToGoogleCalendar, isGoogleConfigured, ensureToken } from '@/lib/googleCalendar';
import { downloadIcs } from '@/lib/ics';
import { useToast } from '@/components/ToastProvider';

interface Props {
  events: SyllabusEvent[];
  googleConnected: boolean;
  onRequireGoogle: () => void;
  onOpenSetup: () => void;
  reminderMode: ReminderMode;
}

export function ExportStep({ events, googleConnected, onRequireGoogle, onOpenSetup, reminderMode }: Props) {
  const { notify } = useToast();
  const [syncing, setSyncing] = useState(false);

  const selected = events.filter((e) => e.selected);

  const handleSync = async () => {
    if (!isGoogleConfigured()) {
      onOpenSetup();
      return;
    }
    if (selected.length === 0) { notify('Select at least one event to sync.', 'error'); return; }

    setSyncing(true);
    try {
      // Verify a valid token exists; if expired/missing, trigger refresh popup.
      await ensureToken();
      const { synced, failed } = await syncToGoogleCalendar(selected, reminderMode);
      if (failed === 0) notify(`Synced ${synced} event${synced === 1 ? '' : 's'} to Google Calendar.`, 'success');
      else if (synced > 0) notify(`Synced ${synced} event${synced === 1 ? '' : 's'}, ${failed} failed.`, 'error');
      else notify('Sync failed. Please check your Google connection and try again.', 'error');
    } catch (e) {
      const msg = (e as Error).message || '';
      if (msg.includes('popup was closed') || msg.includes('cancelled')) {
        notify('Google sign-in was cancelled. Click Connect to try again.', 'error');
      } else {
        notify(msg || 'Sync failed. Please try again.', 'error');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleIcs = () => {
    if (selected.length === 0) { notify('Select at least one event to download.', 'error'); return; }
    downloadIcs(selected);
    notify('Downloaded .ics file.', 'success');
  };

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card relative overflow-hidden p-6">
        <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-brand-500/10 blur-2xl" />
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-lg shadow-brand-500/30">
          <CalendarCheck2 className="h-6 w-6" />
        </div>
        <h3 className="mt-4 font-display text-lg font-bold">Sync to Google Calendar</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Push {selected.length} selected event{selected.length === 1 ? '' : 's'} directly to your primary calendar.
        </p>
        <button onClick={handleSync} disabled={syncing} className="btn-primary mt-5 w-full">
          {syncing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Syncing…
            </>
          ) : googleConnected ? (
            <>
              <CalendarCheck2 className="h-4 w-4" /> Sync {selected.length} Event{selected.length === 1 ? '' : 's'}
            </>
          ) : (
            <>
              <CalendarOff className="h-4 w-4" /> Connect Google to Sync
            </>
          )}
        </button>
        {!isGoogleConfigured() && (
          <button onClick={onOpenSetup} className="mt-3 flex w-full items-center justify-center gap-1.5 text-xs font-medium text-amber-600 hover:underline dark:text-amber-400">
            <KeyRound className="h-3.5 w-3.5" />
            Set up Google Calendar credentials (one-time, 3 min)
          </button>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="card relative overflow-hidden p-6">
        <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30">
          <Download className="h-6 w-6" />
        </div>
        <h3 className="mt-4 font-display text-lg font-bold">Download .ics File</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Export {selected.length} event{selected.length === 1 ? '' : 's'} as a calendar file you can import anywhere.
        </p>
        <button onClick={handleIcs} className="btn-outline mt-5 w-full">
          <Download className="h-4 w-4" /> Download .ics
        </button>
      </motion.div>
    </div>
  );
}
