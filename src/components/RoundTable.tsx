import type { RoundTableRecord } from '../data/compute'
import type { Round } from '../data/types'

// Ported from Formatter.js FormatRoundsTable: a pilot-by-round grid where each
// round can carry an optional running "Total" and "RRO" (round roll-over) column,
// with a single final Total when no per-round totals close out the table. Shared
// by both Points and Lap Counts.

interface Column {
  key: string
  label: string
  get: (r: RoundTableRecord) => string
  cls?: string
}

export function RoundTable({
  rounds,
  records,
}: {
  rounds: Round[]
  records: RoundTableRecord[]
}) {
  const isBracket = (b: string | undefined): boolean => !!b && b.toLowerCase() !== 'none'
  const hasBrackets = records.some((r) => isBracket(r.bracket))

  const columns: Column[] = [
    { key: 'pilot', label: 'Pilot', get: (r) => r.pilot.Name, cls: 'txt' },
  ]
  if (hasBrackets) {
    columns.push({
      key: 'bracket',
      label: 'Bracket',
      get: (r) => (isBracket(r.bracket) ? (r.bracket as string) : ''),
    })
  }

  let addTotal = true
  for (const round of rounds) {
    const roundName = round.EventType[0] + round.RoundNumber
    columns.push({
      key: 'r:' + roundName,
      label: roundName,
      get: (r) => str(r[roundName]),
    })
    addTotal = true

    const hasTotal = records.some((r) => r['total_' + roundName] != null)
    const hasRRO = records.some((r) => r['RRO_' + roundName] != null)

    if (hasTotal) {
      columns.push({
        key: 't:' + roundName,
        label: 'Total',
        get: (r) => str(r['total_' + roundName]),
        cls: 'total-col',
      })
      addTotal = false
    }
    if (hasRRO) {
      columns.push({
        key: 'rro:' + roundName,
        label: 'RRO',
        get: (r) => str(r['RRO_' + roundName]),
      })
      addTotal = true
    }
  }

  if (addTotal) {
    columns.push({ key: 'total', label: 'Total', get: (r) => str(r.total), cls: 'total-col' })
  }

  return (
    <div className="card tablewrap">
      <table className="data">
        <thead>
          <tr>
            <th>#</th>
            {columns.map((c) => (
              <th key={c.key} className={c.key === 'pilot' ? 'th-name' : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map((rec, i) => (
            <tr key={rec.pilot.ID}>
              <td>
                <span className={`pos-badge ${i === 0 ? 'pos-badge--1' : ''}`}>{i + 1}</span>
              </td>
              {columns.map((c) => (
                <td key={c.key} className={c.cls}>
                  {c.get(rec)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function str(v: unknown): string {
  return v == null ? '' : String(v)
}
