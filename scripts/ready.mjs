// Is the site ready to be published? Stops while something in the case study is still to be filled in.
//   npm run ready
import { readFileSync } from 'node:fs'
import { unfinished } from '../src/markdown.js'

const left = unfinished(readFileSync('CASE_STUDY.md', 'utf8'))
if (left.length) { console.log('Not ready. Left in CASE_STUDY.md:\n' + left.map(x => '  - ' + x).join('\n')); process.exit(1) }
console.log('Ready.')
