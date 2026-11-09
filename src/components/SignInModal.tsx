import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

interface SignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string | null;
  onSignIn: (email: string) => void;
  onSignOut: () => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  isOpen,
  onClose,
  userEmail,
  onSignIn,
  onSignOut,
}) => {
  const [emailInput, setEmailInput] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    onSignIn(trimmed);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 330, damping: 29, mass: 0.8 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-[#0E1015] border-t sm:border border-white/[0.09] rounded-t-3xl sm:rounded-2xl p-6 md:p-8 pb-safe relative shadow-[0_-20px_80px_rgba(0,0,0,0.85)]"
          >
            <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto mb-4 sm:hidden" />
            <button
              onClick={onClose}
              className="absolute top-5 right-5 w-11 h-11 rounded-full border border-white/10 hover:border-white/30 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-xs font-mono-tabular uppercase tracking-widest text-[#E5A93C]">
              NOCTURN · PRIVATE ROOM PASS
            </div>

            {userEmail ? (
              <div className="mt-4">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F3EF]">
                  Host Profile Active
                </h2>
                <p className="text-zinc-400 text-sm mt-2 leading-relaxed">
                  Signed in as <span className="text-[#F5F3EF] font-medium">{userEmail}</span>. Your custom room profiles, hook transitions, and skipped tracks are synced.
                </p>
                <div className="mt-6 flex gap-3">
                  <button
                    onClick={() => {
                      onSignOut();
                      onClose();
                    }}
                    className="px-5 py-2.5 rounded-xl border border-white/15 text-zinc-300 hover:text-white hover:border-white/30 text-sm font-medium transition-colors cursor-pointer"
                  >
                    Sign Out
                  </button>
                  <button
                    onClick={onClose}
                    className="flex-1 py-2.5 rounded-xl bg-[#E5A93C] text-[#070709] text-sm font-semibold hover:brightness-105 transition-all cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F3EF]">
                  Save Your Room Sets
                </h2>
                <p className="text-zinc-400 text-sm mt-2 leading-relaxed">
                  Sign in to save your curated sets, preferred languages, and custom hook edits across sessions.
                </p>

                <div className="mt-6">
                  <label className="block text-xs font-mono-tabular uppercase tracking-wider text-zinc-400 mb-2">
                    Host Email Address
                  </label>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="curator@nocturn.club"
                    className="w-full bg-[#070709] border border-white/15 rounded-xl px-4 py-3 text-sm text-[#F5F3EF] placeholder:text-zinc-600 focus:outline-none focus:border-[#E5A93C] transition-colors"
                    autoFocus
                  />
                  {error && <p className="text-amber-400 text-xs mt-2">{error}</p>}
                </div>

                <button
                  type="submit"
                  className="mt-6 w-full py-3 rounded-xl bg-[#E5A93C] text-[#070709] text-sm font-semibold uppercase tracking-wider hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                >
                  Save Host Pass
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
