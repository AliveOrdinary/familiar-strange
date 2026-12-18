// Is a proposed asset just another version of one we already have?
// Compares the content words of the names ("brass-cufflinks" vs
// "brass-cufflink-pair", "person-checks-phone" vs "person-checks-phone-and-sighs")
// and, for borderline names, the descriptions too.
const STOP = new Set('a an the of with on in and to its is at from by for into onto over under then after before while seen above side close up plain simple small large old new one two single pair set his her their our your some person people someone hand hands'.split(' '))
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(sses)$/, 'ss').replace(/([^s])s$/, '$1').replace(/(ing)$/, '')
export const contentWords = (text) =>
  new Set(String(text || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !STOP.has(w)).map(stem))

const head = (name) => [...contentWords(String(name).replace(/-/g, ' '))].pop() || ''

const overlap = (A, B) => {
  if (!A.size || !B.size) return 0
  let n = 0
  for (const w of A) if (B.has(w)) n++
  return n / Math.min(A.size, B.size)
}

// rows: [{ kind, name, description, status }]. Returns the closest existing row
// that counts as the same asset, or null.
export function findDuplicate({ kind, name, description }, rows) {
  const N = contentWords(String(name).replace(/-/g, ' '))
  const D = contentWords(description)
  let best = null
  for (const r of rows) {
    if (r.kind !== kind || r.name === name) continue
    const RN = contentWords(String(r.name).replace(/-/g, ' '))
    // a cut-out is one object: the object itself (last word of the name) must match
    if (kind === 'piece' && head(name) !== head(r.name)) continue
    const shared = [...N].filter((w) => RN.has(w)).length
    const nameScore = overlap(N, RN)
    const small = Math.min(N.size, RN.size)
    let same = false
    // one name's words all inside the other's: "brass-cufflink" ⊂ "brass-cufflink-box"
    if (nameScore === 1 && (small >= 2 || Math.max(N.size, RN.size) <= 2)) same = true
    // most words shared, and the descriptions agree
    else if (nameScore >= 0.6 && shared >= 2 && overlap(D, contentWords(r.description)) >= 0.5) same = true
    if (same && (!best || nameScore > best.score)) best = { ...r, score: nameScore }
  }
  return best
}
