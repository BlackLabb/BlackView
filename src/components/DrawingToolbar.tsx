import type { DrawingTool } from '../lib/drawings'

interface DrawingToolbarProps {
  tool: DrawingTool
  onToolChange: (tool: DrawingTool) => void
  selectedId: string | null
  onDeleteSelected: () => void
  onClearAll: () => void
  drawingCount: number
}

const TOOLS: { id: DrawingTool; label: string; title: string }[] = [
  { id: 'select', label: 'Select', title: 'Select / move drawings' },
  { id: 'trend', label: 'Trend', title: 'Trend line (2 clicks)' },
  { id: 'horizontal', label: 'H-Line', title: 'Horizontal line (1 click)' },
  { id: 'rectangle', label: 'Rect', title: 'Rectangle (2 clicks)' },
  { id: 'fibonacci', label: 'Fib', title: 'Fibonacci retracement (2 clicks)' },
]

export function DrawingToolbar({
  tool,
  onToolChange,
  selectedId,
  onDeleteSelected,
  onClearAll,
  drawingCount,
}: DrawingToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-medium uppercase tracking-wide text-slate-500">
        Draw
      </span>
      {TOOLS.map((t) => (
        <button
          key={t.id}
          type="button"
          title={t.title}
          onClick={() => onToolChange(t.id)}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
            tool === t.id
              ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/40'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          {t.label}
        </button>
      ))}
      <span className="mx-1 hidden h-4 w-px bg-slate-700 sm:inline-block" />
      <button
        type="button"
        title="Delete selected (Delete key)"
        disabled={!selectedId}
        onClick={onDeleteSelected}
        className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-400 enabled:hover:bg-red-500/10 enabled:hover:text-red-300 disabled:opacity-40"
      >
        Delete
      </button>
      <button
        type="button"
        title="Clear all drawings for this symbol"
        disabled={drawingCount === 0}
        onClick={onClearAll}
        className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-400 enabled:hover:bg-slate-800 enabled:hover:text-slate-200 disabled:opacity-40"
      >
        Clear
      </button>
    </div>
  )
}
