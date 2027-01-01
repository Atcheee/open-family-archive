// Display hints for given names in the archive, including spellings used in older records.
// A recorded sex or parent role takes precedence. These hints do not change family links.
const sisters=new Set(`
  Ada Agnes Agneta Aina Alexandra Alice Alma Alva Amanda Amelia Angelica Anita Anna Anne
  Annica Annika Asta Astrid Barbro Beatrice Bengta Birgitha Birgitta Bothil Botill Brita
  Britt Bryta Caisa Cajsa Camilla Carin Carina Carolina Catharina Cathrina Catrina
  Cecilia Charlotta Charlotte Christina Christine Clara Ebba Edla Elin Elisabet Elisabeth
  Ella Ellen Ellinor Elsa Elvira Emelie Emilia Emma Emmy Erika Ester Eva Evelina Fanny
  Felicia Filippa Frida Gertrud Greta Gudrun Gun Gunborg Gunild Gunnil Gunvor Gustava
  Hanna Hedvig Helen Helena Hilda Hilma Hulda Ida Inga Ingeborg Inger Ingerd Ingierd
  Ingrid Irene Irma Isabelle Jenny Jessica Johanna Josefin Judith Julia Kajsa Karen Karin
  Karolin Karolina Katarina Kerstin Kierstin Kirstin Klara Kristin Kristina Lena Lina
  Linda Linnea Lisa Lisbet Louise Lovisa Lucia Lydia Madeleine Magdalena Maj Maj-Lis Maja
  Malena Malin Margareta Margeta Margit Margreta Maria Marin Marina Marit Mathilda Maud
  Mia Moa Monica Monika Märet Märta Nora Olga Petra Pia Ragna Rebecca Rebecka Rut Ruth
  Sandra Sanna Sara Selma Signe Sigrid Sofia Sofie Sonja Stina Susanna Susanne Therese
  Tilda Ulla Ulrica Ulrika Veronica Viktoria Viola Wilhelmina Wilma Yvonne Åsa
`.toLocaleLowerCase('sv').trim().split(/\s+/))

const brothers=new Set(`
  Abraham Adam Adolph Albert Albin Alexander Alf Alfred Algot Allan Ambjörn Amund Anders
  Andreas Anton Arne Arvid August Axel Bengt Bent Bertil Björn Bo Börje Carl Christer
  Christian Christopher Conny Dan Daniel David Dennis Edvard Edvin Elias Emil Eric Erich
  Erik Erland Ernst Evald Filip Folke Frans Fredrik Fritz Gabriel Gisle Gottfrid Gudmund
  Gunnar Gustaf Göran Gösta Hans Harald Helmer Heming Hemming Henric Henrik Hindrik
  Hjalmar Holger Hugo Håkan Ingel Ingemar Ingvar Isak Israel Ivar Jacob Jakob Jan Jens
  Jesper Jimmy Joakim Joel Joen Johan Johannes Jon Jonas Josef Joseph Jöns Jöran Jörgen
  Karl Kenneth Kent Kjell Knut Kristian Kristoffer Lars Leif Lennart Linus Lucas Ludvig
  Magnus Marcus Martin Mats Mattias Matts Matz Micael Mikael Morgan Måns Mårten Nicolaus
  Niklas Nils Ola Olaus Oliver Olof Oskar Ove Patrik Peder Pehr Per Peter Petter Pontus
  Povel Pär Pål Påvel Ragnar Rickard Robert Robin Rolf Rune Samuel Sebastian Simon Sixten
  Staffan Stefan Sten Stig Sture Sune Svante Sven Thomas Thore Tobias Tomas Tommy
  Torbjörn Tore Torkel Torsten Torvald Ulf Urban Valdemar Verner Victor Viktor Vilhelm
  William Zachris Åke
`.toLocaleLowerCase('sv').trim().split(/\s+/))

export function siblingNameHint(person) {
  const given=person?.name?.normalize('NFC').trim().split(/\s+/,1)[0].toLocaleLowerCase('sv')
  if(sisters.has(given)) return 'f'
  if(brothers.has(given)) return 'm'
}
