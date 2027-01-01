// Language of the interface and of the archive texts. The stored data stays English; only what is shown changes.
import {useSyncExternalStore} from 'react'
import {seed,sv} from './archive'
import {initials,relation} from './model'

const KEY='open-family-archive-lang'
const listeners=new Set()
let lang='en'
try{if(localStorage.getItem(KEY)==='sv')lang='sv'}catch{/* storage is blocked: keep the default */}
const mark=()=>{if(typeof document!=='undefined')document.documentElement.lang=lang}
mark()
export const getLang=()=>lang
export function setLang(next) {
  lang=next==='en'?'en':'sv'
  try{localStorage.setItem(KEY,lang)}catch{/* the choice lasts until the page closes */}
  mark()
  listeners.forEach(f=>f())
}
const subscribe=f=>{listeners.add(f);return ()=>listeners.delete(f)}
export const useLang=()=>useSyncExternalStore(subscribe,getLang,getLang)

// Interface strings. The key is the English string; '##' starts a note that tells two uses of one English word apart. A list is [one, several], chosen by the placeholder {n}.
const UI={
  'Names in this view':'Namnen som syns här','More##tree':'Mer','Tree settings':'Trädets inställningar','Family views':'Familjevyer','Zoom':'Zooma',
  'Books':'Böcker','Story##view':'Berättelse','Open as a booklet':'Öppna som bok','Open the booklet about {name}':'Öppna boken om {name}',
  'What the tree shows':'Vad trädet visar','Look and print':'Titta och skriv ut','Understand the tree':'Förstå trädet','Generations##back':'Generationer bakåt','Show all {n}##generations':'Visa alla {n}','Light up a country':'Lys upp ett land','As a list':'Som en lista','The tree goes from the {first} to {last}':'Trädet går från {first} till {last}','The lines run from {first} to {last}':'Linjerna går från {first} till {last}',
  'Close menu':'Stäng menyn','Close##sheet':'Klar',
  'How we know':'Så vet vi','Page text':'Sidans text',
  'Source and tools':'Källa och verktyg','About the source':'Om källan','People and sources':'Personer och källor',
  // The story and its two directions
  // Pictures
  'Read the text':'Läs texten','Read the text: {title}':'Läs texten: {title}','Show the picture: {title}':'Visa bilden: {title}','Show the picture of {name}':'Visa bilden av {name}',
  'What it says':'Så står det','What it says, in English':'Så står det, på engelska','The wording of the original':'Originalets ordalydelse','About this page':'Om sidan','What the picture shows':'Vad bilden visar',
  'People on the page':'Personer på sidan','People in connection with the picture':'Personer som hör till bilden','The family here':'Släkten här','Open the source':'Öppna källan',
  'Cut from: {title}':'Utsnitt ur: {title}','Also in: {title}':'Även i: {title}','Picture: {title}':'Bild: {title}','Picture from the family':'Bild från familjen','Previous picture':'Föregående bild','Next picture':'Nästa bild',
  'This page has not been transcribed yet.':'Den här sidan är inte avskriven än.','The archive has no text for this picture yet.':'Arkivet har ingen text till den här bilden än.',
  'Family account##word':'Familjeuppgift',
  // The story as lines (storyline.js, StoryLines.jsx)
  'The four families':'De fyra släkterna','Farthest back':'Längst bak i tiden','Oldest##button':'Äldst','To the oldest':'Till de äldsta','Farthest##view':'Längst bak','The oldest ancestors in each family. Choose one to see every step down to {name}.':'De äldsta förfäderna i varje släkt. Välj en så ser du varje led fram till {name}.','about {year}##born':'omkring {year}','{n} generations back':'{n} led bakåt','The farthest with only sure steps':'Längst bak med bara säkra led','Unchecked, from a published family tree':'Okontrollerad, från ett publicerat släktträd','Show {n} more##ends':'Visa {n} till','From {name} to {other}':'Från {name} till {other}','about {n} years':'omkring {n} år','One step is not sure and is marked.':'Ett led är osäkert och är märkt.','{n} steps are not sure and are marked.':'{n} led är osäkra och är märkta.','Every step is sure.':'Varje led är säkert.','Show the way in the tree':'Visa vägen i trädet','with {name}##spouse':'med {name}','Four families lead to {name}. Choose one and read it chapter by chapter.':'Fyra släkter leder fram till {name}. Välj en och läs den kapitel för kapitel.','Choose a family and read it chapter by chapter.':'Välj en släkt och läs den kapitel för kapitel.','Read on where you were':'Läs vidare där du var','Other ways to read':'Andra sätt att läsa','about more than one family':'som rör flera släkter','Read the whole story of this family':'Läs hela släktens berättelse','Back to the story':'Till berättelsens början','How to read':'Så läser du','More##story':'Mer','Find and read':'Hitta i berättelsen','What the marks mean':'Vad märkena betyder','Save##story':'Spara','All chapters':'Alla kapitel','{n} generations back on {side} side':'{n} led bakåt på {side} sida','Still about {name}.':'Fortfarande om {name}.','Back to {name}, {kin} of {other}.':'Bakåt till {name}, {other} {kin}.','Back to {name}, {n} generations before {other}.':'Bakåt till {name}, {n} led före {other}.','On to {name}, one generation closer.':'Vidare till {name}, ett led närmare.','On to {name}, {n} generations closer.':'Vidare till {name}, {n} led närmare.','On to {name}.':'Vidare till {name}.','On to {name}: {relation}.':'Vidare till {name}: {relation}.','In the story':'I berättelsen','Chapter {n} of {all}':'Kapitel {n} av {all}','Beside the lines':'Vid sidan av släkterna','The way on':'Vägen vidare','Next chapter':'Nästa kapitel','Previous chapter':'Föregående kapitel','Everything by date':'Allt i tidsordning','How the story is told':'Så berättas den','Generations {a} to {b} back':'Led {a} till {b} bakåt','Generation {a} back':'Led {a} bakåt',
  // What the marks mean (Status.jsx)
  'How sure it is':'Så säker är uppgiften','Confirmed in parish records##level':'Bekräftad','Named in a parish record##level':'Nämnd','Lead from a published tree, not checked##level':'Okontrollerad',
  'The person’s own birth entry has been read, with day and parish, and a later page repeats the same day, month and year for the same person. The relationship stands in a source, and the person is established twice.':'Personens egen födelsenotis är läst, med dag och församling, och en senare sida upprepar samma dag, månad och år för samma person. Sambandet står i en källa och personen är fastställd två gånger.',
  'A page states the relationship in words for a named person: a birth entry that names the parents, an estate inventory with “the son Petter”, a household page with “son Hans” under the couple. The birthday is not proved twice. A mother also counts here when she is named as the father’s wife, with the same name, both before and after the birth of the child. A father counts in the same way when a source names the mother and the child’s last name comes from his first name.':'En sida säger sambandet i ord för en namngiven person: en födelsenotis som nämner föräldrarna, en bouppteckning med ”sonen Petter”, en husförhörslängd med ”son Hans” under paret. Födelsedagen är inte belagd två gånger. En mor räknas också hit när hon nämns som faderns hustru med samma namn både före och efter barnets födelse. En far räknas på samma sätt när en källa nämner modern och barnets efternamn kommer från hans förnamn.',
  'From the family, not from a source.':'Från familjen, inte från en källa.','No page states the relationship in words. It rests on things such as the same farm, names and years that agree, or godparents.':'Ingen sida säger sambandet i ord. Det vilar på sådant som samma gård, namn och år som stämmer, eller faddrar.','Taken from a published family tree or a book. No original source has been read for this, and it may be wrong.':'Hämtad från ett publicerat släktträd eller en bok. Ingen originalkälla är läst för den här uppgiften, och den kan vara fel.',
  'Confirmed and Named are both proved in sources. The difference is that the birthday of a confirmed person stands on two pages that agree with each other.':'Bekräftad och Nämnd är båda belagda i källor. Skillnaden är att en bekräftad persons födelsedag står på två sidor som stämmer med varandra.','Before about 1750 the household books seldom give whole birthdays, and some birth books begin late or have been lost.':'Före omkring 1750 skriver husförhörslängderna sällan hela födelsedagar, och en del födelseböcker börjar sent eller har gått förlorade.',
  'The sources show the relationship, and the birthday is checked twice':'Källorna visar släktskapet, och födelsedagen är dubbelkollad','The sources show the relationship, but the birthday is not checked twice':'Källorna visar släktskapet, men födelsedagen är inte dubbelkollad','Told by the family##level':'Berättat av familjen','Much agrees, such as farm, name and years, but no source says it':'Mycket stämmer, som gård, namn och år, men ingen källa säger det','From somebody else’s family tree or a book, not checked by us':'Från någon annans släktträd eller en bok, inte kontrollerad av oss','More##rule':'Mer','Sure##group':'Säkra','Not sure##group':'Osäkra','The relationship is proved, or told by the family.':'Släktskapet är belagt, eller berättat av familjen.','The relationship may be wrong.':'Släktskapet kan vara fel.','{n} ancestors':'{n} förfäder','This many steps back, every one is sure.':'Så många led bakåt är varje led säkert.','Direct ancestors of {name}, each counted once':'Förfäder till {name} i rak linje, var och en räknad en gång',
  '{word}: what does it mean?':'{word}: vad betyder det?','What do the marks mean?':'Vad betyder markeringarna?','Compare all the marks':'Jämför alla märken',
  'No page in the archive':'Ingen sida i arkivet','Birth entry {date}':'Födelsenotis {date}','No birth entry in the archive':'Ingen födelsenotis i arkivet',
  'Rests partly on probable links: ':'Bygger delvis på troliga kopplingar: ','Rests on probable links: ':'Bygger på troliga kopplingar: ',
  'The names with a dotted line come from other people’s family trees and have not been checked.':'Namnen med prickad linje kommer från andras släktträd och är inte kontrollerade.',
  'The story':'Berättelsen','Story and booklets':'Berättelse och böcker','Oldest first':'Äldst först','Newest first':'Nyast först','Order of the story':'Berättelsens ordning',
  '{n} chapter':'{n} kapitel','{n} chapters':'{n} kapitel',' from {first} to {last}':' från {first} till {last}','about {n} minutes to read':'ungefär {n} minuters läsning','about a minute to read':'ungefär en minuts läsning',
  'Contents':'Innehåll','Jump to a time':'Hoppa till en tid','Show all chapters':'Visa alla kapitel','After the story':'Efter berättelsen','No year':'Utan årtal','{a} and {b}':'{a} och {b}',
  'Print, download or add':'Skriv ut, ladda ner eller lägg till','Download as text':'Ladda ner som text',
  'Read story':'Läs berättelsen',
  'Related to {name}':'Släkt med {name}','{name}’s {kin}':'{name} {kin}',
  '{n} generations before {name}':'{n} led före {name}','Results: {n}':'Antal träffar: {n}',
  'This connection looks likely but is not confirmed.':'Släktskapet verkar troligt men är inte bekräftat.',
  'Family##status':'Familjen','Source {n}':'Källa {n}','Edit archive':'Redigera arkivet',
  'Use the arrow keys to move the scan.':'Flytta bilden med piltangenterna.',
  // How far back each side is sure (SureSides.jsx). Sure = confirmed or named all the way.
  'Sure generations back from {name}':'Säkra led bakåt från {name}','{n} sure generations':'{n} säkra led','sure##generations':'säkra led','to {year}':'till {year}','Sure generations##brief':'Säkra led bakåt',
  'Sure: Confirmed or Named all the way':'Säkra: Bekräftad eller Nämnd hela vägen','Width: how full the generation is':'Bredden: hur fullt ledet är',
  'Every place is sure up to generation {n}':'Alla ställen är säkra till och med led {n}','No generation is complete':'Inget led är fullt','In generation {n}: {sure} of {all} places.':'I led {n}: {sure} av {all} ställen.',
  'Confirmed only':'Bara Bekräftad','Named too':'Även Nämnd','Probable too':'Även Trolig','Unchecked too':'Även Okontrollerad',
  'farthest back':'längst bort','oldest born':'äldst född','The way to {name}':'Vägen till {name}','From {a} to {b}':'Från {a} till {b}','Back to the sure generations':'Tillbaka till säkra led','Back to the whole way':'Tillbaka till hela vägen',
  // Fun facts: the page, the groups, and the counted facts
  'Fun facts':'Kul fakta','One at random':'En på måfå','Show another':'Visa en till','The weakest link: {word}':'Svagaste länken: {word}','The counted facts follow the archive and change when it does.':'Det som är räknat följer arkivet och ändras när arkivet gör det.',
  'People##facts':'Människor','Read more##fact':'Mer ur arkivet','See the source##fact':'Se källan','{line}, on {name} side##fact':'{line}, på {name} sida','Show less##fact':'Visa mindre','About the people##fact':'Om personerna','From the pages##fact':'Ur källorna','Lives##facts':'Liv','From the books##facts':'Ur böckerna','Names##facts':'Namn','Places##facts':'Platser','What was lost##facts':'Det som gått förlorat','Things and business##facts':'Saker och affärer',
  '{n} years':'{n} år','{n} km':'{n} km','Generation {n}':'Led {n}',
  'Sure ancestors':'Säkra förfäder','Confirmed or named all the way up, as far as {n} generations back.':'Bekräftade eller nämnda hela vägen upp, som längst {n} led bakåt.','Nobody is sure all the way up.':'Ingen är säker hela vägen upp.','Another {n} are unchecked leads and are not counted here.':['Ytterligare {n} är en okontrollerad ledtråd och är inte medräknad här.','Ytterligare {n} är okontrollerade ledtrådar och är inte medräknade här.'],
  'How much of the tree is known':'Så mycket av trädet är känt','Generation 1 is the parents. For each generation back the number of places doubles. The sure ones come first, then the probable and the unchecked. Somebody who stands in two spots is counted twice.':'Led 1 är föräldrarna. För varje led bakåt fördubblas antalet ställen i trädet. Först står de säkra, sedan de troliga och de okontrollerade. Den som finns på två ställen i trädet räknas två gånger.',
'The same person in several spots':'Samma person på flera ställen','So many ancestors appear in more than one spot in the tree, because relatives further down had children together.':'Så många förfäder finns på mer än ett ställe i trädet, för att släktingar längre fram fick barn med varandra.','No unchecked leads are among them.':'Ingen av dem är en okontrollerad ledtråd.',
  'Show all {n} people':'Visa alla {n} personer','Show {name} in the tree, {n} spots':'Visa {name} i trädet, {n} ställen',
  // The same person in several places of the tree
  'Appears in {n} spots in the tree':'Finns på {n} ställen i trädet','Show the next spot':'Visa nästa ställe','Show the other spot':'Visa det andra stället','Previous spot':'Föregående ställe','Clear the marked spots':'Släck markeringen','Show all {n} spots':'Visa alla {n} ställen','through {names}':'genom {names}',
  'Two relatives further down had children together.':'Två släktingar längre fram fick barn med varandra.','{a} and {b} both descend from {name} and had children together.':'{a} och {b} är båda ättlingar till {name} och fick barn med varandra.',
  'Here: father of {name}':'Här: far till {name}','Here: mother of {name}':'Här: mor till {name}','Here: by way of {names}':'Här: genom {names}',
  'Spot {n} of {all}':'Ställe {n} av {all}','Show both spots':'Visa båda ställena','generation##column':'led','Read as text':'Läs som text','{n} generation##between':'{n} led','{n} generations##between':'{n} led','The wedding is in the archive':'Vigseln finns i arkivet',
  'This spot: {word}':'Det här stället: {word}','{n} spots':'{n} ställen',
  '{n} line is confirmed':'{n} linje är bekräftad','{n} lines are confirmed':'{n} linjer är bekräftade','Both lines are confirmed.':'Båda linjerna är bekräftade.','All {n} lines are confirmed.':'Alla {n} linjer är bekräftade.',
  '{n} line is named in the parish records':'{n} linje är nämnd i kyrkböckerna','{n} lines are named in the parish records':'{n} linjer är nämnda i kyrkböckerna','Both lines are named in the parish records.':'Båda linjerna är nämnda i kyrkböckerna.','All {n} lines are named in the parish records.':'Alla {n} linjer är nämnda i kyrkböckerna.',
  '{n} line goes through a probable step':'{n} linje går genom ett troligt led','{n} lines go through a probable step':'{n} linjer går genom ett troligt led','Both lines go through a probable step.':'Båda linjerna går genom ett troligt led.','All {n} lines go through a probable step.':'Alla {n} linjer går genom ett troligt led.',
  '{n} line goes through an unchecked lead':'{n} linje går genom en okontrollerad ledtråd','{n} lines go through an unchecked lead':'{n} linjer går genom en okontrollerad ledtråd','Both lines go through an unchecked lead.':'Båda linjerna går genom en okontrollerad ledtråd.','All {n} lines go through an unchecked lead.':'Alla {n} linjer går genom en okontrollerad ledtråd.',
  '{name} stands beside in all of them: it is the same couple.':'{name} står bredvid på alla: det är samma par.','the son##line':'sonen','the daughter##line':'dottern',
  'The lines part at {top} and {mate}: one goes through {one}, the other through {two}.':'Linjerna går isär vid {top} och {mate}: den ena går genom {one}, den andra genom {two}.','The lines part at {top}: one goes through {one}, the other through {two}.':'Linjerna går isär vid {top}: den ena går genom {one}, den andra genom {two}.',
  'They meet again in {a} and {b}, the parents of {child}.':'De möts igen i {a} och {b}, föräldrar till {child}.','Lines meet in {n} couples in all. This is the nearest.':'Linjer möts i {n} par sammanlagt. Det här är det närmaste.',
  'Married {date}.':'Gifta {date}.','Married, date not known.':'Gifta, okänt datum.','The archive has the page of the wedding.':'Vigselnotisen finns i arkivet.','Known from another page: {kind}.':'Uppgiften kommer från en annan sida: {kind}.','The archive has no page for it.':'Arkivet har ingen sida om vigseln.','The archive has no wedding for them.':'Arkivet har ingen vigsel för dem.',
  'Marriage {n}':'Äktenskap {n}','Partner {n}':'Partner {n}','Children, the other parent not known':'Barn, den andra föräldern är inte känd','Children of the two':'Deras barn','No children in the archive.':'Inga barn i arkivet.','Married {n} times':'Gift {n} gånger','{n} partners':'{n} partner',
  'Same ancestors, show':'Samma förfäder, visa','What stands above {name} is already shown in another place. Show it here too':'Det som står ovanför {name} visas redan på ett annat ställe. Visa det här också','The same person in 2 spots in the tree, because two of their descendants had children together.':'Samma person på 2 ställen i trädet, för att två av personens ättlingar fick barn med varandra.',
  'How well the line is proved':'Så väl är förfäderna belagda','Every direct ancestor, by what has been read about them.':'Alla förfäder i rakt led, efter vad som har gått att läsa om dem.',
  'The earliest birth among those a page names':'Tidigast född av dem som en läst sida nämner','{name} is the earliest ancestor who is found in a page that has been read and whose year of birth is stated. Years marked “about” are left out.':'{name} är den tidigast födda av de förfäder som finns på en läst sida och har ett angivet födelseår. Ungefärliga årtal är inte med.',
  'The earliest unchecked lead':'Den tidigaste okontrollerade ledtråden','A published family tree says that {name} was born this year. No page has been read that confirms it.':'Ett publicerat släktträd uppger att {name} föddes det här året. Ingen läst sida bekräftar det.',
  'The longest life':'Det längsta livet','{names} reached the same age, the highest among the {n} ancestors whose days of birth and death are both known.':'{names} nådde samma ålder, den högsta bland de {n} förfäder vars födelsedag och dödsdag båda är kända.','{name} lived from {from} to {to}, longer than anybody else among the {n} ancestors whose days of birth and death are both known.':'{name} levde från {from} till {to}, längre än någon annan av de {n} förfäder vars födelsedag och dödsdag båda är kända.',
  'Turned eighty':'Fyllde åttio','So many of the {n} ancestors with known days of birth and death lived to be at least 80. Of these, {b} lived to be at least 90.':'Så många av de {n} förfäder som har känd födelsedag och dödsdag blev minst 80 år. Av dem blev {b} minst 90.','So many of the {n} ancestors with known days of birth and death lived to be at least 80.':'Så många av de {n} förfäder som har känd födelsedag och dödsdag blev minst 80 år.',
  'The most common names among the women':'Vanligast bland kvinnorna','The most common names among the men':'Vanligast bland männen',
  'Places they came from':'Platser de kom från','So many places are named as birthplace or home for {n} of the ancestors.':'Så många platser är angivna som födelseort eller hemort för {n} av förfäderna.','Most of them, {n}, belong to {place}.':'Flest, {n}, hör till {place}.',
  'The birthplace farthest away':'Födelseorten längst bort','{name} was born in {place}. The distance is measured in a straight line from {home}, where most of the ancestors were born or lived.':'{name} föddes i {place}. Avståndet är räknat fågelvägen från {home}, där flest av förfäderna föddes eller bodde.',
  'The longest line of fathers':'Raka fädernelinjen','From {start} the line goes from father to father without a gap, up to {name}.':'Från {start} går linjen från far till far utan avbrott, upp till {name}.','The longest line of mothers':'Raka mödernelinjen','From {start} the line goes from mother to mother without a gap, up to {name}.':'Från {start} går linjen från mor till mor utan avbrott, upp till {name}.','The next step is an unchecked lead.':'Nästa steg är en okontrollerad ledtråd.',
  'The largest family':'Den största familjen','The largest families':'De största familjerna','{a} and {b} have the most children in the archive.':'{a} och {b} har flest barn i arkivet.','{a} and {b} have the most children on this side of the family.':'{a} och {b} har flest barn på den här sidan av familjen.','The children were born between {from} and {to}.':'Barnen föddes mellan {from} och {to}.',
  '{n} couples have this many children, the most in the archive.':'{n} par har så många barn, flest i arkivet.','{n} couples have this many children, the most on this side of the family.':'{n} par har så många barn, flest på den här sidan av familjen.','Three of the couples are named here.':'Tre av paren visas här.',
  'The youngest and the oldest mother':'Den yngsta och den äldsta modern','The youngest and the oldest father':'Den yngsta och den äldsta fadern','Counted for {n} births in the direct line where both days are known.':'Räknat på {n} födslar i rakt led där båda födelsedagarna är kända.','{name}, when {child} was born in {year}':'{name}, när {child} föddes {year}',
  'Records in the archive':'Källor i arkivet','So many pages, books and pictures belong to the ancestors and their relatives.':'Så många sidor, böcker och bilder hör till förfäderna och deras släktingar.','The oldest page':'Den äldsta sidan','“{title}” is the page with the earliest date. Later copies and printed books are not counted.':'”{title}” är den sida som har det tidigaste datumet. Senare avskrifter och tryckta böcker är inte medräknade.',
  'Born on this day':'Födda den här dagen','{names} was born on today’s date.':'{names} föddes på dagens datum.','{names} were born on today’s date.':'{names} föddes på dagens datum.',
  // Tabs, views and menus
  'Tree':'Släktträd','Artifacts':'Källor','Timeline':'Tidslinje','Places':'Karta','Summary':'Berättelse',
  'Family Tree':'Släktträd','Family tree':'Släktträd','Main menu':'Huvudmeny','Language':'Språk',
  // How many ancestors stand above a person
  '{n} sure ancestor':'{n} säker förfader','{n} sure ancestors':'{n} säkra förfäder','{n} probable##above':['{n} trolig','{n} troliga'],'{n} unchecked##above':['{n} okontrollerad','{n} okontrollerade'],'Above {name}: {what}':'Ovanför {name}: {what}','{n} in all':'{n} tillsammans',
  'Confirmed or named in the church books all the way up from {name}.':'Bekräftade eller nämnda i kyrkböckerna hela vägen upp från {name}.','Somebody on the way up is only probable.':'Någon på vägen upp är bara trolig.','Somebody on the way up is an unchecked lead from other people’s trees.':'Någon på vägen upp är en okontrollerad ledtråd från andras träd.',
  'Print or download':'Skriv ut eller ladda ner',
  // The groups of the main menu
  'You and the tree':'Du och trädet','About the site':'Om arkivet','Do you know more?':'Vet du mer?','Work on the archive':'Arbeta med arkivet',
  'Search':'Sök','Add':'Lägg till','Person':'Person','Artifact':'Källa','Life event':'Livshändelse',
  '{n} profiles':['{n} person','{n} personer'],'{n} sources':['{n} källa','{n} källor'],
  'Return to the root':'Tillbaka till startpersonen','Research notebook':'Forskningsanteckningar',
  'Title and starting person':'Titel och startperson','Download full backup':'Ladda ner säkerhetskopia',
  'Export GEDCOM':'Exportera GEDCOM','Import GEDCOM or backup':'Importera GEDCOM eller säkerhetskopia',
  'Undo last change':'Ångra senaste ändringen',
  'Changes stay in this browser. The full backup includes photos and private notes.':'Ändringar sparas bara i den här webbläsaren. Säkerhetskopian innehåller även foton och privata anteckningar.',
  // Messages
  'Browser storage is unavailable. Download a backup before closing.':'Webbläsarens lagring är inte tillgänglig. Ladda ner en säkerhetskopia innan du stänger.',
  'Could not save in this browser. Download a backup before closing.':'Det gick inte att spara i webbläsaren. Ladda ner en säkerhetskopia innan du stänger.',
  'Change undone':'Ändringen är ångrad','Saved in this browser':'Sparat i den här webbläsaren',
  // Settings and import
  'Title':'Titel','Starting person':'Startperson','Cancel':'Avbryt','Save':'Spara','Close':'Stäng',
  'Couldn’t open this file':'Filen kunde inte öppnas',
  'Download current tree first':'Ladda ner det nuvarande trädet först','Import tree':'Importera trädet',
  // Person
  'Person details':'Uppgifter om personen','Back':'Tillbaka','Close person':'Stäng personen','Show in tree':'Visa i trädet','Edit':'Redigera',
  'Story':'Berättelse','Family':'Familj','Sources':'Källor','Notes':'Anteckningar',
  '{n} family paths to {name}':['{n} släktlinje till {name}','{n} släktlinjer till {name}'],
  '{n} family path to {name}':'{n} släktlinje till {name}',
  'No story recorded yet.':'Ingen berättelse ännu.','Proof of parents':'Belägg för föräldrarna','Facts':'Fakta','Links':'Länkar',
  'Add source':'Lägg till källa','Life events':'Livshändelser','Add event':'Lägg till händelse','Undated':'Odaterad',
  'Dates and places are still open.':'Datum och platser är ännu inte kända.',
  'Parents':'Föräldrar','father':'far','mother':'mor','Add father':'Lägg till far','Add mother':'Lägg till mor',
  'Add father of {name}':'Lägg till far till {name}','Add mother of {name}':'Lägg till mor till {name}',
  'Spouse':'Make eller maka','Children':'Barn','Evidence and context':'Belägg och sammanhang','Add a source':'Lägg till en källa',
  'Research notes':'Forskningsanteckningar','No notes yet.':'Inga anteckningar ännu.','Edit notes':'Redigera anteckningar',
  // Search
  'Search archive':'Sök i arkivet','Search people, places and records':'Sök personer, platser och källor','Close search':'Stäng sökningen',
  'People':'Personer','Events':'Händelser','No results. Try a surname, year or place.':'Inga träffar. Prova ett efternamn, ett årtal eller en plats.',
  // Research notebook
  'Close notebook':'Stäng anteckningarna',
  'These are working notes. A match needs a record that connects a child to a parent.':'Det här är arbetsanteckningar. En träff behöver en källa som knyter ett barn till en förälder.',
  'Swedish archives':'Svenska arkiv','Birth, marriage and death extracts':'Utdrag ur födelse-, vigsel- och dödböcker',
  'Riksarkivet · Search by parish and year':'Riksarkivet · Sök på församling och år','Historic church registers':'Äldre kyrkböcker',
  'Släktdata · Search transcribed names':'Släktdata · Sök bland avskrivna namn','Newspaper notices':'Tidningsnotiser',
  'Kungliga biblioteket · Historic newspapers':'Kungliga biblioteket · Äldre tidningar','Burials':'Gravar',
  'SvenskaGravar · Search by name and place':'SvenskaGravar · Sök på namn och plats',
  'Each link opens an external archive. No family names are sent with the link.':'Länkarna öppnar externa arkiv. Inga släktnamn skickas med.',
  // Tree
  'Zoom out':'Zooma ut','Zoom in':'Zooma in','Reset zoom':'Återställ zoomen','Fit to window':'Anpassa till fönstret',
  'Show all siblings':'Visa alla syskon','Fold siblings':'Fäll ihop syskon','Show all parents':'Visa alla föräldrar','Fold parents':'Fäll ihop föräldrar','All parents, {n} generations back':'Alla föräldrar {n} led bakåt','Show all parents, {n} generations back':'Visa alla föräldrar {n} led bakåt','{n} siblings':'{n} syskon','Hide the brothers and sisters of {name}':'Dölj syskonen till {name}','Both: {a} and {b}':'Båda: {a} och {b}','{list} and {last}##names':'{list} och {last}','Her parents':'Hennes föräldrar','His parents':'Hans föräldrar','Show parents':'Visa föräldrar','Hide parents':'Dölj föräldrar','Hide her parents':'Dölj hennes föräldrar','Hide his parents':'Dölj hans föräldrar','Show hers':'Visa hennes','Show his':'Visa hans','Hide hers':'Dölj hennes','Hide his':'Dölj hans','Hide the parents of {name}':'Dölj föräldrarna till {name}','Parents above each card':'Föräldrar ovanför varje kort','One line':'En linje','Both parents':'Bådas föräldrar',
  'Her line':'Hennes linje','His line':'Hans linje','Whole tree':'Hela trädet','Overview':'Översikt','{shown} of {all} ancestors':'{shown} av {all} förfäder','{n} line, {shown} of {all} ancestors':'{n} linje, {shown} av {all} förfäder','{n} lines, {shown} of {all} ancestors':'{n} linjer, {shown} av {all} förfäder','All {n} ancestors':'Alla {n} förfäder','Show all##ancestors':'Visa alla','Show all {n} ancestors':'Visa alla {n} förfäder','Back to the lines':'Tillbaka till linjerna','The whole tree':'Hela trädet','To {name}':'Till {name}','Fewer generations':'Färre generationer','More generations':'Fler generationer','Generations':'Generationer','{n} of {all}':'{n} av {all}','All##generations':'Alla','Both sides':'Alla sidor',
  'Full screen':'Helskärm','Leave full screen':'Stäng helskärm','Show more controls':'Visa fler reglage','Show fewer controls':'Visa färre reglage','Go to the parents of {name}':'Gå till föräldrarna till {name}','Go to the child: {name}':'Gå till barnet: {name}',
  'Same mother':'Samma mor','Same father':'Samma far','{name} brothers and sisters':'{name} syskon',
  'probable':'trolig','lead, unchecked':'okontrollerad ledtråd','unchecked lead, could be wrong':'okontrollerad ledtråd, kan vara fel',
  'Interactive family tree':'Interaktivt släktträd','You':'Du','Tree focus':'Trädets utgångspunkt',
  'Grey with a dashed edge: an unchecked lead from a published family tree. Not a 100% connection. It could be wrong.':'Grått med streckad kant: okontrollerad ledtråd från ett publicerat släktträd. Kopplingen är inte hundraprocentig och kan vara fel.',
  'Back to {name}':'Tillbaka till {name}','{n} generations':['{n} generation','{n} generationer'],'All generations':'Alla generationer',
  'Fan chart':'Halvcirkel','Pedigree':'Förfäder',
  'Countries':'Länder','{n} country':'{n} land','{n} countries':'{n} länder','{n} countries chosen':'{n} länder valda','Choose a country to light up everybody who was born there.':'Välj ett land för att lyfta fram alla som är födda där.','{n} of them probably':'varav {n} troligen','{n} ancestor without a known country':'{n} förfader utan känt land','{n} ancestors without a known country':'{n} förfäder utan känt land','Where no birthplace is known, the country where somebody lived counts.':'Saknas födelseort räknas landet där personen levde.','Unchecked leads are not counted.':'Okontrollerade räknas inte.','The countries follow today’s borders, not those of the time.':'Länderna följer dagens gränser, inte dåtidens.','Show everybody the same':'Visa alla lika',
  'Filter##tree':'Filter','Who is shown':'Vilka som visas','Everybody##trust':'Alla','Without the unchecked':'Utan okontrollerade','Only the sure':'Bara säkra','Also what is only a lead from a published family tree.':'Även det som bara är en ledtråd från ett publicerat släktträd.','Lines stop where only an unchecked lead goes on.':'Linjerna slutar där bara en okontrollerad ledtråd går vidare.','Lines go only as far as every step is proved in a source, or told by the family.':'Linjerna går bara så långt som varje led är belagt i en källa eller berättat av familjen.','{n} ancestor is hidden.':'{n} förfader är dold.','{n} ancestors are hidden.':'{n} förfäder är dolda.',
  'View':'Visning','Shape':'Form','Generations':'Generationer','All {n}':'Alla {n}',
  'What it rests on':'Vad det bygger på','What is missing':'Vad som saknas','The archive does not say what is missing.':'Arkivet säger inte vad som saknas.','Where the name comes from':'Varifrån namnet kommer','What would confirm it':'Vad som skulle bekräfta det',
  'This part could not be fetched.':'Den här delen kunde inte hämtas.','Try again':'Försök igen',
  'Sources of the map':'Kartans källor','Parishes in 1900 and the borders of Sweden: swehist 1.1.1 by Johan Junkka (2026), CC BY 4.0, based on Riksarkivet, Historiska GIS-kartor. Simplified here.':'Socknar år 1900 och Sveriges gränser: swehist 1.1.1 av Johan Junkka (2026), CC BY 4.0, efter Riksarkivet, Historiska GIS-kartor. Förenklade här.','Coast, lakes and rivers: GSHHG 2.3.7 by P. Wessel and W. H. F. Smith, LGPL 3 or later.':'Kust, sjöar och floder: GSHHG 2.3.7 av P. Wessel och W. H. F. Smith, LGPL 3 eller senare.','Countries, regions abroad and cities: Natural Earth, public domain.':'Länder, regioner utomlands och städer: Natural Earth, fri för alla.','Swedish towns and today’s counties: Statistics Sweden, CC0.':'Svenska tätorter och dagens län: SCB, CC0.',
  'Confirmed':'Bekräftad','Named':'Nämnd','Probable##mark':'Trolig','Unchecked##mark':'Okontrollerad','unchecked lead':'okontrollerad ledtråd',
  'Show the parents of {name}':'Visa föräldrarna till {name}','Hide the ancestors of {name}':'Dölj förfäderna till {name}',
  // Called name, family accounts, the reader's own changes
  'Called name':'Tilltalsnamn','Called {name}':'Tilltalsnamn: {name}','Family##mark':'Familjen','told by the family':'uppgift från familjen',
  'My changes':'Mina ändringar','Empty':'Tomt','A picture':'En bild','Added by you':'Tillagt av dig','Removed by you':'Borttaget av dig','The archive:':'Arkivet:',
  'You have not changed anything in the archive.':'Du har inte ändrat något i arkivet.',
  'Saved in this browser only. They come along when the archive gets new research.':'De är bara sparade i den här webbläsaren. De följer med när arkivet får ny forskning.',
  'Drop this change':'Ta bort ändringen','Drop the change to {name}':'Ta bort ändringen av {name}','Drop all my changes':'Ta bort alla mina ändringar','Drop all':'Ta bort alla',
  'Drop all your changes ({n})? The archive is then shown without them.':'Ta bort alla dina ändringar ({n})? Arkivet visas då utan dem.',
  'The change is dropped':'Ändringen är borttagen','Your changes are dropped':'Dina ändringar är borttagna',
  'Your own changes came along to the new version':'Dina egna ändringar följde med till den nya versionen',
  // The line of descent
  'Choose a line':'Välj linje','{name} line':'{name} linje','Father’s line':'Fars linje','Mother’s line':'Mors linje','Descendants of {name}':'Ättlingar till {name}','The line of {name}':'Linjen från {name}','The line to {name}':'Linjen till {name}',
  'From {first} to {last}, {n} generations':'Från {first} till {last}, {n} generationer','Follow her line':'Följ hennes linje','Follow his line':'Följ hans linje','Follow her line upwards: {name}':'Följ hennes linje uppåt: {name}','Follow his line upwards: {name}':'Följ hans linje uppåt: {name}',
  '+{n} siblings':'+{n} syskon','Show the brothers and sisters of {name}':'Visa syskonen till {name}','Hide the relatives of {name}':'Dölj släktingarna till {name}','married to {name}':'gift med {name}','with {name}':'med {name}',
  // The orientation line and the people beside an ancestor
  '{name} ancestors':'{name} förfäder','From {first} to {last}':'Från {first} till {last}','{year}s':'{year}-talet','The oldest one is an unchecked lead':'Den äldsta är en okontrollerad ledtråd',
  'Generations: {n} of {all}':'Generationer: {n} av {all}','{n} children':'{n} barn','Siblings':'Syskon','Father’s siblings':'Fars syskon','Mother’s siblings':'Mors syskon','Cousins':'Kusiner',
  'Open the person':'Öppna personen','Show in the descendant tree':'Visa i släktlinjerna','The family of {name}':'Familjen till {name}','No brothers or sisters in the archive.':'Inga syskon i arkivet.',
  'Show the family of {name}':'Visa familjen till {name}',
  // Descendant tree
  'Descendant tree':'Släktlinjer','Show descendants':'Visa ättlingar',  'Print':'Skriv ut','+{n} children':'+{n} barn','Show the children of {name}':'Visa barnen till {name}',
  'Two rings: the wedding is in the archive. A line without rings: two parents whose wedding is not in the archive.':'Två ringar: vigseln finns i arkivet. Streck utan ringar: föräldrar vars vigsel inte finns i arkivet.',
  'Born':'Född','Died':'Död','Birthplace':'Födelseort','See sources':'Se källor','Photos':'Foton','Open album':'Öppna album',
  'Born in {place}':'Född i {place}','Show the wedding of {a} and {b}':'Visa vigseln för {a} och {b}','No source in the archive.':'Ingen källa i arkivet.','Married: tap the rings to see the wedding':'Gifta. Tryck på ringarna för att se vigseln',
  'The colour at the edge: which grandparent’s side':'Färgen i kanten visar vilken sida av släkten','The colour of a card: which grandparent’s side':'Kortets färg visar vilken sida av släkten','{name}, the parents, and people on both sides':'{name}, föräldrarna och de som hör till båda sidor',
  'Child':'Barn','Brother':'Bror','Sister':'Syster','Sibling':'Syskon','Half-sibling':'Halvsyskon','Sibling’s child':'Syskonbarn','Cousin':'Kusin',
  'Uncle##father':'Farbror','Aunt##father':'Faster','Uncle or aunt##father':'Farbror/faster','Uncle##mother':'Morbror','Aunt##mother':'Moster','Uncle or aunt##mother':'Morbror/moster',
  '{name} brother':'{name} bror','{name} sister':'{name} syster','{name} sibling':'{name} syskon',
  '{n} sister':'{n} syster','{n} sisters':'{n} systrar','{n} brother':'{n} bror','{n} brothers':'{n} bröder','{n} sibling':'{n} syskon',
  'brother':'bror','sister':'syster','sibling':'syskon','half-brother':'halvbror','half-sister':'halvsyster','half-sibling':'halvsyskon',
  '{name} half-brother':'{name} halvbror','{name} half-sister':'{name} halvsyster','{name} half-sibling':'{name} halvsyskon',
  // Sides of the family
  'All##sides':'Alla','{name} side':'{name} sida','Side of the family':'Sida av släkten','{n} more on other sides':'{n} till på andra sidor',
  // Choosers, search and menu
  'Search for a person':'Sök en person','Search for a source':'Sök en källa','Remove {name}':'Ta bort {name}','No matches.':'Inga träffar.',
  'Show more':'Visa fler','Searching…':'Söker …','Show all sources':'Visa alla källor','Files':'Filer',
  // Gallery and record pages
  'Source':'Källa','Gallery':'Galleri','Index':'Register','Add the first source':'Lägg till den första källan',
  'Artifact viewer':'Källvisning','Open original source':'Öppna originalkällan','Edit source':'Redigera källan','Source information':'Information om källan',
  'Close viewer':'Stäng visningen','Previous source':'Föregående källa','Next source':'Nästa källa','Compare documents':'Jämför källor',
  'Compare with another scan':'Jämför med en annan bild','Selected text':'Utvald text','View original':'Visa originalet',
  'Modern Swedish':'Modern svenska','Original':'Original','English':'Engelska','Translation':'Översättning',
  'Not translated yet':'Inte översatt än','Some texts are not translated yet.':'Vissa texter är inte översatta än.',
  // Timeline and story
  'Stories':'Berättelser','All events':'Alla händelser','Add an event':'Lägg till en händelse','Chapter {n}':'Kapitel {n}',
  'Add a story to a life event to start the first chapter.':'Skriv en berättelse till en livshändelse för att börja på första kapitlet.',
  'Family register':'Personregister','Links and resources':'Länkar och resurser','Add story':'Lägg till berättelse','Download':'Ladda ner',
  'Print or save PDF':'Skriv ut eller spara som PDF','Text file':'Textfil',
  // Map
  'North America':'Nordamerika','South America':'Sydamerika','Europe':'Europa','Africa':'Afrika','Asia':'Asien','Australia':'Australien',
  'Probably born in {place}':'Troligen född i {place}','Parents from {a} and {b}':'Föräldrar från {a} och {b}','France':'Frankrike','Slovakia':'Slovakien','Sweden':'Sverige','Norway':'Norge','Finland':'Finland','Denmark':'Danmark','Germany':'Tyskland','United Kingdom':'Storbritannien','Baltic Sea':'Östersjön',
  'Lived here':'Bodde här','Dates unknown':'Okända datum','Date unknown':'Okänt datum','Unknown':'Okänt','Unknown place':'Okänd plats',
  '{n} place':'{n} plats','{n} places':'{n} platser','{n} event':'{n} händelse','{n} events':'{n} händelser','{n} person':'{n} person','{n} people':'{n} personer',
  'Year range':'Årsintervall','Clear':'Rensa','From':'Från','To':'Till','Earliest':'Tidigast','Latest':'Senast','All years':'Alla år',
  'No places for this year range.':'Inga platser för de här åren.','No events for this year range.':'Inga händelser för de här åren.',
  'Add location':'Lägg till läge','Edit location':'Redigera läge','Attached records':'Kopplade källor','Records':'Källor',
  'Filter place details':'Välj vad som visas om platsen','No additional details.':'Inga fler uppgifter.',
  'No people linked to these events.':'Inga personer är kopplade till händelserna.','Family places':'Släktens platser',
  'Map of family places. Use arrow keys to pan and plus or minus to zoom.':'Karta över släktens platser. Flytta kartan med piltangenterna och zooma med plus eller minus.',
  'Map controls':'Kartverktyg','Filter by year':'Filtrera på år','List places':'Visa platser i lista','Fit places in view':'Visa alla platser',
  'Close places panel':'Stäng platspanelen','Nearby places':'Närliggande platser','Places##list':'Platser',
  // Editor
  'Add person':'Lägg till person','Add record':'Lägg till källa','Add place':'Lägg till plats',
  'Edit person':'Redigera person','Edit record':'Redigera källa','Edit event':'Redigera händelse','Edit place':'Redigera plats',
  'e.g. 1857 or c. 1900':'t.ex. 1857 eller ca 1900','Choose a person':'Välj en person','Unknown##parent':'Okänd',
  'Close editor':'Stäng redigeringen','Parent':'Förälder','Add a new person':'Lägg till en ny person','Choose an existing person':'Välj en befintlig person',
  'Existing person':'Befintlig person','Full name':'Fullständigt namn','Birth date':'Födelsedatum','Death date':'Dödsdatum','Status':'Status','Father':'Far','Mother':'Mor',
  'Facts (one per line)':'Fakta (en per rad)','Links (Label | URL | note, one per line)':'Länkar (namn | webbadress | kommentar, en per rad)',
  'Photo':'Foto','Image':'Bild','Photo preview':'Förhandsvisning av foto','Image preview':'Förhandsvisning av bild','Upload photo':'Ladda upp foto','Upload image':'Ladda upp bild',
  'Remove':'Ta bort','Reading image…':'Läser in bilden…','Record type':'Typ av källa','Date':'Datum','Description':'Beskrivning','Citation':'Källhänvisning',
  'Source URL':'Källans webbadress','Original language':'Originalspråk','Original text':'Originaltext','English translation':'Engelsk översättning',
  'Place':'Plats','No records yet.':'Inga källor ännu.','Linked people':'Kopplade personer','No people yet.':'Inga personer ännu.',
  'Place name':'Platsnamn','Latitude':'Latitud','Longitude':'Longitud',
  'The archive texts are stored in English. A text you change replaces the Swedish translation of that field.':'Arkivets texter är lagrade på engelska. En text som du ändrar ersätter den svenska översättningen av det fältet.',
  // Error messages (thrown in English by Editor.jsx and model.js, translated by terr)
  'Choose a PNG, JPEG, WebP or GIF image.':'Välj en bild i formatet PNG, JPEG, WebP eller GIF.',
  'Could not read the image. Choose a file to try again.':'Bilden kunde inte läsas. Välj en fil och försök igen.',
  'Choose an existing parent.':'Välj en befintlig förälder.','A place with this name already exists.':'Det finns redan en plats med det namnet.',
  'Enter both latitude and longitude.':'Ange både latitud och longitud.',
  'Enter a valid website address starting with http:// or https://.':'Ange en giltig webbadress som börjar med http:// eller https://.',
  'Could not save your changes.':'Ändringarna kunde inte sparas.','This file needs a starting person.':'Filen behöver en startperson.',
  'Missing a name or title.':'Ett namn eller en titel saknas.','Check the map coordinates.':'Kontrollera kartans koordinater.',
  'A parent is missing from this tree.':'En förälder saknas i trädet.','A person cannot be their own ancestor.':'En person kan inte vara sin egen förfader.',
  'Choose a different person for each parent.':'Välj olika personer som föräldrar.',
  'The file could not be read.':'Filen kunde inte läsas. Välj en säkerhetskopia (.json) eller en GEDCOM-fil (.ged).',
  // The map: who lives at a place today, and the heading over the others there
  'Lives here':'Bor här','Others##place':'Övriga',
  // The bars of the whole tree: people whose name has no room (Bars.jsx).
  'A bar = no room for the name. Point or zoom in.':'Streck = namnet får inte plats. Peka eller zooma in.','A bar = no room for the name. Tap or zoom in.':'Streck = namnet får inte plats. Tryck eller zooma in.','or##bars':'eller',
  'Where a name has no room there is a bar. Whole: confirmed or named. Dashed: probable. Dotted: unchecked.':'Där namnet inte får plats står ett streck. Helt: bekräftad eller nämnd. Streckat: trolig. Prickat: okontrollerad.',
}
// Fixed values in the data. They are stored in English and shown through val(); stored() maps them back.
const VALUES={
  'Confirmed in parish records':'Bekräftad i kyrkböckerna','Named in a parish record':'Nämnd i en kyrkbok','Probable':'Trolig',
  'Lead from a published tree, not checked':'Ledtråd från publicerat släktträd, inte kontrollerad','Family account':'Uppgift från familjen','Imported':'Importerad',
  'Birth register':'Födelsebok','Household register':'Husförhörslängd','Death register':'Dödbok','Marriage register':'Vigselbok','Estate inventory':'Bouppteckning',
  'Photograph':'Fotografi','Tax list':'Mantalslängd','Court record':'Dombok','Military roll':'Militärrulla','Moving list':'Flyttlängd','Book or transcript':'Bok eller avskrift',
  'Historical map':'Historisk karta','Burial register':'Begravningsbok','Loose note':'Lös anteckning','Magazine':'Tidning','Baptism index':'Dopregister','Census':'Folkräkning','Newspaper index':'Tidningsregister',
  'Original record':'Originalhandling','Printed transcript':'Tryckt avskrift','Supporting':'Stödjande källa','Local history':'Lokalhistoria','Regional lead':'Regional ledtråd','Later note':'Senare anteckning','Probable match':'Trolig träff',
  'Family story':'Släktberättelse','Parish record':'Kyrkbok','Swedish':'Svenska','Norwegian':'Norska','English':'Engelska','English · paraphrase':'Engelska · omskrivning',
  // Event titles, also those made by the GEDCOM import
  'Birth':'Födelse','Death':'Död','Marriage':'Vigsel','Burial':'Begravning','Baptism':'Dop','Christening':'Dop','Residence':'Bostad','Emigration':'Utvandring','Immigration':'Invandring',
  'Divorce':'Skilsmässa','Occupation':'Yrke','Event':'Händelse','Adoption':'Adoption','Graduation':'Examen','Retirement':'Pension','Naturalization':'Medborgarskap','Probate':'Bouppteckning','Will':'Testamente','Source':'Källa',
  // Archive titles
  'Family Tree':'Släktträd','Imported family tree':'Importerat släktträd',
}
const PLACES={'France':'Frankrike','Norway':'Norge','Finland':'Finland','Denmark':'Danmark','Germany':'Tyskland'}

// Names in the data that are English words. Real names are never translated.
const ROLES={'Dad':'Pappa','Mom':'Mamma'}
// What the archive has put behind a name to tell people apart: 'Anna at Solhöjden', 'Brita, wife of Olof'.
const BEHIND=[[/ the (?:elder|older)\b/,' den äldre'],[/ the younger\b/,' den yngre'],[/, wife at /,', hustru i '],[/, wife of /,', hustru till '],[/, mother of /,', mor till '],[/ (?:at|in|of) (?=\p{Lu})/u,' i '],[/ from (?=\p{Lu})/u,' från ']],swedishNames=new Map()
const swedishName=name=>{let x=swedishNames.get(name);if(x===undefined) {x=own(ROLES,name)??BEHIND.reduce((s,[a,b])=>s.replace(a,b),name);swedishNames.set(name,x)}return x}

// Words that come with a part of the app that is fetched later (bookwords.js).
export const addWords=words=>Object.assign(UI,words)
const fill=(s,vars)=>vars?s.replace(/\{(\w+)\}/g,(all,k)=>vars[k]??all):s
// The English reader's word where it is another than the key. The keys are also the names of the views in saved state, so they stay.
const EN={'Generation 1 is the parents. For each generation back the number of places doubles. The sure ones come first, then the probable and the unchecked. Somebody who stands in two spots is counted twice.':'Generation 1 is the parents. For each generation back the number of spots doubles. The sure ones come first, then the probable and the unchecked. Somebody who stands in two spots is counted twice.','In generation {n}: {sure} of {all} places.':'In generation {n}: {sure} of {all} spots.','Every place is sure up to generation {n}':'Every spot is sure up to generation {n}','How they know':'How they know:','Artifacts':'Sources','Artifact':'Source','Artifact viewer':'Source viewer','Summary':'Story','Places':'Map','Pedigree':'Ancestors','Fan chart':'Half circle','Descendant tree':'Family lines','Show in the descendant tree':'Show in family lines','Show {name} in the fan chart':'Show {name} in the half circle'}
export function t(key,vars) {
  if(key==null) return ''
  const english=EN[key]??key.split('##')[0]
  if(lang==='en') return fill(english,vars)
  const hit=sv.ui?.[key]??UI[key]??english
  return fill(Array.isArray(hit)?hit[vars?.n===1?0:1]:hit,vars)
}
const own=(map,key)=>Object.hasOwn(map,key)?map[key]:undefined
const backwards=map=>{const out={};for(const [en,s] of Object.entries(map))out[s]??=en;return out}
const VALUES_BACK=backwards(VALUES),PLACES_BACK=backwards({...PLACES,...sv.places})
export const val=x=>lang==='sv'&&x?own(VALUES,x)??own(sv.ui||{},x)??x:x
export const place=x=>lang==='sv'&&x?own(sv.places||{},x)??own(PLACES,x)??x:x
// Berndts, Nils.
export const whose=name=>lang==='sv'?(/[sxz]$/i.test(name)?name:name+'s'):name+'’s'
// The name a person is called by: the field called when it is set, otherwise the first word of the name. Used wherever a name is shortened.
// A first word that also is a role ('Syster Anna Maria', as some registers have it) is passed over, so that nobody is shown as a role.
const ROLE=/^(syster|bror|broder|mor|moder|far|fader|fru|herr|änka|änkan|piga|pigan|dräng|drängen|hustru|sister|brother|mother|father|mrs|mr|widow|wife)$/i
export const callName=p=>{if(p.called) return p.called;const words=named(p).trim().split(/\s+/);return (words.length>2&&ROLE.test(words[0])?words[1]:words[0]).replace(/[,;]$/,'')}
export const initialsOf=p=>{const words=named(p).trim().split(/\s+/);words[0]=callName(p);return initials(words.join(' '))}
// The name where space is tight, in all three tree views and in the lists beside them: the called name and the family name.
// The full name stands on the person's own page, in the register and when the pointer rests on the name. Without a called name nothing is shortened.
export const shortName=p=>{
  if(!p.called) return named(p)
  const words=named(p).replace(/\s*\(.*?\)\s*$/,'').trim().split(/\s+/)
  if(words.length<2) return p.called
  let i=words.length-1;while(i>1&&/^(von|af|av|de|van|der|la)$/i.test(words[i-1])) i--
  return p.called+' '+words.slice(i).join(' ')
}
export const named=p=>lang==='sv'&&p.name?swedishName(p.name):p.name
// What to store for a text typed in the editor in Swedish mode.
export const stored={
  value:x=>lang==='sv'?own(VALUES_BACK,x)??x:x,
  place:x=>lang==='sv'?own(PLACES_BACK,x)??x:x,
  date:x=>lang==='sv'?dateToEnglish(x):x,
}

export const cmp=(a,b)=>lang==='sv'?a.localeCompare(b,'sv'):a.localeCompare(b)

const NAMES={people:'personer',events:'händelser',records:'källor',places:'platser'}
export function terr(message,fallback='Could not save your changes.') {
  if(lang==='en'||Object.hasOwn(UI,message)) return t(message)
  let m
  if((m=/^Missing (\w+) in this file\.$/.exec(message))) return `Filen saknar uppgifter om ${NAMES[m[1]]||m[1]}.`
  if((m=/^Missing or repeated identifier in (\w+)\.$/.exec(message))) return `Ett id saknas eller upprepas bland ${NAMES[m[1]]||m[1]}.`
  if((m=/^Invalid links in (\w+)\.$/.exec(message))) return `Ogiltiga kopplingar bland ${NAMES[m[1]]||m[1]}.`
  if((m=/^Invalid (\w+) in (\w+)\.$/.exec(message))) return `Ogiltigt värde i fältet ”${m[1]}” bland ${NAMES[m[2]]||m[2]}.`
  return t(fallback)
}

// Archive texts: the Swedish overlay, unless the reader has changed the field.
let base
const original=(kind,item)=>{
  if(!base) {
    base={}
    for(const k of ['people','records','events']) base[k]=new Map(seed[k].map(x=>[x.id,x]))
    base.resources=new Map((seed.resources||[]).map(x=>[x.title,x]))
  }
  return base[kind].get(kind==='resources'?item.title:item.id)
}
const untouched=(kind,item,field)=>{const b=original(kind,item);return !!b&&(b[field]||'')===(item[field]||'')}
export const edited=(kind,item,field)=>!!original(kind,item)&&!untouched(kind,item,field)
export function overlay(kind,item,field) {
  if(lang!=='sv'||!item?.[field]) return undefined
  const text=sv[kind]?.[kind==='resources'?item.title:item.id]?.[field]
  if(!text?.length||!untouched(kind,item,field)) return undefined
  if(!Array.isArray(text)) return text
  const lines=item[field].split('\n').filter(Boolean)
  if(lines.length!==text.length) return undefined
  if(field!=='links') return text.join('\n')
  return lines.map((line,i)=>[text[i],...line.split(' | ').slice(1)].join(' | ')).join('\n')
}
export function loc(kind,item,field) {
  const text=overlay(kind,item,field)
  if(text!==undefined) return text
  return field==='title'?val(item?.[field]):item?.[field]
}
// True when a text falls back to English in Swedish mode. A text the reader has written is never marked.
export const untranslated=(kind,item,field)=>lang==='sv'&&!!item?.[field]&&overlay(kind,item,field)===undefined&&untouched(kind,item,field)

// Dates. A date with a word that is not in the list is shown as it is stored.
const MONTHS=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december']
const SHORT=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const LONG=['January','February','March','April','May','June','July','August','September','October','November','December']
const WORDS={c:'ca',ca:'ca',circa:'ca',abt:'omkring',about:'omkring',around:'omkring',before:'före',bef:'före',after:'efter',aft:'efter',or:'eller',and:'och',between:'mellan',bet:'mellan',
  to:'till',from:'från',until:'till',later:'senare',early:'början av',late:'slutet av',undated:'odaterad',drawing:'teckning',spring:'våren',summer:'sommaren',autumn:'hösten',winter:'vintern',unknown:'okänt'}
MONTHS.forEach((m,i)=>{WORDS[SHORT[i].toLowerCase()]=m;WORDS[LONG[i].toLowerCase()]=m});WORDS.sept='september'
const like=(from,to)=>/^\p{Lu}/u.test(from)?to[0].toUpperCase()+to.slice(1):to
const kept=(memo,key,make)=>{let x=memo.get(key);if(x===undefined)memo.set(key,x=make(key));return x}
const shownDates=new Map(),shownCitations=new Map()
export const showDate=date=>lang==='en'||!date?date:kept(shownDates,date,swedishDate)
function swedishDate(date) {
  let known=true
  const s=/\bfrom\b/i.test(date)?date:date.replace(/(\d{4})(?: to |-)(\d{4})(?![\ds])/g,'$1–$2')
  const out=s.replace(/(\d{3}0)s\b|[\p{L}]+\.?/gu,(word,decade)=>{
    if(decade) return decade+'-talet'
    const to=own(WORDS,word.replace('.','').toLowerCase())
    if(!to) known=false
    return !to?word:MONTHS.includes(to)?to:like(word,to)
  })
  return known?out:date
}
const BACK={ca:'c.',cirka:'c.',omkring:'about',före:'before',efter:'after',eller:'or',och:'and',mellan:'between',till:'to',från:'from',senare:'later',odaterad:'undated',teckning:'drawing',våren:'spring',sommaren:'summer',hösten:'autumn',vintern:'winter',okänt:'unknown',tidigt:'early',sent:'late'}
MONTHS.forEach((m,i)=>{BACK[m]=SHORT[i];BACK[m.slice(0,3)]=SHORT[i]});BACK.sept='Sep'
function dateToEnglish(text) {
  let known=true
  const s=text.replace(/början av/gi,m=>like(m,'tidigt')).replace(/slutet av/gi,m=>like(m,'sent'))
  const out=s.replace(/(\d{3}0)-tal(?:et)?|[\p{L}]+\.?/gu,(word,decade)=>{
    if(decade) return decade+'s'
    const to=own(BACK,word.replace('.','').toLowerCase())
    if(!to) known=false
    return !to?word:to==='c.'?to:like(word,to)
  })
  return known?out:text
}

// Citations are not in the overlay. Only the recurring terms of the archive's own citations are replaced.
const CITE=[
  [/\bInvented example, not a real source\b/,'Påhittat exempel, inte en verklig källa'],
  [/\bpp?\. ?(?=\d)/g,'s. '],[/\bPDF page (?=\d)/g,'PDF-sida '],[/\bpage (?=\d)/g,'sida '],[/\bimages? (?=\d)/g,'bild '],[/\bregister nos?\. (?=\d)/g,'register nr '],[/\bnos?\. ?(?=\d)/g,'nr '],[/\bentry (?=\d)/g,'notis '],[/\bvol\. (?=\d)/g,'vol. '],
  [/\bSCB birth extracts\b/g,'SCB:s födelseutdrag'],[/\bSCB marriage extracts\b/g,'SCB:s vigselutdrag'],[/\bSCB death extracts\b/g,'SCB:s dödsutdrag'],
  [/\blast entry on the right page\b/g,'sista notisen på högra sidan'],[/\blast entry on the left page\b/g,'sista notisen på vänstra sidan'],[/\blast entry on the page\b/g,'sista notisen på sidan'],
  [/\bfirst entry\b/g,'första notisen'],[/\bsecond entry\b/g,'andra notisen'],[/\bthird entry\b/g,'tredje notisen'],[/\blast entry\b/g,'sista notisen'],
  [/\bright page\b/g,'högra sidan'],[/\bleft page\b/g,'vänstra sidan'],[/\bfinal page\b/g,'sista sidan'],[/\bbottom right\b/g,'längst ner till höger'],[/\bbottom left\b/g,'längst ner till vänster'],[/\btop left\b/g,'högst upp till vänster'],[/\btop right\b/g,'högst upp till höger'],
  [/, right(?=,| ·|$)/g,', höger'],[/, left(?=,| ·|$)/g,', vänster'],
  [/\bphotographer unknown\b/g,'okänd fotograf'],[/\bphotographer not stated\b/g,'fotograf ej angiven'],[/\bpublic domain\b(?! mark)/gi,'fri att använda'],[/\blicence: contact the museum\b/g,'licens: kontakta museet'],
  [/\bchurch book\b/g,'kyrkbok'],[/\bcourt book\b/g,'dombok'],[/\bcommunion register\b/g,'kommunionlängd'],[/\bTranscript, /g,'Avskrift, '],[/\btranscript by\b/g,'avskrift av'],
  [/\bbaptisms and marriages (?=\d)/g,'dop och vigslar '],[/\bdeaths and burials\b/g,'döda och begravda'],[/\bbanns of (?=\d)/g,'lysningar '],[/\bmarriages (?=\d)/g,'vigslar '],[/\bbanns (?=\d)/g,'lysningar '],[/\bdeaths of (?=\d)/g,'döda '],[/\bdeaths (?=\d)/g,'döda '],[/(\d) and (?=\d)/g,'$1 och '],
  [/\blicence not stated\b/g,'licens ej angiven'],[/\blicence not checked\b/g,'licens ej kontrollerad'],[/\bphoto of an old drawing\b/g,'foto av en gammal teckning'],[/\bphoto (?=\p{Lu})/gu,'foto '],[/\bpencil drawing by\b/g,'blyertsteckning av'],[/\bdrawing by\b/g,'teckning av'],[/\bpostcard by\b/g,'vykort av'],
  [/\bPersonal recollection\b/g,'Egen berättelse'],[/\bseller’s photograph\b/g,'säljarens foto'],[/\bData from Lantmäteriet\b/g,'Uppgifter från Lantmäteriet'],
  [/\bmarriage column\b/g,'vigselkolumnen'],[/\bfirst column\b/g,'första kolumnen'],[/\bsecond column\b/g,'andra kolumnen'],[/\blast column\b/g,'sista kolumnen'],[/\blower right\b/g,'nere till höger'],[/\bleft margin\b/g,'vänstra marginalen'],[/\btop line of\b/g,'översta raden på'],
  [/\bFamily papers\b/g,'Familjens papper'],
  [/\bdrawn by\b/g,'tecknad av'],[/\bengraving by\b/g,'gravyr av'],[/\betching by\b/g,'etsning av'],
]
const MONTH_IN_TEXT=new RegExp('\\b('+LONG.join('|')+')\\b(?= \\d|,| ·|$)','g')
export function cite(r) {
  if(lang==='en'||!r?.citation||!untouched('records',r,'citation')) return r?.citation
  return kept(shownCitations,r.citation,text=>CITE.reduce((s,[from,to])=>s.replace(from,to),text).replace(MONTH_IN_TEXT,m=>MONTHS[LONG.indexOf(m)]))
}

// Kinship from the path (0 = father, 1 = mother), read outwards from the starting person.
// Steps are taken two at a time (farfar, farmor, morfar, mormor), with -s on every part but the last: farfars mormors far.
export const ordinal=n=>n+([1,2].includes(n%10)&&![11,12].includes(n%100)?':a':':e')
export function kin(path) {
  if(lang==='en') return relation(path)
  if(path==null) return 'Släkting'
  if(!path) return 'Du'
  if(path.length>6) return `${path.endsWith('0')?'Förfader':'Förmoder'} i ${ordinal(path.length)} led`
  const word=path.match(/../g)?.map(x=>x.replace(/0/g,'far').replace(/1/g,'mor'))||[]
  if(path.length%2) word.push(path.endsWith('0')?'far':'mor')
  const s=word.map((x,i)=>i<word.length-1?x+'s':x).join(' ')
  return s[0].toUpperCase()+s.slice(1)
}
