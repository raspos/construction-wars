// Recover the integer credits used by summarize() before subtracting fractions.
// This is lcm(1, …, 15), the common denominator in stats.mjs.
const scale = 360360
function ticks(units) {
  const value = Math.round(units * scale)
  if (!Number.isSafeInteger(value)) throw new RangeError('시공 가구 수 범위 오류')
  return value
}

function compare(stats, names) {
  const sides = names.map(name => stats.ranked.find(g => g.name === name) ??
    {name, rank: null, units: 0, estimated: 0, share: 0, rows: []})
  const a = ticks(sides[0].units)
  const b = ticks(sides[1]?.units ?? 0)
  const winner = !a && !b ? 'empty' : a === b ? 'tie' : a > b ? 'a' : 'b'
  return {sides, winner, gap: Math.abs(a - b) / scale}
}

function oldest(rows) {
  let first = null
  for (const r of rows) {
    if (r.units > 0 && r.date && (!first || r.date < first.date)) first = r
  }
  return first
}

// The caller scopes both summaries to the same period, geography and housing type.
export function battleReport(stats, districts, names) {
  if (![1, 2].includes(names.length) || new Set(names).size !== names.length ||
      names.some(name => !name?.trim())) throw new TypeError('건설사 한 곳 또는 서로 다른 두 곳을 선택하세요.')
  const total = compare(stats, names)
  const sides = total.sides.map(g => ({
    ...g, wins: 0, present: 0, firsts: 0, oldest: oldest(g.rows)
  }))
  const areas = []
  let ties = 0, empty = 0, max = 0
  for (const [code, district] of districts) {
    const local = compare(district, names)
    // In a single-company report, gap is the selected company's own total.
    areas.push({code, ...local, units: district.units, value: local.gap})
    max = Math.max(max, local.gap)
    if (local.winner === 'tie') ties++
    if (local.winner === 'empty') empty++
    sides.forEach((side, i) => {
      const g = local.sides[i]
      if (g.units > 0) side.present++
      if (g.rank === 1) side.firsts++
      if (names.length === 1 ? g.rank === 1 : local.winner === (i ? 'b' : 'a')) side.wins++
    })
  }
  return {...total, sides, areas, ties, empty, max}
}
