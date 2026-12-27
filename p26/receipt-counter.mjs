// P26: one project namespace, distinct source identities, verified receipts.
const kinds = new Set(['received', 'sent', 'confirmed']);
const time = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(value)) throw new TypeError('Expected UTC timestamp');
  const t = Date.parse(value); if (!Number.isFinite(t)) throw new TypeError('Invalid timestamp'); return t;
};
// IDs are bounded opaque project-local request IDs, not emails or personal documents.
const opaque = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
export function summarize(requests, events, asOf) {
  const now=time(asOf), byId=new Map(), byEvent=new Map();
  for(const r of requests){
    if(!opaque(r.id)||byId.has(r.id)) throw new Error('Duplicate or invalid request ID');
    if(time(r.dueAt)<time(r.receivedAt)) throw new Error('Deadline precedes receipt');
    byId.set(r.id,{...r, received:time(r.receivedAt), due:time(r.dueAt), sent:null, confirmed:null});
  }
  for(const e of events){
    if(!opaque(e.eventId)||!byId.has(e.requestId)||!kinds.has(e.kind)) throw new Error('Invalid event');
    const t=time(e.at), identity=JSON.stringify([e.requestId,e.kind,t]);
    if(byEvent.has(e.eventId)){ if(byEvent.get(e.eventId)!==identity) throw new Error('Conflicting retry ID'); continue; }
    byEvent.set(e.eventId,identity);
    const r=byId.get(e.requestId); if(t<r.received) throw new Error('Event predates receipt');
    if(t>now) continue;
    if(e.kind==='sent') r.sent=r.sent===null?t:Math.min(r.sent,t);
    // Only records from a trusted receipt producer may be passed as confirmed.
    if(e.kind==='confirmed') r.confirmed=r.confirmed===null?t:Math.min(r.confirmed,t);
  }
  const result={total:0, confirmed:0, overdue:0, withinDeadline:0, sent:0, confirmedLate:0, impact:'NOT_ESTIMATED', rows:[]};
  for (const r of byId.values()) {
    if(r.received>now) continue;
    if(r.confirmed!==null&&(r.sent===null||r.confirmed<r.sent)) throw new Error('Confirmation must follow a recorded send');
    const status=r.confirmed!==null?'CONFIRMED':now>r.due?'OVERDUE':'WITHIN_DEADLINE';
    result.total++; result.confirmed+=status==='CONFIRMED'; result.overdue+=status==='OVERDUE';result.withinDeadline+=status==='WITHIN_DEADLINE'; result.sent+=r.sent!==null;result.confirmedLate+=r.confirmed!==null&&r.confirmed>r.due;
    result.rows.push({id:r.id,status,delayMs:r.confirmed===null?null:r.confirmed-r.received});
  }
  return result;
}
