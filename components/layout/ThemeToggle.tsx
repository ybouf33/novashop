'use client';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useLocale } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const { locale } = useLocale();
  const dark = theme === 'dark';
  const label = locale === 'ar' ? (dark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن') : locale === 'fr' ? (dark ? 'Activer le thème clair' : 'Activer le thème sombre') : (dark ? 'Switch to light mode' : 'Switch to dark mode');
  return <button type="button" onClick={toggle} aria-label={label} title={label} aria-pressed={dark} className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-500', className)}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button>;
}
