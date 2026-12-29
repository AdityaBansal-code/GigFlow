export function searchSegments(text, query) {
  const source = String(text ?? '');
  const needle = String(query ?? '').trim();
  if (!needle) return [{ text: source, match: false }];
  const lower = source.toLocaleLowerCase(), target = needle.toLocaleLowerCase();
  const result = [];
  let start = 0, index;
  while ((index = lower.indexOf(target, start)) !== -1) {
    if (index > start) result.push({ text: source.slice(start,index), match:false });
    result.push({ text:source.slice(index,index+needle.length), match:true });
    start=index+needle.length;
  }
  if (start < source.length || !result.length) result.push({ text:source.slice(start), match:false });
  return result;
}
export function createLatestRequest() {
  let current = 0;
  return { begin:()=>++current, isCurrent:id=>id===current, invalidate:()=>{current++;} };
}
export function safeReturnPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || path.includes('\\') || /^\/(login|register)(?:[/?#]|$)/.test(path)) return '/gigs';
  return path;
}
export function isGigAccepting(gig) {
  return gig?.status==='open' && gig.acceptingBids!==false && (!gig.deadline || new Date(gig.deadline)>new Date());
}
export const formatMoney = value => new Intl.NumberFormat('en-US',{ style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0 }).format(Number(value)||0);
export const formatDate = value => value ? new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'}).format(new Date(value)) : 'Flexible deadline';
export const initials = name => String(name || 'GigFlow').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('');
