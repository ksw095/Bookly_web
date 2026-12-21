import test from 'node:test';import assert from 'node:assert/strict';
import {validateProfile,uniqueCandidates,normalizeQueries,selectRealBooks} from './ai-recommendations.mjs';
test('requires key questions',()=>{assert.throws(()=>validateProfile({answers:Array(10).fill([])}));const answers=Array.from({length:10},(_,i)=>[String(i)]);assert.equal(validateProfile({answers,message:'hi'}).message,'hi')});
test('deduplicates candidates and restricts fake AI ids',()=>{const b={title:'책',isbn:'123',thumbnail:'x'};const list=uniqueCandidates([[b,b],[{...b,isbn:'456'}]]);assert.equal(list.length,2);assert.deepEqual(selectRealBooks(list,[{candidateId:'fake'},{candidateId:'candidate-2',reason:'근거'}]).map(v=>v.book.isbn),['456'])});
test('sanitizes search queries',()=>assert.deepEqual(normalizeQueries(['  힐링 소설 ','힐링 소설','x',3]),['힐링 소설']));

test('accepts mixed moods, typed mood, and unsure without changing the DB schema',()=>{
 const base=Array.from({length:10},(_,i)=>i===1?[]:[`answer-${i}`]);
 base[0]=['지침','불안함','직접 입력: 기대되지만 걱정되는 마음'];
 assert.deepEqual(validateProfile({answers:base,message:''}).answers[0],base[0]);
 base[0]=['지금 감정을 잘 모르겠어요'];
 assert.deepEqual(validateProfile({answers:base,message:''}).answers[0],['지금 감정을 잘 모르겠어요']);
});

test('validates exclusion list but preserves existing profile shape',async()=>{
 const {normalizeExcludedBooks}=await import('./ai-recommendations.mjs');
 assert.deepEqual(normalizeExcludedBooks(['isbn:123','isbn:123','title:책:작가']),['isbn:123','title:책:작가']);
 assert.throws(()=>normalizeExcludedBooks(['untrusted:abc'] .concat(Array(301).fill('isbn:1'))));
 const answers=Array.from({length:10},(_,i)=>[String(i)]);
 assert.deepEqual(validateProfile({answers,excludeBooks:['isbn:9781111111111']}).excluded,['isbn:9781111111111']);
});
