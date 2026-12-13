import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../../lib/context';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function nextDayOfWeek(targetDow: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const diff = (targetDow + 7 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + diff);
  return d;
}

export function CustomDatePicker({
  value,
  onChange,
  isDateDisabled,
  ariaLabel = 'Datum wählen',
  className = '',
}: {
  value: string;
  onChange: (isoDate: string) => void;
  isDateDisabled?: (date: Date) => boolean;
  ariaLabel?: string;
  className?: string;
}) {
  const { locale } = useApp();
  const [open, setOpen] = useState(false);
  const selectedDate = parseIsoDate(value);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean } | null>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIso = toIsoDate(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const updatePos = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popW = 288;
    const popH = 330;
    const openUp = window.innerHeight - rect.bottom < popH && rect.top > popH;
    const left = Math.max(8, Math.min(window.innerWidth - popW - 8, rect.left));
    setCoords({ top: openUp ? rect.top - 6 : rect.bottom + 6, left, openUp });
  };

  useLayoutEffect(() => {
    if (!open) return;
    const d = parseIsoDate(value);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    updatePos();
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', updatePos);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updatePos);
    };
  }, [open]);

  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: Array<{ date: Date; inMonth: boolean }> = [];
  for (let i = startOffset - 1; i >= 0; i--) {
    cells.push({ date: new Date(viewYear, viewMonth, -i), inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(viewYear, viewMonth, d), inMonth: true });
  }
  while (cells.length < 42) {
    const nextIdx = cells.length - (startOffset + daysInMonth) + 1;
    cells.push({ date: new Date(viewYear, viewMonth + 1, nextIdx), inMonth: false });
  }

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });

  const formattedValue = selectedDate.toLocaleDateString(locale, {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  const pick = (d: Date) => {
    onChange(toIsoDate(d));
    setOpen(false);
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        className="w-full h-10 px-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/[0.1] hover:border-violet-500/45 text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer"
      >
        <span className="truncate">{formattedValue}</span>
        <Calendar className="w-3.5 h-3.5 text-violet-400 shrink-0" />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={popRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
            }}
            className="z-[9999] w-72 rounded-2xl bg-white/98 dark:bg-[#10101C]/98 backdrop-blur-2xl border border-black/10 dark:border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.65)] p-3 space-y-2.5 text-zinc-900 dark:text-white"
          >
            {/* Quick Nightlife Date Shortcuts */}
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: 'Heute', d: today },
                { label: 'Morgen', d: tomorrow },
                { label: 'Fr', d: nextDayOfWeek(5) },
                { label: 'Sa', d: nextDayOfWeek(6) },
              ].map((q) => {
                const iso = toIsoDate(q.d);
                const disabled = Boolean(isDateDisabled?.(q.d));
                return (
                  <button
                    key={q.label}
                    type="button"
                    disabled={disabled}
                    onClick={() => !disabled && pick(q.d)}
                    className={`py-1 rounded-lg text-[10px] font-bold transition-colors ${
                      disabled
                        ? 'opacity-30 cursor-not-allowed bg-black/[0.03] dark:bg-white/[0.04] text-zinc-500'
                        : value === iso
                          ? 'bg-violet-600 text-white cursor-pointer'
                          : 'bg-black/[0.04] dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 hover:bg-violet-500/20 cursor-pointer'
                    }`}
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>

            {/* Month Nav */}
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 0) {
                    setViewMonth(11);
                    setViewYear((y) => y - 1);
                  } else {
                    setViewMonth((m) => m - 1);
                  }
                }}
                className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold capitalize">{monthTitle}</span>
              <button
                type="button"
                onClick={() => {
                  if (viewMonth === 11) {
                    setViewMonth(0);
                    setViewYear((y) => y + 1);
                  } else {
                    setViewMonth((m) => m + 1);
                  }
                }}
                className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekdays */}
            <div className="grid grid-cols-7 text-center text-[10px] font-bold text-zinc-500">
              {weekdays.map((w) => (
                <span key={w} className="py-0.5">
                  {w}
                </span>
              ))}
            </div>

            {/* Days */}
            <div className="grid grid-cols-7 gap-0.5">
              {cells.map(({ date, inMonth }) => {
                const iso = toIsoDate(date);
                const isSelected = iso === value;
                const isToday = iso === todayIso;
                const isPast = date < today;
                const isClosed = Boolean(isDateDisabled?.(date));
                const isDisabled = isPast || isClosed;
                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => !isDisabled && pick(date)}
                    title={isClosed && !isPast ? 'Ruhetag / Geschlossen' : undefined}
                    className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                      isDisabled
                        ? 'opacity-25 cursor-not-allowed line-through'
                        : isSelected
                          ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30 cursor-pointer'
                          : isToday
                            ? 'border border-violet-500/60 text-violet-400 hover:bg-violet-500/15 cursor-pointer'
                            : inMonth
                              ? 'text-zinc-800 dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer'
                              : 'text-zinc-400/50 hover:bg-white/5 cursor-pointer'
                    }`}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
