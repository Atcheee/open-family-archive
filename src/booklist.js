// Which story chapters stand in which booklet on the shelf. Each booklet: {id, sv, en, pattern, colour, chapters}.
// pattern is one of the names in PATTERNS in BookCover.jsx and colour one of the names under "Covers" in books.css.
// A chapter that is in no booklet here comes in "More stories" by itself.
export const BOOKS=[]
// Notes of a line or two, not chapters: they stay in the story and are in no booklet.
export const SHORT_NOTES=[]
// The four lines, from the first grandparent (father's father) to the last (mother's mother).
export const LINES=[['00','moss'],['01','clay'],['10','slate'],['11','plum']]
