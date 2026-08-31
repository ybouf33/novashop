'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, Sparkles } from 'lucide-react';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useT } from '@/context/LocaleContext';

/**
 * A beautiful full-screen loading overlay for login and logout transitions.
 *
 * It uses a backdrop blur and a pulsing app identity to keep the transition
 * feeling premium and deliberate while the browser handles the heavy lifting
 * of re-rendering the app state.
 */
export function AuthTransitionOverlay() {
  const { isSigningIn, isSigningOut } = useCustomerAuth();
  const t = useT();

  const active = isSigningIn || isSigningOut;
  const messageKey = isSigningOut ? 'auth.signingOut' : 'auth.signingIn';

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/60 backdrop-blur-md"
        >
          <div className="flex flex-col items-center">
            {/* Pulsing App Logo Identity */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{
                scale: [0.95, 1.05, 0.95],
                opacity: 1
              }}
              transition={{
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                opacity: { duration: 0.4 }
              }}
              className="relative flex h-20 w-20 items-center justify-center rounded-[2rem] bg-gradient-to-br from-purple-600 to-indigo-700 shadow-2xl shadow-purple-200"
            >
              <span className="text-3xl font-black text-white italic">N</span>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-2 border-dashed border-white/20 rounded-[2rem]"
              />
              <Sparkles className="absolute -top-1 -right-1 h-5 w-5 text-amber-300 drop-shadow-sm" />
            </motion.div>

            {/* Localized Loading Text */}
            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="mt-8 flex flex-col items-center gap-3"
            >
              <span className="text-[15px] font-black tracking-tight text-slate-900">
                {t(messageKey as any)}
              </span>

              {/* Minimalist Progress Indicator */}
              <div className="flex items-center gap-1.5">
                 <motion.span
                   animate={{ opacity: [0.3, 1, 0.3] }}
                   transition={{ duration: 1.2, repeat: Infinity, delay: 0 }}
                   className="h-1.5 w-1.5 rounded-full bg-purple-600"
                 />
                 <motion.span
                   animate={{ opacity: [0.3, 1, 0.3] }}
                   transition={{ duration: 1.2, repeat: Infinity, delay: 0.2 }}
                   className="h-1.5 w-1.5 rounded-full bg-purple-600"
                 />
                 <motion.span
                   animate={{ opacity: [0.3, 1, 0.3] }}
                   transition={{ duration: 1.2, repeat: Infinity, delay: 0.4 }}
                   className="h-1.5 w-1.5 rounded-full bg-purple-600"
                 />
              </div>
            </motion.div>
          </div>

          {/* Decorative ambient blobs */}
          <div className="absolute top-1/4 left-1/4 -z-10 h-64 w-64 animate-pulse rounded-full bg-purple-100/50 blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 -z-10 h-64 w-64 animate-pulse rounded-full bg-indigo-100/50 blur-3xl" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
