// The built MCP server, started as an assistant would start it: over standard input and output.
//   npm run build:mcp && node tests/mcp-stdio.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'

const client = new Client({ name: 'test', version: '1' })
await client.connect(new StdioClientTransport({ command: process.execPath, args: ['dist-mcp/server.mjs'], stderr: 'pipe' }))
const r = await client.callTool({ name: 'get_overview', arguments: {} })
assert.equal(r.structuredContent.example, true); assert.ok(r.structuredContent.people > 60)
await client.close()
// Nothing but the protocol on standard output, and a clear word when the file is wrong.
const wrong = spawnSync(process.execPath, ['dist-mcp/server.mjs', '--file', 'nothing.ged'], { encoding: 'utf8' })
assert.equal(wrong.status, 1); assert.equal(wrong.stdout, ''); assert.match(wrong.stderr, /could not be opened/)
console.log('mcp over stdio ok')
