// An invented family, so that the site has something to show before the visitor opens a tree of their own.
// Nobody here has lived. The farms, the parishes and the sources are made up as well, and every source says so.
// Texts are written as [English, Swedish].

export const ROOT = 'nora'
export const TITLE = ['The Almlöv family (an invented example)', 'Släkten Almlöv (ett påhittat exempel)']

// id, name, father, mother, birth, birthplace, death, how sure, story
export const PEOPLE = [
  // Nora's own generation and her parents'
  ['nora', 'Nora Almlöv', 'jonas', 'katarina', '14 Mar 1994', 'Silverhyttan', '', 'family', ['Nora is where this tree begins. She started with what her grandmother Gunborg remembered.', 'Trädet börjar hos Nora. Hon utgick från det som hennes mormor Gunborg mindes.']],
  ['viktor', 'Viktor Almlöv', 'jonas', 'katarina', '2 Sep 1997', 'Silverhyttan', '', 'family', ['Viktor is Nora’s younger brother.', 'Viktor är Noras yngre bror.']],
  ['moa', 'Moa Almlöv', '', 'lena', '11 Jan 1991', 'Silverhyttan', '', 'family', ['Moa is Nora’s cousin. They went to the same school.', 'Moa är Noras kusin. De gick i samma skola.']],
  ['jonas', 'Jonas Almlöv', 'rune', 'barbro', '8 Nov 1963', 'Silverhyttan', '', 'family', ['Jonas grew up beside the old ironworks, where his father was a fitter.', 'Jonas växte upp bredvid det gamla bruket, där hans pappa var montör.']],
  ['lena', 'Lena Almlöv', 'rune', 'barbro', '4 Apr 1965', 'Silverhyttan', '', 'family', ['Lena is Jonas’s younger sister. She has her grandmother’s bread recipes.', 'Lena är Jonas yngre syster. Hon har sin mormors brödrecept.']],
  ['katarina', 'Katarina Brandsjö', 'stig', 'gunborg', '19 Jun 1966', 'Norrvassla', '', 'family', ['Katarina moved south from Norrvassla to study, and stayed.', 'Katarina flyttade söderut från Norrvassla för att studera och blev kvar.']],
  ['tomas', 'Tomas Brandsjö', 'stig', 'gunborg', '30 Oct 1961', 'Norrvassla', '', 'family', ['Tomas is Katarina’s older brother. He still lives by the lake.', 'Tomas är Katarinas äldre bror. Han bor kvar vid sjön.']],
  // Grandparents
  ['rune', 'Rune Almlöv', 'edvard', 'signe', '3 Feb 1935', 'Silverhyttan', '11 Oct 2011', 'sure', ['Rune was a fitter at the ironworks for forty-one years.', 'Rune var montör på bruket i fyrtioett år.']],
  ['maj', 'Maj Almlöv', 'edvard', 'signe', '21 May 1932', 'Silverhyttan', '4 Jan 2016', 'named', ['Maj was Rune’s older sister. She taught at the village school.', 'Maj var Runes äldre syster. Hon var lärare i byskolan.']],
  ['sten', 'Sten Almlöv', 'edvard', 'signe', '9 Dec 1939', 'Silverhyttan', '26 Mar 1943', 'named', ['Sten was the youngest child. He died of scarlet fever when he was three.', 'Sten var yngsta barnet. Han dog i scharlakansfeber när han var tre år.']],
  ['barbro', 'Barbro Kvistgren', 'algot', 'marta', '27 Aug 1938', 'Tallmora', '30 Apr 2019', 'sure', ['Barbro sold bread at the market before she married Rune.', 'Barbro sålde bröd på torget innan hon gifte sig med Rune.']],
  ['inga', 'Inga Kvistgren', 'algot', 'marta', '15 Feb 1941', 'Tallmora', '', 'named', ['Inga is Barbro’s younger sister.', 'Inga är Barbros yngre syster.']],
  ['stig', 'Stig Brandsjö', 'ivar', 'hulda', '6 Dec 1931', 'Norrvassla', '17 Mar 2004', 'sure', ['Stig drove timber, first with a horse and later with a lorry.', 'Stig körde timmer, först med häst och senare med lastbil.']],
  ['torvald', 'Torvald Brandsjö', 'ivar', 'hulda', '18 Apr 1928', 'Norrvassla', '2 Aug 1999', 'named', ['Torvald was Stig’s older brother. He took over the farm by the lake.', 'Torvald var Stigs äldre bror. Han tog över gården vid sjön.']],
  ['gunborg', 'Gunborg Tallfors', 'helmer', 'elvira', '25 Jan 1936', 'Norrvassla', '', 'named', ['Gunborg knows all the songs and most of the secrets.', 'Gunborg kan alla visorna och de flesta hemligheterna.']],
  ['asta', 'Asta Tallfors', 'helmer', 'elvira', '7 Jul 1933', 'Norrvassla', '19 Nov 2009', 'named', ['Asta was Gunborg’s older sister. She rowed the post across the lake.', 'Asta var Gunborgs äldre syster. Hon rodde posten över sjön.']],
  // Great-grandparents
  ['edvard', 'Edvard Almlöv', 'august', 'tilda', '12 Jul 1904', 'Ekerydsby', '9 Nov 1979', 'sure', ['Edvard left the soldier’s croft at sixteen and walked to the ironworks. It took him eleven days.', 'Edvard lämnade soldattorpet som sextonåring och gick till bruket. Det tog elva dagar.']],
  ['estera', 'Ester Almlöv', 'august', 'tilda', '20 Feb 1898', 'Ekerydsby', '13 May 1966', 'named', ['Ester was the oldest child at the soldier’s croft. She kept Gottfrid’s letters from America in a biscuit tin.', 'Ester var äldst av barnen på soldattorpet. Hon sparade Gottfrids brev från Amerika i en kakburk.']],
  ['gottfrid', 'Gottfrid Almlöv', 'august', 'tilda', '6 Oct 1901', 'Ekerydsby', '1975', 'named', ['Gottfrid went to America in 1923. He worked at the ore docks in Duluth and never came back.', 'Gottfrid reste till Amerika 1923. Han arbetade vid malmkajerna i Duluth och kom aldrig tillbaka.']],
  ['signe', 'Signe Hammarlund', 'oskar', 'ida', '30 Mar 1908', 'Silverhyttan', '2 Feb 1990', 'sure', ['Signe kept the accounts of the village shop.', 'Signe skötte räkenskaperna i byns affär.']],
  ['algot', 'Algot Kvistgren', 'viktork', 'amanda', '1 May 1909', 'Tallmora', '23 Aug 1972', 'sure', ['Algot was a baker. His rye bread was sold as far away as Silverhyttan.', 'Algot var bagare. Hans rågbröd såldes ända bort i Silverhyttan.']],
  ['marta', 'Märta Lindevall', 'hjalmar', 'ebba', '18 Oct 1912', 'Tallmora', '7 Jul 2000', 'named', ['Märta ran the bakery with Algot and kept it open for nine years after he died.', 'Märta drev bageriet med Algot och höll det öppet i nio år efter hans död.']],
  ['ivar', 'Ivar Brandsjö', 'erlandb', 'sigrid', '22 Nov 1899', 'Norrvassla', '5 May 1968', 'sure', ['Ivar floated timber down the river every spring. He had a twin brother who died as a baby.', 'Ivar flottade timmer på älven varje vår. Han hade en tvillingbror som dog som liten.']],
  ['evald', 'Evald Brandsjö', 'erlandb', 'sigrid', '22 Nov 1899', 'Norrvassla', '8 Feb 1900', 'named', ['Evald was Ivar’s twin. He lived for eleven weeks.', 'Evald var Ivars tvilling. Han levde i elva veckor.']],
  ['hulda', 'Hulda Vasslund', 'erikv', 'britav', '11 Apr 1902', 'Norrvassla', '28 Dec 1988', 'named', ['Hulda had seven cows, and every one of them had a name.', 'Hulda hade sju kor, och alla hade namn.']],
  ['helmer', 'Helmer Tallfors', 'edvint', 'kristina', '9 Sep 1905', 'Norrvassla', '14 Jun 1974', 'named', ['Helmer built boats in the barn and had to take down a wall to get the largest one out.', 'Helmer byggde båtar i ladan och fick riva en vägg för att få ut den största.']],
  ['elvira', 'Elvira Kristoffersen', 'jens', 'marit', '3 Mar 1910', 'Norrvassla', '20 Sep 1999', 'named', ['Elvira learned Danish songs from her father and taught them to her daughters.', 'Elvira lärde sig danska visor av sin far och lärde dem vidare till sina döttrar.']],
  // Their parents
  ['august', 'August Almlöv', 'johannes', 'stinakajsa', '4 Aug 1871', 'Ekerydsby', '16 Jan 1944', 'sure', ['August was born August Johannesson. He was given the name Almlöv when he became a soldier in 1892, and the family has kept it.', 'August föddes som August Johannesson. Han fick namnet Almlöv när han blev soldat 1892, och släkten har behållit det.']],
  ['tilda', 'Tilda Jöransdotter', 'perm', 'katarinaj', '19 Dec 1875', 'Ekerydsby', '8 Mar 1950', 'named', ['Tilda looked after the croft while August was away at the manoeuvres.', 'Tilda skötte torpet när August var borta på möten.']],
  ['oskar', 'Oskar Hammarlund', 'karlh', 'lovisa', '17 Jan 1880', 'Silverhyttan', '3 Sep 1951', 'named', ['Oskar was a smith at the ironworks.', 'Oskar var smed på bruket.']],
  ['ida', 'Ida Josefsdotter', 'josef', '', '28 May 1883', 'Silverhyttan', '11 Dec 1959', 'named', ['Ida washed for the manager’s house and knew everything that happened there.', 'Ida tvättade åt herrgården och visste allt som hände där.']],
  ['viktork', 'Viktor Kvistgren', 'andersk', 'karolina', '23 Jul 1882', 'Tallmora', '30 Jan 1948', 'named', ['Viktor was the first baker in the family. His father was a miller.', 'Viktor var den första bagaren i släkten. Hans far var mjölnare.']],
  ['amanda', 'Amanda Sjögren', 'augusts', '', '5 Nov 1884', 'Tallmora', '16 Apr 1957', 'named', ['Amanda drew the sign that hung outside the bakery.', 'Amanda ritade skylten som hängde utanför bageriet.']],
  ['hjalmar', 'Hjalmar Lindevall', 'gustafl', 'charlotta', '9 Mar 1879', 'Tallmora', '21 Jun 1949', 'named', ['Hjalmar was the organist in Tallmora church for thirty-six years.', 'Hjalmar var organist i Tallmora kyrka i trettiosex år.']],
  ['ebba', 'Ebba Ros', '', '', '14 Aug 1886', 'Tallmora', '2 Oct 1971', 'named', ['Ebba sang in the choir, and that is how she met Hjalmar.', 'Ebba sjöng i kören, och det var så hon träffade Hjalmar.']],
  ['erlandb', 'Erland Brandsjö', 'martenb', '', '8 Jun 1868', 'Norrvassla', '1931', 'named', ['Erland was a settler by the lake that gave the family its name.', 'Erland var nybyggare vid sjön som gav släkten dess namn.']],
  ['sigrid', 'Sigrid Mårtensdotter', '', '', 'c. 1870', '', '', 'probable', ['Sigrid is probably Ivar’s mother. The book names Erland’s wife Sigrid, but not as the mother of this child.', 'Sigrid är troligen Ivars mor. Boken nämner Erlands hustru Sigrid, men inte som mor till just det här barnet.']],
  ['erikv', 'Erik Vasslund', 'jonv', 'annav', '12 Apr 1869', 'Norrvassla', '7 Nov 1940', 'named', ['Erik was a farmer and looked after the ferry across the narrows.', 'Erik var bonde och skötte färjan över sundet.']],
  ['britav', 'Brita Vasslund', '', '', '1874', 'Norrvassla', '1953', 'named', ['Brita was Hulda’s mother. Nobody has looked for her own parents yet.', 'Brita var Huldas mor. Ingen har letat efter hennes egna föräldrar än.']],
  ['edvint', 'Edvin Tallfors', 'nilst', 'gretat', '26 Dec 1879', 'Norrvassla', '4 Feb 1955', 'named', ['Edvin was a carpenter. Helmer learned to build boats from him.', 'Edvin var snickare. Helmer lärde sig bygga båtar av honom.']],
  ['kristina', 'Kristina Nordvik', '', '', '1883', 'Norrvassla', '1962', 'named', ['Kristina wove sails for her husband’s boats.', 'Kristina vävde segel till sin mans båtar.']],
  ['jens', 'Jens Kristoffersen', 'kristoffer', 'ingeborgk', '2 May 1878', 'Nørrehavn, Denmark', '29 Jan 1952', 'named', ['Jens was a ship’s carpenter from Denmark. He came ashore in Sweden in 1903 and stayed.', 'Jens var skeppstimmerman från Danmark. Han gick i land i Sverige 1903 och blev kvar.']],
  ['marit', 'Marit Larsdotter', '', '', '1881', 'Norrvassla', '1960', 'named', ['Marit cooked for the men at the sawmill, and Jens came back for a second helping.', 'Marit lagade mat åt männen på sågen, och Jens kom tillbaka för att få mer.']],
  // Five generations back
  ['johannes', 'Johannes Torkelsson', 'torkel', 'kerstint', '2 Jun 1838', 'Ekerydsby', '27 Oct 1909', 'named', ['Johannes was a crofter at Lövhagen.', 'Johannes var torpare på Lövhagen.']],
  ['stinakajsa', 'Stina Kajsa Jonsdotter', 'jonh', 'majap', '13 Sep 1842', 'Ekerydsby', '1 Apr 1915', 'named', ['Stina Kajsa had nine children, and six of them grew up.', 'Stina Kajsa fick nio barn, och sex av dem växte upp.']],
  ['perm', 'Jöran Månsson', 'mans', 'ulrikas', '24 Feb 1845', 'Ekerydsby', '10 Aug 1921', 'named', ['Jöran was a farmer at Storegården.', 'Jöran var bonde på Storegården.']],
  ['katarinaj', 'Katarina Jonasdotter', '', '', '1849', 'Ekerydsby', '1926', 'named', ['Katarina was Tilda’s mother.', 'Katarina var Tildas mor.']],
  ['karlh', 'Karl Hammarlund', '', '', '1850', 'Silverhyttan', '1919', 'named', ['Karl burned charcoal for the ironworks.', 'Karl brände träkol åt bruket.']],
  ['lovisa', 'Lovisa Ersdotter', '', '', '1853', 'Silverhyttan', '1930', 'named', ['Lovisa was Oskar’s mother.', 'Lovisa var Oskars mor.']],
  ['josef', 'Josef Andersson', '', '', 'c. 1848', 'Silverhyttan', '', 'probable', ['Josef is probably Ida’s father. Her last name says that his name was Josef, and only one Josef of the right age lived at the works.', 'Josef är troligen Idas far. Hennes efternamn säger att han hette Josef, och bara en Josef i rätt ålder bodde på bruket.']],
  ['andersk', 'Anders Kvistgren', 'olofk', '', '11 Oct 1851', 'Tallmora', '1924', 'named', ['Anders was a miller. He made the soldier’s name Kvist into Kvistgren.', 'Anders var mjölnare. Han gjorde om soldatnamnet Kvist till Kvistgren.']],
  ['karolina', 'Karolina Matsdotter', '', '', '1855', 'Tallmora', '1933', 'named', ['Karolina was Viktor’s mother.', 'Karolina var Viktors mor.']],
  ['augusts', 'August Sjögren', '', '', '1849', '', '', 'lead', ['August comes from somebody else’s family tree. It gives no source.', 'August kommer från någon annans släktträd. Det anger ingen källa.']],
  ['gustafl', 'Gustaf Lindevall', '', '', '1845', 'Tallmora', '1911', 'named', ['Gustaf was the sexton in Tallmora and pumped the organ.', 'Gustaf var klockare i Tallmora och trampade orgeln.']],
  ['charlotta', 'Charlotta Ekman', '', '', '1850', 'Tallmora', '1928', 'named', ['Charlotta was Hjalmar’s mother.', 'Charlotta var Hjalmars mor.']],
  ['martenb', 'Mårten Eriksson', '', '', '1835', '', '1902', 'named', ['Mårten cleared the first field by the lake in 1864.', 'Mårten röjde den första åkern vid sjön 1864.']],
  ['jonv', 'Jon Vasslund', '', '', '1840', 'Norrvassla', '1913', 'named', ['Jon was a farmer and rowed the priest to church when the ice had gone.', 'Jon var bonde och rodde prästen till kyrkan när isen hade gått.']],
  ['annav', 'Annika Gudmundsdotter', '', '', '1844', 'Norrvassla', '1920', 'named', ['Annika was Erik’s mother.', 'Annika var Eriks mor.']],
  ['nilst', 'Nils Tallfors', '', '', '1850', 'Norrvassla', '1917', 'named', ['Nils was a carpenter, like his son and his grandson.', 'Nils var snickare, liksom sin son och sin sonson.']],
  ['gretat', 'Greta Jonsdotter', '', '', '1856', 'Norrvassla', '1938', 'named', ['Greta was Edvin’s mother.', 'Greta var Edvins mor.']],
  ['kristoffer', 'Kristoffer Olsen', '', '', '1845', 'Nørrehavn, Denmark', '', 'named', ['Kristoffer was a fisherman in Nørrehavn.', 'Kristoffer var fiskare i Nørrehavn.']],
  ['ingeborgk', 'Ingeborg Nielsdatter', '', '', '1850', 'Nørrehavn, Denmark', '', 'named', ['Ingeborg was Jens’s mother.', 'Ingeborg var Jens mor.']],
  // Six
  ['torkel', 'Torkel Hemmingsson', 'hemming', '', 'c. 1805', 'Ekerydsby', '1861', 'probable', ['Torkel is probably the father of Johannes. The name, the years and the farm fit, but no page that has been read says it outright.', 'Torkel är troligen far till Johannes. Namnet, åren och gården stämmer, men ingen sida som är läst säger det rent ut.']],
  ['kerstint', 'Kerstin Folkesdotter', '', '', 'c. 1810', 'Ekerydsby', '', 'probable', ['Kerstin was Torkel’s wife in 1841. She is probably the mother of Johannes as well.', 'Kerstin var Torkels hustru 1841. Hon är troligen också mor till Johannes.']],
  ['jonh', 'Jon Hjelm', 'svenh', 'elint', '17 May 1808', 'Ekerydsby', '9 Mar 1876', 'named', ['Jon was born two months after his father had gone to war. He became a soldier too.', 'Jon föddes två månader efter att hans far hade gått ut i krig. Han blev också soldat.']],
  ['majap', 'Maja Isaksdotter', '', '', '1812', 'Ekerydsby', '1880', 'named', ['Maja was Stina Kajsa’s mother.', 'Maja var Stina Kajsas mor.']],
  ['mans', 'Måns Ambjörnsson', 'pergammal', '', '30 Nov 1812', 'Ekerydsby', '18 Jan 1889', 'named', ['Måns was a farmer and a juryman at the district court. He once had to rule on his own neighbour’s bull.', 'Måns var bonde och nämndeman i häradsrätten. En gång fick han döma om sin egen grannes tjur.']],
  ['ulrikas', 'Ulrika Svensdotter', 'svenh', 'elint', '5 Apr 1817', 'Ekerydsby', '2 Jul 1894', 'named', ['Ulrika was Jon Hjelm’s sister. Through her and her brother, Nora has the same soldier twice in her tree.', 'Ulrika var syster till Jon Hjelm. Genom henne och brodern har Nora samma soldat två gånger i sitt träd.']],
  ['olofk', 'Olof Kvist', '', '', '1815', 'Tallmora', '1879', 'named', ['Olof was a soldier. Kvist means twig, and it was the name that belonged to his croft.', 'Olof var soldat. Kvist var namnet som hörde till hans torp.']],
  // Seven and eight
  ['hemming', 'Hemming Assarsson', '', '', 'c. 1770', '', '', 'lead', ['Hemming comes from somebody else’s family tree. Nobody has looked for him in the church books yet.', 'Hemming kommer från någon annans släktträd. Ingen har letat efter honom i kyrkböckerna än.']],
  ['svenh', 'Sven Hjelm', 'larsh', '', '21 Oct 1778', 'Ekerydsby', '14 Feb 1847', 'sure', ['Sven was soldier number 41 and marched to war in 1808. He came home with a limp and a silver spoon that nobody could explain.', 'Sven var soldat nummer 41 och gick ut i krig 1808. Han kom hem med en halt och en silversked som ingen kunde förklara.']],
  ['elint', 'Elin Torstensdotter', '', '', '1781', 'Ekerydsby', '1852', 'named', ['Elin ran the croft alone for two years while Sven was at war.', 'Elin skötte torpet ensam i två år när Sven var i krig.']],
  ['pergammal', 'Ambjörn Jonasson', '', '', 'c. 1780', 'Ekerydsby', '', 'probable', ['Ambjörn held Storegården before Måns. He is probably his father.', 'Ambjörn hade Storegården före Måns. Han är troligen hans far.']],
  ['larsh', 'Lars Hjelm', '', '', '1770', '', '', 'lead', ['Lars stands as Sven’s father in a family tree on the internet. But he would have been eight years old. The mistake is left here on purpose: open the next step for Sven to see how the guide finds it.', 'Lars står som Svens far i ett släktträd på nätet. Men han skulle ha varit åtta år. Felet är kvar med flit: öppna nästa steg för Sven och se hur guiden hittar det.']],
]

// How we know who the parents are, for the children where it is not simply their own birth entry: [English, Swedish].
const FAMILY = ['Father and mother: from the family.', 'Far och mor: uppgift från familjen.']
export const PROOF = {
  nora: FAMILY, viktor: FAMILY, jonas: FAMILY, lena: FAMILY, katarina: FAMILY, tomas: FAMILY,
  moa: ['Mother: from the family.', 'Mor: uppgift från familjen.'],
  ivar: ['Father: Erland is named in Ivar’s birth entry.\nMother: Probable. The entry says “and his wife” without a name. Four years later the household book names her Sigrid.', 'Far: Erland nämns i Ivars födelsenotis.\nMor: Trolig. Notisen säger ”och hans hustru” utan namn. Fyra år senare kallar husförhörslängden henne Sigrid.'],
  ida: ['Father: Probable. Ida’s own birth entry has not been found. Her last name says that her father was called Josef.', 'Far: Trolig. Idas egen födelsenotis är inte hittad. Hennes efternamn säger att fadern hette Josef.'],
  amanda: ['Father: taken from a published tree and not checked.', 'Far: hämtad från ett publicerat släktträd och inte kontrollerad.'],
  johannes: ['Father: Probable. The birth entry has “farmer Torkel at Lövhagen”. Only one Torkel of the right age lived there, Torkel Hemmingsson.\nMother: Probable. The entry does not name her. Kerstin is named as Torkel’s wife three years later.', 'Far: Trolig. Födelsenotisen har ”bonden Torkel på Lövhagen”. Bara en Torkel i rätt ålder bodde där, Torkel Hemmingsson.\nMor: Trolig. Notisen nämner henne inte. Kerstin nämns som Torkels hustru tre år senare.'],
  ulrikas: ['Father and mother: the estate inventory after Sven Hjelm names “the daughter Ulrika, married to the juryman Måns Ambjörnsson”.', 'Far och mor: bouppteckningen efter Sven Hjelm nämner ”dottern Ulrika, gift med nämndemannen Måns Ambjörnsson”.'],
  mans: ['Father: Probable. Ambjörn Jonasson held the same farm before him, but nothing in the books calls them father and son.', 'Far: Trolig. Ambjörn Jonasson hade samma gård före honom, men ingen sida som är läst säger att de var far och son.'],
  torkel: ['Father: taken from a published tree and not checked.', 'Far: hämtad från ett publicerat släktträd och inte kontrollerad.'],
  svenh: ['Father: taken from a published tree and not checked. The years cannot be right.', 'Far: hämtad från ett publicerat släktträd och inte kontrollerad. Årtalen kan inte stämma.'],
}

// Two people, date and place
export const WEDDINGS = [
  ['rune', 'barbro', '16 Jun 1962', 'Silverhyttan'], ['stig', 'gunborg', '5 Jul 1958', 'Norrvassla'], ['edvard', 'signe', '24 Oct 1931', 'Silverhyttan'], ['algot', 'marta', '1 Nov 1936', 'Tallmora'],
  ['ivar', 'hulda', '25 Jun 1927', 'Norrvassla'], ['helmer', 'elvira', '12 Nov 1932', 'Norrvassla'], ['august', 'tilda', '30 Dec 1896', 'Ekerydsby'], ['oskar', 'ida', '', ''], ['jens', 'marit', '18 Aug 1906', 'Norrvassla'],
  ['johannes', 'stinakajsa', '26 Dec 1864', 'Ekerydsby'], ['mans', 'ulrikas', '', ''], ['svenh', 'elint', '29 Sep 1805', 'Ekerydsby'], ['jonas', 'katarina', '', ''],
]

// The places are invented, except Duluth. The points lie where such places could have been.
export const PLACES = [['Silverhyttan', 59.9, 14.7], ['Ekerydsby', 57.3, 15.1], ['Norrvassla', 64.1, 17.2], ['Tallmora', 60.9, 15.3], ['Nørrehavn, Denmark', 56.95, 10.2], ['Duluth, Minnesota', 46.79, -92.1]]

// Free places to go on searching. group, address, title, note
export const RESOURCES = [
  ['Archives', 'https://sok.riksarkivet.se/', ['Riksarkivet', 'Riksarkivet'], ['The Swedish National Archives. Scanned church books, tax lists, court books and estate inventories, free to read.', 'Skannade kyrkböcker, mantalslängder, domböcker och bouppteckningar, gratis att läsa.']],
  ['Archives', 'https://www.familysearch.org/', ['FamilySearch', 'FamilySearch'], ['Records from many countries. Free, but you need an account.', 'Källor från många länder. Gratis, men du behöver ett konto.']],
  ['Graves', 'https://www.svenskagravar.se/', ['SvenskaGravar', 'SvenskaGravar'], ['Graves in many Swedish churchyards, with dates.', 'Gravar på många svenska kyrkogårdar, med datum.']],
]
