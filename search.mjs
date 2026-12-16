import { compact, shortName } from './stats.mjs'

// Keep identically named neighborhoods in different districts separate.
export function indexAreas(rows, districts, sets={}) {
  const regions = new Map()
  const apartments = new Map()
  function add(key, label, level, parent, province = parent.province, area = parent.area) {
    if (!regions.has(key)) regions.set(key, {key, label, province, area, parent, level, rows: []})
    return regions.get(key)
  }
  const root = add('', '수도권 전체', 0, null, '', '')
  for (const r of rows) {
    const {name, sido} = districts.get(r.area)
    const province = add(r.area.slice(0, 2), shortName(sido), 1, root, sido)
    // In Gyeonggi, cities with ordinary districts have a city-level total too.
    const city = name.includes(' ')
      ? add(r.area.slice(0, 4), province.label + ' ' + name.split(' ')[0], 2, province)
      : province
    const base = add(r.area, province.label + ' ' + name, 3, city, sido, r.area)
    let node = base
    for (const part of [r.eup, r.dong]) {
      if (part) node = add(node.key + part, node.label + ' ' + part, node.level + 1, node)
    }
    for (let n = node; n; n = n.parent) n.rows.push(r)
    apartments.set(r.code, {r, base, node, label: node.label})
  }
  // Keep overlapping editorial groups outside the administrative tree.
  for (const [key,group] of Object.entries(sets)) {
    const labels=group.districts
    const node=add(key,group.label,2,root,group.province??(labels?'서울특별시':'경기도'),'')
    node.group=group
    node.rows=labels?rows.filter(x=>x.province===node.province && labels.includes(x.district))
                    :group.codes.map(code=>apartments.get(code)?.r).filter(Boolean)
    node.areas=[...new Set(node.rows.map(x=>x.area))]
  }
  return {regions, apartments}
}

const simplify = s => compact(s).replace(/^서울(?:특별시|시)/, '서울')
  .replace(/^인천(?:광역시|시)/, '인천').replace(/^경기도/, '경기')

// Prepare search text once. Explicit names outrank generic address matches.
export function createSearch({regions, apartments}) {
  const entries = []
  for (const node of regions.values()) {
    const name = compact(node.label.split(' ').at(-1))
    const where = compact(node.label)
    const size = node.rows.length
    entries.push({node, name, where, size, text: where+' '+compact(node.group?.alias||''),
      title: node.label, subtitle: (node.group?node.group.section:'지역')+' · ' + size.toLocaleString('ko-KR') + '개 단지'})
  }
  for (const {r, label, node} of apartments.values()) {
    const name = compact(r.name)
    const where = compact(label)
    const text = [where + name, compact(r.code), simplify(r.address), simplify(r.road)].join(' ')
    entries.push({node, name, where, text, size: r.units, code: r.code, title: r.name,
      subtitle: label + ' · ' + r.units.toLocaleString('ko-KR') + '가구'})
  }
  return function search(input) {
    const query = simplify(input)
    if (!query) return []
    const aptOnly = query.endsWith('아파트') && query.length > 3
    const q = aptOnly ? query.slice(0, -3) : query
    const words = input.trim().split(/\s+/).map(simplify).map(s => s.replace(/아파트$/, '')).filter(Boolean)
    const matches = []
    for (const item of entries) {
      const {name, where, text, code} = item
      if (aptOnly && !code) continue
      let score
      if (!code && item.node.group && (compact(item.title.replace(/신도시$/, ''))===q || item.node.group.queries?.some(alias=>compact(alias)===q))) score = -1
      else if (code?.toLowerCase() === q || name === query || (!code && where === q)) score = 0
      else if (name === q || (!code && where.endsWith(q)) || (code && name === q + '아파트')) score = 1
      else if (!code && name.startsWith(q)) score = 2
      else if (name.startsWith(q)) score = 3
      else if (name.includes(q)) score = 4
      else if (text.includes(q) || (words.length > 1 && words.every(word => text.includes(word)))) {
        score = !code ? 5 : words.some(word => name.includes(word)) ? 6 : 7
      } else continue
      matches.push({item, score})
    }
    matches.sort((a, b) => a.score - b.score || b.item.size - a.item.size || a.item.title.localeCompare(b.item.title, 'ko'))
    return matches.slice(0, 20).map(m => m.item)
  }
}

export function setupSearch(index, select, detail) {
  const query = document.querySelector('#query')
  const hits = document.querySelector('#hits')
  let search = createSearch(index)
  let active = -1
  function close() {
    hits.hidden = true
    hits.replaceChildren()
    query.setAttribute('aria-expanded', 'false')
    query.removeAttribute('aria-activedescendant')
    active = -1
  }
  function choose(item) {
    close()
    query.value = ''
    query.blur()
    select(item.node)
    if (item.code) detail(item.code)
  }
  function show() {
    close()
    if (!compact(query.value)) return
    const matches = search(query.value)
    for (const [i, item] of matches.entries()) {
      const button = document.createElement('button')
      button.type = 'button'
      button.id = 'hit-' + i
      button.tabIndex = -1
      button.setAttribute('role', 'option')
      button.setAttribute('aria-selected', 'false')
      button.innerHTML = '<svg aria-hidden="true"><use href="#i-' + (item.code ? 'home' : 'pin') + '"/></svg>'
      const name = document.createElement('span')
      const sub = document.createElement('small')
      name.textContent = item.title
      sub.textContent = item.subtitle
      name.append(sub)
      button.append(name)
      button.addEventListener('click', () => choose(item))
      hits.append(button)
    }
    if (!matches.length) {
      const empty = document.createElement('p')
      empty.setAttribute('role', 'status')
      empty.textContent = '검색 결과가 없습니다. 동네나 단지 이름을 확인해 주세요.'
      hits.append(empty)
    }
    hits.hidden = false
    hits.scrollTop = 0
    query.setAttribute('aria-expanded', 'true')
  }
  query.disabled = false
  query.addEventListener('input', show)
  query.addEventListener('focus', show)
  query.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return
    if (event.key === 'Escape') {
      if (!hits.hidden) event.preventDefault()
      close()
      return
    }
    if (event.key === 'Tab') return close()
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return
    event.preventDefault()
    if (hits.hidden) show()
    const options = hits.querySelectorAll('button')
    if (!options.length) return
    if (event.key === 'Enter') return options[Math.max(0, active)].click()
    options[active]?.setAttribute('aria-selected', 'false')
    if (event.key === 'ArrowDown') active = (active + 1) % options.length
    else active = active <= 0 ? options.length - 1 : active - 1
    options[active].setAttribute('aria-selected', 'true')
    query.setAttribute('aria-activedescendant', options[active].id)
    options[active].scrollIntoView({block: 'nearest'})
  })
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return
    event.preventDefault()
    query.focus()
    query.select()
  })
  const dismiss = event => {
    if (!hits.hidden && event.target !== query && !hits.contains(event.target)) close()
  }
  document.addEventListener('pointerdown', dismiss)
  document.addEventListener('focusin', dismiss)
  return next=>{close();search=createSearch(next);query.value=''}
}
