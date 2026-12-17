/**
 * Purpose: A short name for the browser of an audit entry, such as "Chrome 143 on Windows". Anything that
 * isn't a known browser is returned as it was sent.
 */
// In this order: most browsers also name the ones they are based on.
const BROWSERS = [
  ['Edge', /\bEdg(?:e|A|iOS)?\/(\d+)/],
  ['Opera', /\bOPR\/(\d+)/],
  ['Samsung Internet', /\bSamsungBrowser\/(\d+)/],
  ['Firefox', /\b(?:Firefox|FxiOS)\/(\d+)/],
  ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
  ['Safari', /\bVersion\/(\d+).*Safari\//],
]
const SYSTEMS = [
  ['iPhone', /\biPhone\b/],
  ['iPad', /\biPad\b/],
  ['Android', /\bAndroid\b/],
  ['Windows', /\bWindows\b/],
  ['Mac', /\bMacintosh\b/],
  ['ChromeOS', /\bCrOS\b/],
  ['Linux', /\bLinux\b/],
]

export function browserName(userAgent) {
  if (!userAgent.startsWith('Mozilla/')) return userAgent
  for (const [name, pattern] of BROWSERS) {
    const match = pattern.exec(userAgent)
    if (!match) continue
    const system = SYSTEMS.find(([, test]) => test.test(userAgent))?.[0]
    return `${name} ${match[1]}${system ? ` on ${system}` : ''}`
  }
  return userAgent
}
