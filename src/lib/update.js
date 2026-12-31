// A new deploy changes the hashed name of the app script, so comparing names finds an update.
export const entryScript = (html) => /<script[^>]*\bsrc="[^"]*\/assets\/(index-[^"/]+\.js)"/.exec(html)?.[1] ?? null

// `current`: this page's script name (null in dev builds). Never rejects.
// The unique query keeps any cache from answering; the service worker leaves no-store requests alone.
export async function newVersionReady(current, fetchPage = () => fetch(`./?update-check=${Date.now()}`, { cache: 'no-store' })) {
  if (!current) return false
  try {
    const res = await fetchPage()
    const latest = res.ok ? entryScript(await res.text()) : null
    return !!latest && latest !== current
  } catch {
    return false // offline
  }
}
