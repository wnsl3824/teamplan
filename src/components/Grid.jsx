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
          // 마우스: 누른 채 드래그로 칠하기. 터치: 스크롤을 살리고 탭으로 칠하기 (R2-1)
          onPointerDown={e => {
            const c = cellFrom(e)
            if (!c) return
            if (e.pointerType !== 'touch') e.preventDefault() // 드래그 중 글자 선택 방지
            onDown({ ...c, touch: e.pointerType === 'touch' })
            onFocus(c.key)
          }}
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
                    style={{ backgroundColor: n ? `rgba(16,185,129,${0.15 + 0.85 * n / total})` : undefined }}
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
