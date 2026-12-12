import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

export function CustomSelect({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
  buttonClassName = '',
  menuAlign = 'left',
  size = 'md',
  variant = 'surface',
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  className?: string;
  buttonClassName?: string;
  menuAlign?: 'left' | 'right';
  size?: 'sm' | 'md';
  variant?: 'surface' | 'pill' | 'ghost' | 'accent';
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; minWidth: number; openUp: boolean } | null>(null);

  const selected = options.find((o) => o.value === value) || options[0];

  const updatePosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estimatedHeight = Math.min(264, options.length * 36 + 16);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const menuWidth = Math.max(rect.width, 160);
    const rawLeft = menuAlign === 'right' ? rect.right - menuWidth : rect.left;
    const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rawLeft));
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      minWidth: rect.width,
      openUp,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, options.length, menuAlign]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      updatePosition();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open]);

  const variantCls =
    variant === 'ghost'
      ? 'bg-transparent border-transparent text-zinc-900 dark:text-zinc-100 hover:bg-black/5 dark:hover:bg-white/5'
      : variant === 'accent'
        ? 'bg-violet-500/12 border border-violet-500/30 text-violet-600 dark:text-violet-300 hover:border-violet-400'
        : variant === 'pill'
          ? 'bg-white dark:bg-[#10101A] border border-black/10 dark:border-white/12 hover:border-violet-500/45 rounded-full'
          : 'bg-white dark:bg-[#0E0E18] border border-black/10 dark:border-white/10 hover:border-violet-500/45 rounded-xl';

  const sizeCls =
    size === 'sm'
      ? 'px-2.5 py-1.5 text-xs gap-1.5'
      : 'px-3.5 py-2 text-xs font-bold gap-2';

  const shapeCls = variant === 'pill' ? 'rounded-full' : 'rounded-xl';

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`w-full inline-flex items-center justify-between font-bold transition-all cursor-pointer select-none ${shapeCls} ${variantCls} ${sizeCls} ${buttonClassName}`}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 opacity-65 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-violet-400 opacity-100' : ''
          }`}
        />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              minWidth: Math.max(coords.minWidth, 160),
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
            }}
            className="z-[9999] max-w-[280px] max-h-64 overflow-y-auto rounded-2xl bg-white/98 dark:bg-[#10101C]/98 backdrop-blur-2xl border border-black/10 dark:border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.55)] p-1.5 space-y-0.5"
          >
            {options.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-violet-500/18 text-violet-600 dark:text-violet-300 font-bold'
                      : 'text-zinc-700 dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-violet-400 shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
