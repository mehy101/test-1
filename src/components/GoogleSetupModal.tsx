import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ExternalLink, Check, CalendarPlus } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  clientId: string;
  onSave: (clientId: string) => void;
}

export function GoogleSetupModal({ open, onClose, clientId, onSave }: Props) {
  const [cid, setCid] = useState(clientId);

  const handleSave = () => {
    onSave(cid.trim());
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="card relative z-10 w-full max-w-lg p-6 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-500 text-white">
                  <CalendarPlus className="h-4.5 w-4.5" />
                </div>
                <h2 className="font-display text-lg font-bold">Connect Google Calendar</h2>
              </div>
              <button onClick={onClose} className="btn-ghost p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
              To sync events to Google Calendar, you need to create a free Google OAuth Client ID. This is a one-time setup that takes about 3 minutes.
            </p>

            <div className="mt-5 space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-sm font-semibold">Step 1 — Open Google Cloud Console</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Go to the Google Cloud Console and create a new project (or pick an existing one).
                </p>
                <a
                  href="https://console.cloud.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
                >
                  Open Google Cloud Console
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-sm font-semibold">Step 2 — Enable the Calendar API</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  In the sidebar, go to <span className="font-medium">APIs &amp; Services → Library</span>, search for <span className="font-medium">Google Calendar API</span>, and click <span className="font-medium">Enable</span>.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-sm font-semibold">Step 3 — Configure the OAuth consent screen</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Go to <span className="font-medium">APIs &amp; Services → OAuth consent screen</span>. Choose <span className="font-medium">External</span>, fill in the app name and your email, then add yourself as a test user.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-sm font-semibold">Step 4 — Create an OAuth Client ID</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Go to <span className="font-medium">Credentials → Create Credentials → OAuth client ID</span>. Choose <span className="font-medium">Web application</span>. Add this URL to <span className="font-medium">Authorized JavaScript origins</span>:
                </p>
                <code className="mt-2 block rounded-lg bg-slate-900 px-3 py-2 text-xs text-emerald-300 break-all">
                  {window.location.origin}
                </code>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Copy the Client ID and paste it below.
                </p>
              </div>
            </div>

            <div className="mt-5">
              <label className="label">OAuth Client ID</label>
              <input
                type="text"
                value={cid}
                onChange={(e) => setCid(e.target.value)}
                placeholder="xxxxxx.apps.googleusercontent.com"
                className="input"
              />
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button onClick={onClose} className="btn-ghost">Cancel</button>
              <button onClick={handleSave} className="btn-primary">
                <Check className="h-4 w-4" />
                Save & Connect
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
