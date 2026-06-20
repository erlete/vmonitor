import {
  SortAscIcon,
  SortDescIcon,
  SortNoneIcon,
  VIRUS_PATH,
  VIRUS_VIEWBOX,
} from '@/components/icons';
import clsx from 'clsx';
import type { CSSProperties, ReactNode } from 'react';

/* ============================================================
   Foundry primitives - the design language as components.
   Pure/presentational (no hooks) so they work in server or
   client components alike.
   ============================================================ */

/** Diagonal black/amber caution stripe. Restrained: header + critical only. */
export function CautionRule({ className }: { className?: string }) {
  return (
    <div
      className={clsx('fd-caution', className)}
      aria-hidden
    />
  );
}

/** Bordered, flat, near-square panel with the stamped hard-offset shadow. */
export function Panel({
  children,
  className,
  elevated,
  style,
}: {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      className={clsx('fd-card', elevated && 'fd-card--elevated', className)}
      style={style}
    >
      {children}
    </div>
  );
}

/** Uppercase, letter-spaced mono section label (optionally `//`-prefixed). */
export function SectionLabel({
  children,
  marker,
  className,
}: {
  children: ReactNode;
  marker?: boolean;
  className?: string;
}) {
  return (
    <div className={clsx('fd-label', className)}>
      {marker ? <span className="opacity-50">{'// '}</span> : null}
      {children}
    </div>
  );
}

function tint(color: string, pct = 10): string {
  return `color-mix(in srgb, ${color} ${pct}%, transparent)`;
}

/** Square bordered tag. `caps`/`dot`/`tinted` tune the variant. */
export function Tag({
  children,
  color = 'var(--fd-ink)',
  tinted = true,
  dot = true,
  caps = true,
  dashed = false,
  className,
  style,
  title,
}: {
  children: ReactNode;
  color?: string;
  tinted?: boolean;
  dot?: boolean;
  caps?: boolean;
  dashed?: boolean;
  className?: string;
  style?: CSSProperties;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={clsx('fd-tag', !dot && 'fd-tag--nodot', className)}
      style={{
        color,
        backgroundColor: tinted ? tint(color) : 'transparent',
        borderStyle: dashed ? 'dashed' : 'solid',
        textTransform: caps ? 'uppercase' : 'none',
        ...style,
      }}
    >
      {children}
    </span>
  );
}

const SEVERITY_NONE = { color: 'var(--fd-none)', label: 'none' };
const SEVERITY: Record<string, { color: string; label: string }> = {
  critical: { color: 'var(--fd-crit)', label: 'critical' },
  high: { color: 'var(--fd-high)', label: 'high' },
  medium: { color: 'var(--fd-med)', label: 'medium' },
  low: { color: 'var(--fd-low)', label: 'low' },
  none: SEVERITY_NONE,
};

export function SeverityTag({ severity }: { severity: string }) {
  const s = SEVERITY[severity] ?? SEVERITY_NONE;
  return <Tag color={s.color}>{s.label}</Tag>;
}

/** Ecosystem tag - neutral ink, case preserved (npm / PyPI / Go). */
export function EcosystemTag({ ecosystem }: { ecosystem: string }) {
  return (
    <Tag
      color="var(--fd-ink)"
      tinted={false}
      dot={false}
      caps={false}
    >
      {ecosystem}
    </Tag>
  );
}

/**
 * Reachability facet. `reachable` reads as solid amber attention; `unreachable`
 * deliberately recedes (muted + dashed); `unknown` is a quiet outline.
 */
export function ReachabilityTag({ reachability }: { reachability: string }) {
  if (reachability === 'function_reachable') {
    return (
      <span
        className="fd-tag"
        style={{
          color: 'var(--fd-haz-ink)',
          backgroundColor: 'var(--fd-haz)',
          borderColor: 'var(--fd-haz-ink)',
        }}
      >
        reachable
      </span>
    );
  }
  if (reachability === 'package_reachable') {
    return (
      <Tag
        color="var(--fd-haz-ink)"
        tinted={false}
      >
        pkg&nbsp;reachable
      </Tag>
    );
  }
  if (reachability === 'unreachable') {
    return (
      <Tag
        color="var(--fd-none)"
        tinted={false}
        dot={false}
        dashed
      >
        unreachable
      </Tag>
    );
  }
  return (
    <Tag
      color="var(--fd-muted)"
      tinted={false}
    >
      unknown
    </Tag>
  );
}

/**
 * Occlusive full-viewport status screen (error / not-found). Big centered icon,
 * a large mono status code, title, message, a hazard rule, and optional actions.
 * Fixed inset-0 so it covers the whole app (including the navbar). Pure
 * presentational - the caller supplies the icon and actions, so it works in both
 * server (not-found) and client (error / global-error) components.
 */
export function StatusScreen({
  icon,
  code,
  title,
  message,
  actions,
}: {
  icon?: ReactNode;
  code?: ReactNode;
  title: ReactNode;
  message?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--fd-concrete)] px-5">
      <div className="w-full max-w-md text-center">
        {icon ? <div className="flex justify-center mb-7">{icon}</div> : null}
        {code ? (
          <div className="fd-mono text-6xl font-extrabold tracking-tight leading-none">
            {code}
          </div>
        ) : null}
        <h1 className="text-xl font-semibold mt-3">{title}</h1>
        {message ? (
          <p className="text-[var(--fd-muted)] text-sm mt-1.5">{message}</p>
        ) : null}
        {actions ? (
          <>
            <CautionRule className="mt-7 mb-6" />
            <div className="flex items-center justify-center gap-6">
              {actions}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Shared action style for status-screen links/buttons (mono, amber underline). */
export const statusActionClass =
  'fd-mono text-xs uppercase tracking-wider inline-block pb-1 border-b-2 border-[var(--fd-haz)] transition-colors hover:text-[var(--fd-haz)]';

/**
 * Animated brand loader: the amber virus glyph drawn as a live stroke trace,
 * swept by a scanline that's slightly wider than the logo and fades in/out.
 * Keyframes (`ts-trace`/`ts-scan`) live in globals.css; the scanline's travel
 * distance is fed in per-size via the `--ts-travel` custom property. Pure SVG/CSS
 * so it works in server or client components.
 */
export function LogoLoader({
  size = 44,
  label = 'Loading',
  className,
}: {
  size?: number;
  /** Accessible name (visually hidden) - the loader is the only visible cue. */
  label?: string;
  className?: string;
}) {
  const travel = size - 3; // line is 3px tall; sweep from top edge to bottom edge
  const overhang = Math.round(size * 0.11); // extend past the glyph on both sides
  return (
    <span
      role="status"
      aria-label={label}
      className={clsx('relative inline-flex', className)}
      style={
        {
          width: size,
          height: size,
          '--ts-travel': `${travel}px`,
        } as CSSProperties
      }
    >
      <svg
        width={size}
        height={size}
        viewBox={VIRUS_VIEWBOX}
        aria-hidden="true"
      >
        <path
          d={VIRUS_PATH}
          fill="none"
          stroke="var(--fd-haz)"
          strokeWidth={7}
          strokeLinejoin="round"
          strokeLinecap="round"
          style={{
            strokeDasharray: 4000,
            animation: 'ts-trace 4s ease-in-out infinite',
          }}
        />
      </svg>
      <span
        aria-hidden
        className="pointer-events-none absolute top-0 h-[3px]"
        style={{
          left: -overhang,
          right: -overhang,
          background: 'var(--fd-haz)',
          boxShadow: '0 0 8px 1px var(--fd-haz)',
          animation: 'ts-scan 4s linear infinite',
        }}
      />
    </span>
  );
}

/** Full-page loading state - caution rule + the animated brand loader. */
export function PageLoading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="w-full max-w-7xl mx-auto px-5 pt-2">
      <CautionRule className="mb-6" />
      <div className="flex items-center justify-center py-20">
        <LogoLoader
          size={88}
          label={label}
        />
      </div>
    </div>
  );
}

/** Label/value pair - mono signage label over a value. */
export function Field({
  label,
  value,
  mono,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="fd-label">{label}</div>
      <div className={clsx('mt-0.5 font-semibold text-sm', mono && 'fd-mono')}>
        {value}
      </div>
    </div>
  );
}

/**
 * Underlined tab strip (mono uppercase, amber active rule). Presentational:
 * the parent owns the active key and selection handler.
 */
export function TabBar({
  items,
  active,
  onSelect,
  className,
}: {
  items: { key: string; label: ReactNode }[];
  active: string;
  onSelect: (key: string) => void;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        'flex gap-6 border-b-2 border-[var(--fd-hairline)]',
        className,
      )}
    >
      {items.map((it) => {
        const on = it.key === active;
        return (
          <button
            key={it.key}
            type="button"
            onClick={() => onSelect(it.key)}
            className={clsx(
              // px-2 lets the active underline (border-b-2) extend slightly
              // past the label text on both sides.
              'fd-mono text-xs uppercase tracking-wider px-2 pb-2 -mb-0.5 border-b-2 transition-colors',
              on
                ? 'text-[var(--fd-ink)] border-[var(--fd-haz)] font-semibold'
                : 'text-[var(--fd-muted)] border-transparent hover:text-[var(--fd-ink)]',
            )}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/** Horizontal breakdown bar: label · track · value. */
export function Bar({
  name,
  value,
  max,
  amber,
}: {
  name: string;
  value: number;
  max: number;
  amber?: boolean;
}) {
  const pct = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div className="grid grid-cols-[96px_1fr_64px] items-center gap-3 my-2">
      <span
        className="fd-mono text-xs truncate"
        title={name}
      >
        {name}
      </span>
      <span className="fd-track">
        <span
          className={clsx('fd-fill', amber && 'fd-fill--amber')}
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="fd-mono text-xs text-right text-[var(--fd-muted)]">
        {value.toLocaleString()}
      </span>
    </div>
  );
}

/**
 * Sortable column header: a mono signage label that cycles ascending →
 * descending → (cleared, reverting to the table default) on click. The active
 * column shows ▲/▼; inactive sortable columns show a quiet ↕. Presentational -
 * the parent owns the sort state and the click handler (see `useTableSort`).
 */
export function SortHeader({
  children,
  sortKey,
  activeKey,
  dir,
  onSort,
  align = 'left',
  className,
}: {
  children: ReactNode;
  sortKey: string;
  activeKey: string;
  dir: 'asc' | 'desc';
  onSort: (key: string) => void;
  align?: 'left' | 'right';
  className?: string;
}) {
  const active = activeKey === sortKey;
  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={clsx(
        'fd-label inline-flex items-center gap-1 transition-colors hover:text-[var(--fd-ink)]',
        align === 'right' && 'justify-end',
        active && 'text-[var(--fd-ink)]',
        className,
      )}
    >
      {children}
      {active ? (
        dir === 'asc' ? (
          <SortAscIcon
            size={15}
            className="shrink-0"
          />
        ) : (
          <SortDescIcon
            size={15}
            className="shrink-0"
          />
        )
      ) : (
        <SortNoneIcon
          size={15}
          className="shrink-0 opacity-60"
        />
      )}
    </button>
  );
}
