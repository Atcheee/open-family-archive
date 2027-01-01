// Code that is fetched when it is needed. get is always written ()=>import('./File').
// Safari keeps a code file that failed as failed, also when the page is loaded again. So the second time the file is asked for under a new address.
const wait = ms => new Promise(r => setTimeout(r, ms));
export const twice = f => f().catch(() => wait(350).then(f));
export function code(get) {
  const file = String(get).match(/import\(\s*["'`]([^"'`]+\.js)["'`]\s*\)/)?.[1];
  return get().catch(e => file ? wait(350).then(() => import(/* @vite-ignore */ new URL(file, import.meta.url).href + '?again=' + Date.now())) : Promise.reject(e));
}
