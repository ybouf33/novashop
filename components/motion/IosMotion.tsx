'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export const IOS_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 32,
  mass: 0.88,
};

export const IOS_SPRING_SOFT = {
  type: 'spring' as const,
  stiffness: 250,
  damping: 28,
  mass: 0.95,
};

export const IOS_SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 450,
  damping: 30,
};

export const IOS_EASE = [0.22, 1, 0.36, 1] as const;

export function IosMotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Smooth spring-driven scroll progress indicator across the top edge. */
export function IosScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2.5px] origin-left rtl:origin-right bg-gradient-to-r from-purple-600 via-fuchsia-500 to-indigo-500 shadow-[0_0_8px_rgba(124,58,237,0.45)]"
    />
  );
}

/** Floating glassmorphic iOS scroll-to-top pill button. */
export function IosScrollToTop() {
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setVisible(latest > 420);
  });

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          initial={{ opacity: 0, scale: 0.75, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.75, y: 18 }}
          transition={IOS_SPRING}
          whileHover={{ scale: 1.08, y: -2 }}
          whileTap={{ scale: 0.9 }}
          className="fixed bottom-20 end-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/80 bg-white/85 text-slate-800 shadow-lg shadow-slate-900/10 backdrop-blur-xl transition-colors hover:border-purple-300 hover:text-purple-600 lg:bottom-6 lg:end-6"
        >
          <ArrowUp className="h-4.5 w-4.5 stroke-[2.4]" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/** Smooth iOS viewport scroll-reveal container. */
export function IosReveal({
  children,
  className,
  delay = 0,
  y = 20,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ ...IOS_SPRING_SOFT, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const staggerContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
};

const staggerItemVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.975 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: IOS_SPRING_SOFT,
  },
};

export function IosStaggerGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function IosStaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={staggerItemVariants} className={className}>
      {children}
    </motion.div>
  );
}

/** Subtle iOS view push/fade transition keyed by route pathname. */
export function IosPageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname() ?? '';
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <motion.div
      key={pathname}
      initial={mounted ? { opacity: 0, y: 10, scale: 0.994 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={IOS_SPRING_SOFT}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Scroll-linked depth parallax wrapper for hero artwork & mockups. */
export function IosParallax({
  children,
  className,
  offset = 18,
}: {
  children: React.ReactNode;
  className?: string;
  offset?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const rawY = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const y = useSpring(rawY, { stiffness: 200, damping: 30 });

  return (
    <div ref={ref} className={cn('will-change-transform', className)}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
}
