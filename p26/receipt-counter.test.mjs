import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarize} from './receipt-counter.mjs';
import {requests,events,asOf} from './fixture.mjs';
test('closed-loop test: three distinct requests, one confirmation, one overdue, one within deadline',()=>{
 const s=summarize(requests,events,asOf);
 assert.deepEqual([s.total,s.confirmed,s.overdue,s.withinDeadline,s.sent,s.impact],[3,1,1,1,3,'NOT_ESTIMATED']);
 assert.deepEqual(s.rows.map(x=>x.status),['CONFIRMED','OVERDUE','WITHIN_DEADLINE']);
});
test('idempotent event retries do not increase total or confirmations',()=>assert.deepEqual(summarize(requests,[...events,...events],asOf),summarize(requests,events,asOf)));
test('sent is not confirmed',()=>assert.equal(summarize(requests,events.filter(e=>e.kind!=='confirmed'),asOf).confirmed,0));
test('future events cannot confirm an earlier snapshot',()=>assert.equal(summarize(requests,[...events,{eventId:'B2',requestId:'B',kind:'confirmed',at:'2026-01-01T01:01:00Z'}],asOf).confirmed,1));
test('reject conflicting duplicate event IDs',()=>assert.throws(()=>summarize(requests,[...events,{...events[0],kind:'confirmed'}],asOf),/Conflicting retry/));
test('reject confirmation without send',()=>assert.throws(()=>summarize(requests,events.filter(e=>e.eventId!=='A1'),asOf),/Confirmation must follow/));
test('confirmed late is still confirmed, not overdue waiting',()=>assert.equal(summarize(requests,[...events,{eventId:'B3',requestId:'B',kind:'confirmed',at:'2026-01-01T00:45:00Z'}],asOf).confirmedLate,1));
