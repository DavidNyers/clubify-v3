interface ClubifyLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  forceLightText?: boolean;
  subtitle?: string;
  animated?: boolean;
}

const SIZES = {
  sm: { box: 28, text: 'text-[16px]', gap: 'gap-2' },
  md: { box: 34, text: 'text-[19px] sm:text-[20px]', gap: 'gap-2.5' },
  lg: { box: 42, text: 'text-[24px]', gap: 'gap-3' },
};

/**
 * Clubify Brand Mark — Concept 4 (Crisp Rounded Folded-Ribbon C)
 * Non-overlapping vector geometry with a clean negative-space channel
 * so the rounded C and its folded royal-violet ribbon tip stay razor-sharp at 28px–120px.
 */
export function ClubifyLogo({
  size = 'md',
  showWordmark = true,
  forceLightText = false,
  subtitle,
  animated = true,
}: ClubifyLogoProps) {
  const s = SIZES[size];
  const primaryColor = forceLightText
    ? 'text-white'
    : 'text-zinc-950 dark:text-white transition-colors';

  return (
    <span className={`group/logo inline-flex items-center leading-none ${s.gap} select-none min-w-0`}>
      <svg
        width={s.box}
        height={s.box}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`block shrink-0 ${primaryColor}`}
        aria-hidden="true"
      >
        {/* Main Bold Rounded C (smooth circular bottom, stops cleanly before the violet ribbon cut) */}
        <path
          d="M35.2 13.8A15.2 15.2 0 1 0 27.6 38.8"
          stroke="currentColor"
          strokeWidth="8.2"
          strokeLinecap="butt"
        />

        {/* Sleek Detached Folded Ribbon Tail in Royal Violet — crisp negative-space gap, exact circular curve */}
        <path
          d="M32.4 36.6A15.2 15.2 0 0 0 38.2 29.4"
          stroke="#8B5CF6"
          strokeWidth="8.2"
          strokeLinecap="butt"
          className={`${animated ? 'clubify-ribbon-glint' : ''} transition-transform duration-300 ease-out group-hover/logo:translate-x-[1.2px] group-hover/logo:translate-y-[-1.2px]`}
        />
      </svg>

      {showWordmark && (
        <span className="min-w-0 flex flex-col justify-center">
          <span
            className={`font-display font-extrabold tracking-[0.06em] uppercase leading-none translate-y-[0.5px] ${s.text} ${primaryColor}`}
          >
            CLUBIFY
          </span>
          {subtitle && (
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 truncate mt-0.5">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/**
 * Branded Animated C Loading Indicator — traces the rounded C & pulses the violet ribbon tail.
 */
export function ClubifyLoader({
  size = 46,
  label,
  className = '',
}: {
  size?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label || 'Loading'}
      className={`flex flex-col items-center justify-center gap-3 py-12 ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-zinc-900 dark:text-white"
      >
        {/* Subtle static track */}
        <path
          d="M35.2 13.8A15.2 15.2 0 1 0 27.6 38.8"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="8.2"
          strokeLinecap="butt"
        />

        {/* Animated Drawing C Trace */}
        <path
          d="M35.2 13.8A15.2 15.2 0 1 0 27.6 38.8"
          stroke="currentColor"
          strokeWidth="8.2"
          strokeLinecap="butt"
          pathLength={100}
          className="clubify-loader-c"
        />

        {/* Animated Royal Violet Ribbon Segment */}
        <path
          d="M32.4 36.6A15.2 15.2 0 0 0 38.2 29.4"
          stroke="#8B5CF6"
          strokeWidth="8.2"
          strokeLinecap="butt"
          pathLength={100}
          className="clubify-loader-violet"
        />
      </svg>
      {label && <span className="text-xs font-medium text-zinc-500 tracking-wide">{label}</span>}
    </div>
  );
}
