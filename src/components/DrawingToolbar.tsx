import type { ReactNode } from 'react'
import type { DrawingTool } from '../lib/drawings'

interface DrawingToolbarProps {
  tool: DrawingTool
  onToolChange: (tool: DrawingTool) => void
  selectedId: string | null
  onDeleteSelected: () => void
  onClearAll: () => void
  drawingCount: number
  /** Vertical icon rail (TradingView-like) vs horizontal strip */
  orientation?: 'vertical' | 'horizontal'
}

const TOOLS: {
  id: DrawingTool
  label: string
  title: string
  icon: ReactNode
}[] = [
  {
    id: 'select',
    label: 'Select',
    title: 'Select / move drawings',
    icon: (
      <path
        d="M5 3l6 14 2-6 6-2L5 3z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeLinejoin="round"
      />
    ),
  },
  {
    id: 'trend',
    label: 'Trend',
    title: 'Trend line (2 clicks)',
    icon: (
      <>
        <path d="M4 18 L18 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        <circle cx="4" cy="18" r="1.6" fill="currentColor" />
        <circle cx="18" cy="6" r="1.6" fill="currentColor" />
      </>
    ),
  },
  {
    id: 'horizontal',
    label: 'H-Line',
    title: 'Horizontal line (1 click)',
    icon: (
      <>
        <path d="M3 12 H19" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        <circle cx="11" cy="12" r="1.6" fill="currentColor" />
      </>
    ),
  },
  {
    id: 'rectangle',
    label: 'Rect',
    title: 'Rectangle (2 clicks)',
    icon: (
      <rect
        x="4"
        y="5"
        width="14"
        height="12"
        rx="1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
    ),
  },
  {
    id: 'fibonacci',
    label: 'Fib',
    title: 'Fibonacci retracement (2 clicks)',
    icon: (
      <>
        <path d="M4 18 L18 5" stroke="currentColor" strokeWidth="1.25" strokeDasharray="2 2" />
        <path d="M5 8 H17" stroke="currentColor" strokeWidth="1.25" />
        <path d="M5 12 H17" stroke="currentColor" strokeWidth="1.25" />
        <path d="M5 16 H17" stroke="currentColor" strokeWidth="1.25" />
      </>
    ),
  },
]

export function DrawingToolbar({
  tool,
  onToolChange,
  selectedId,
  onDeleteSelected,
  onClearAll,
  drawingCount,
  orientation = 'vertical',
}: DrawingToolbarProps) {
  const vertical = orientation === 'vertical'

  return (
    <div
      className={
        vertical
          ? 'flex h-full w-full flex-col items-center gap-0.5 py-1'
          : 'flex flex-wrap items-center gap-1'
      }
      role="toolbar"
      aria-label="Drawing tools"
    >
      {TOOLS.map((t) => {
        const active = tool === t.id
        return (
          <button
            key={t.id}
            type="button"
            title={t.title}
            aria-label={t.title}
            aria-pressed={active}
            onClick={() => onToolChange(t.id)}
            className={`${
              vertical ? 'flex h-10 w-10 items-center justify-center' : 'rounded px-2 py-1 text-xs'
            } rounded-md transition-colors ${
              active
                ? 'bg-[var(--tp-accent)]/20 text-[var(--tp-accent)]'
                : 'text-[var(--tp-muted)] hover:bg-white/5 hover:text-[var(--tp-text)]'
            }`}
          >
            {vertical ? (
              <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden>
                {t.icon}
              </svg>
            ) : (
              t.label
            )}
          </button>
        )
      })}

      <div
        className={
          vertical
            ? 'my-1 h-px w-7 bg-[var(--tp-border)]'
            : 'mx-1 hidden h-4 w-px bg-[var(--tp-border)] sm:block'
        }
      />

      <button
        type="button"
        title="Delete selected (Delete)"
        aria-label="Delete selected drawing"
        disabled={!selectedId}
        onClick={onDeleteSelected}
        className={`${
          vertical ? 'flex h-10 w-10 items-center justify-center' : 'rounded px-2 py-1 text-xs'
        } rounded-md text-[var(--tp-muted)] enabled:hover:bg-red-500/10 enabled:hover:text-[var(--tp-down)] disabled:opacity-30`}
      >
        {vertical ? (
          <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden>
            <path
              d="M7 7l8 8M15 7l-8 8"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          'Delete'
        )}
      </button>
      <button
        type="button"
        title="Clear all drawings for this symbol"
        aria-label="Clear drawings"
        disabled={drawingCount === 0}
        onClick={onClearAll}
        className={`${
          vertical ? 'flex h-10 w-10 items-center justify-center' : 'rounded px-2 py-1 text-xs'
        } rounded-md text-[var(--tp-muted)] enabled:hover:bg-white/5 enabled:hover:text-[var(--tp-text)] disabled:opacity-30`}
      >
        {vertical ? (
          <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden>
            <path
              d="M5 7h12M8 7V5h6v2M7 7l.8 11h6.4L15 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          'Clear'
        )}
      </button>
    </div>
  )
}
