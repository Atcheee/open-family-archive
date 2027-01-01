// Starts the server on this computer. It speaks over standard input and output, opens no port and sends nothing anywhere by itself. What the assistant reads goes to the company behind that assistant.
import path from 'node:path'
import {serveStdio} from '@modelcontextprotocol/server/stdio'
import {Tree} from './tree'
import {createServer} from './server'

const HELP=`open-family-archive-mcp: lets an AI assistant read a family tree, with how sure every link is.

  open-family-archive-mcp                      the invented example family
  open-family-archive-mcp --file tree.json     a tree saved from the site, or a GEDCOM file (.ged)

  --include-living   also show people who may be alive. Everything the assistant reads is sent to the company behind it.
  --help             this text

The file is never changed. Approved changes are kept in a new file beside it.`
// Standard output belongs to the protocol, so everything for people goes to standard error.
const say=x=>console.error(x),args=process.argv.slice(2)
let file,living=false
for(let i=0;i<args.length;i++) {
  if(args[i]==='--help') {say(HELP);process.exit(0)}
  else if(args[i]==='--include-living') living=true
  else if(args[i]==='--file'&&args[i+1]) file=path.resolve(args[++i])
  else {say(`I do not know “${args[i]}”.\n\n${HELP}`);process.exit(2)}
}
let tree
try{tree=new Tree({file,living})}catch(e) {say(`The tree could not be opened: ${e.message}`);process.exit(1)}
const handle=serveStdio(()=>createServer(tree))
process.on('SIGINT',()=>{handle.close();process.exit(0)})
say(`Ready: ${tree.db.people.length} people, ${tree.example?'the invented example':path.basename(file)}. ${living?'People who may be alive are shown.':'People who may be alive are hidden.'}`)
