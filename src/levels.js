// The levels of certainty and their words. No React here, so that the MCP server can use them as well.
import {t} from './i18n'

// From the proved to the unchecked: the short word, its full name, what it says in one look, and the rule of the archive. These are the only texts about what the marks mean; every place that explains a mark takes them from here.
export const LEVELS=[
  ['sure','Confirmed','Confirmed in parish records##level','The sources show the relationship, and the birthday is checked twice','The person’s own birth entry has been read, with day and parish, and a later page repeats the same day, month and year for the same person. The relationship stands in a source, and the person is established twice.'],
  ['named','Named','Named in a parish record##level','The sources show the relationship, but the birthday is not checked twice','A page states the relationship in words for a named person: a birth entry that names the parents, an estate inventory with “the son Petter”, a household page with “son Hans” under the couple. The birthday is not proved twice. A mother also counts here when she is named as the father’s wife, with the same name, both before and after the birth of the child. A father counts in the same way when a source names the mother and the child’s last name comes from his first name.'],
  ['family','Family account##word','Family account##word','Told by the family##level','From the family, not from a source.'],
  ['probable','Probable##mark','Probable##mark','Much agrees, such as farm, name and years, but no source says it','No page states the relationship in words. It rests on things such as the same farm, names and years that agree, or godparents.'],
  ['lead','Unchecked##mark','Lead from a published tree, not checked##level','From somebody else’s family tree or a book, not checked by us','Taken from a published family tree or a book. No original source has been read for this, and it may be wrong.'],
]
export const TIE='Confirmed and Named are both proved in sources. The difference is that the birthday of a confirmed person stands on two pages that agree with each other.'
export const FEW='Before about 1750 the household books seldom give whole birthdays, and some birth books begin late or have been lost.'
export const level=s=>LEVELS.find(x=>x[0]===s)
export const statusWord=s=>s?t(level(s)[1]):''
export const statusMeaning=s=>s?t(level(s)[3]):''
export const statusRule=s=>s?t(level(s)[4]):''
export const statusName=s=>s?t(level(s)[2]):''
