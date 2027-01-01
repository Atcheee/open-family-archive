// The three walk throughs side by side. Fails when one of them fails.
import { spawn } from 'node:child_process'

const run = name => new Promise(done => spawn(process.execPath, [`tests/browser/${name}.mjs`], { stdio: 'inherit' }).on('exit', done))
const codes = await Promise.all(['start', 'guide', 'example'].map(run))
process.exit(codes.every(c => c === 0) ? 0 : 1)
