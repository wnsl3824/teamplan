import { times, slotKey, fmt, dayLabel } from '../lib/slots'

const inRange = (r, day, t) => r && r.day === day && t >= r.start && t < r.end

// 표 한 칸 = 30분. 색 농도 = 가능 인원 / 전체 인원 (FR-05), 파란 테두리 = 내가 칠한 칸 (FR-04)
export default function Grid({ meeting, overlap, total, mine, sel, confirmed, locked, onDown, onMove, onFocus }) {
  const ts = times(meeting)

  function cellFrom(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-key]')
    return el && { key: el.dataset.key, day: el.dataset.day, t: +el.dataset.t }
  }

  return (
    <div className="overflow-x-auto rounded-lg bg-white p-2 shadow">
      <table className="select-none border-separate border-spacing-0.5">
        <thead>
          <tr>
            <th />
            {meeting.days.map(d => <th key={d} className="px-1 text-xs font-medium whitespace-nowrap">{dayLabel(d)}</th>)}
          </tr>
        </thead>
        <tbody
          // 터치에서도 드래그로 칠할 수 있게 칸 위에서는 스크롤을 막는다. 가로 스크롤은 머리글·시간 열에서.
          onPointerDown={e => { const c = cellFrom(e); if (c) { e.preventDefault(); onDown(c); onFocus(c.key) } }}
          onPointerMove={e => { const c = cellFrom(e); if (c) { onMove(c); onFocus(c.key) } }}
        >
          {ts.map(t => (
            <tr key={t}>
              <td className="pr-1 text-right align-top text-[10px] leading-none text-slate-400 whitespace-nowrap">
                {t % 60 === 0 ? fmt(t) : ''}
              </td>
              {meeting.days.map(d => {
                const key = slotKey(d, t)
                const n = overlap.get(key)?.length ?? 0
                const ring = inRange(confirmed, d, t) ? 'ring-2 ring-amber-500'
                  : inRange(sel, d, t) ? 'ring-2 ring-amber-400'
                  : mine.has(key) ? 'ring-2 ring-inset ring-indigo-500' : ''
                return (
                  <td key={d} data-key={key} data-day={d} data-t={t}
                    title={`${dayLabel(d)} ${fmt(t)} · ${n}명`}
                    style={{ backgroundColor: n ? `rgba(16,185,129,${0.15 + 0.85 * n / total})` : undefined, touchAction: 'none' }}
                    className={`h-6 w-14 min-w-10 rounded-sm border border-slate-200 ${ring} ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`} />
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
