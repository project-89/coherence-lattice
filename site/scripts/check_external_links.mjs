// Optional release check. Only anonymous requests to known publication hosts.
// Test access once per repository before attempting any file or source links.
// Reviewed NASA/ESA/arXiv links are allowed for the cosmic-dawn and
// black-holes chapters/labs; add hosts here only after manual review.
export const REVIEWED_EXTERNAL_HOSTS = new Set([
  'github.com',
  'raw.githubusercontent.com',
  'greenloom.org',
  'creativecommons.org',
  'hazyresearch.stanford.edu',
  'lambda.gsfc.nasa.gov',
  'arxiv.org',
  'science.nasa.gov',
  'www.esa.int',
]);
export function isReviewedExternalHost(host) {
  return REVIEWED_EXTERNAL_HOSTS.has(String(host || '').toLowerCase());
}
export async function checkExternal(links, { fetchImpl = fetch, timeoutMs = 15000 } = {}) {
  const repos = new Map(), other = [], errors = [];
  const counts = {unique:links.size, requests:0, passed:0, blockedByRepository:0};
  const checks = new Map();
  async function get(url) {
    counts.requests++;
    try {
      const response = await fetchImpl(url, {credentials:'omit',signal:AbortSignal.timeout(timeoutMs)});
      if (!response.ok) return {reason:'HTTP '+response.status};
      if (new URL(response.url).pathname==='/login') return {reason:'redirected to login'};
      if (url==='https://greenloom.org/') return {body:await response.text()};
      await response.body?.cancel();
      return {};
    } catch (err) {
      return {reason:err.cause?.message || err.message};
    }
  }
  async function check(href) {
    const url = new URL(href);
    if (!isReviewedExternalHost(url.host)) return 'unreviewed external host';
    const hash = url.hash;
    url.hash = '';
    if (!checks.has(url.href)) checks.set(url.href,get(url.href));
    const {body,reason} = await checks.get(url.href);
    if (reason) return reason;
    // The introduction form uses fragments for selections, not element IDs.
    if (hash && body && !body.includes('id="'+hash.slice(1)+'"')) return 'missing homepage fragment';
  }
  for (const link of links) {
    const match = link.match(/^https:\/\/(?:github\.com|raw\.githubusercontent\.com)\/(project-89\/[^/#?]+)/);
    if (!match) other.push(link);
    else {
      const root = 'https://github.com/'+match[1];
      if (!repos.has(root)) repos.set(root,[]);
      repos.get(root).push(link);
    }
  }
  async function verify(link) {
    const reason = await check(link);
    if (reason) errors.push({from:'external',url:link,reason});
    else counts.passed++;
  }
  for (const link of other) await verify(link);
  for (const [root,group] of repos) {
    const reason = await check(root);
    if (reason) {
      counts.blockedByRepository += group.length;
      errors.push({from:'signed-out access',url:root,reason:reason+' · '+group.length+' destinations depend on this repository'});
      continue;
    }
    for (const link of group) await verify(link);
  }
  return {counts,errors};
}
