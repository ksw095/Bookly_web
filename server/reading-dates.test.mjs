import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeReadingDate,validateReadingPeriod} from './reading-dates.mjs';
test('valid dates stay on the selected calendar day',()=>{assert.equal(normalizeReadingDate('2026-10-05'),'2026-10-05T12:00:00.000Z');assert.equal(normalizeReadingDate(null),null)});
test('an existing timestamp preserves its calendar day',()=>{assert.equal(normalizeReadingDate('2026-05-06T00:00:00.000Z'),'2026-05-06T12:00:00.000Z')});
test('invalid date or backwards interval is rejected',()=>{assert.throws(()=>normalizeReadingDate('2026-02-30'),/올바른 날짜/);assert.throws(()=>validateReadingPeriod('2026-11-20T12:00:00.000Z','2026-11-10T12:00:00.000Z'),/늦을 수 없습니다/)});
test('one-sided dates are accepted',()=>{assert.doesNotThrow(()=>validateReadingPeriod(null,'2026-10-10T12:00:00.000Z'));assert.doesNotThrow(()=>validateReadingPeriod('2026-10-05T12:00:00.000Z',null))});
