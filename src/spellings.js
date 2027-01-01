// The spellings that are one and the same first name. Only spellings stand together. Names that are related but were used as names of their own stay apart: Per and Petter, Johan and Jan, Karin and Catharina, Lisa and Elisabet, Måns and Magnus. So do the forms of other languages, such as Karen and Marie.
const SAME=[
  'Per Pehr Pär Pähr Peer','Petter Peter','Peder Päder','Nils Niels Nilss','Olof Olov Oluf Olaf Oloff','Erik Eric Erich Erick','Lars Larss','Jon Joen','Sven Swen','Johan Johann','Hans Hanss','Karl Carl','Mats Matts Matz Matthes Mattes','Håkan Håcan','Jakob Jacob','Gustaf Gustav','Göran Jöran Giöran','Henrik Henric Hindrik Hindric Hendrik','Kristoffer Christoffer Kristofer Christopher Christofer','Isak Isac Isaac','Josef Joseph','Zachris Zakris Sakris Sacris Zackris','Pål Påhl','Börje Börge','Tomas Thomas','Jochim Jocum Joakim Jokum','Mikael Michael','Klas Claes Clas',
  'Karin Carin','Kerstin Kierstin Kjerstin Kirstin Chierstin','Kristina Christina Cristina','Brita Britta Bryta Britha','Maria Marja','Margareta Margaretha Margreta Margeta Margita Marget Margret','Märet Märit Marit Märeta','Catharina Katarina Cathrina Cattarina Catarina Katharina','Cajsa Kajsa Caisa Kaisa','Annika Annica','Elisabet Elisabeth','Lisbet Lisbeth Lisbeta Lisbetta','Gertrud Giertrud','Gunilla Gunnilla Gunnil','Ingegärd Ingiard','Botil Botill Bothil','Gustava Gustafva','Karolina Carolina'
]
const KEY=new Map(SAME.flatMap(s=>{const w=s.split(' ');return w.map(x=>[x,w[0]])}))
export const sameName=w=>KEY.get(w)||w
// [{label, n, forms: [[spelling, n], …]}], the most common first. A name goes by its most common spelling here.
export function countNames(words) {
  const sets=new Map()
  for(const w of words) {const k=sameName(w);if(!sets.has(k)) sets.set(k,new Map());sets.get(k).set(w,(sets.get(k).get(w)||0)+1)}
  return [...sets.values()].map(m=>{const forms=[...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'sv'));return {label:forms[0][0],n:forms.reduce((s,x)=>s+x[1],0),forms}}).sort((a,b)=>b.n-a.n||a.label.localeCompare(b.label,'sv'))
}
