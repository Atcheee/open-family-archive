// Names are stored as given, with the surname last unless an explicit surname is available.
export function surnameColor(person) {
  const name=person?.name?.replace(/\([^)]*\)/g,'').trim().split(/\s+/)
  const surname=person?.surname||(name?.length>1?name.at(-1):'')
  if(!surname) return ''
  const key=surname.normalize('NFC').toLocaleLowerCase('sv').replace(/[,.;]+$/,'')
  let hash=0
  for(const letter of key) hash=(Math.imul(hash,31)+letter.codePointAt(0))>>>0
  return `hsl(${hash%360} 58% 58%)`
}
