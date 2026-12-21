import test from 'node:test';
import assert from 'node:assert/strict';
import {filterSearchDocuments,matchesBookField} from './search-utils.mjs';
test('제목 검색은 제목에 일생이 있는 책만 반환',()=>{
 const docs=[{title:'E=mc2'},{title:'일생에 한 번은 헌법을 읽어라'},{title:'일생 의 발견'}];
 assert.deepEqual(filterSearchDocuments(docs,'일생','title').map(x=>x.title),['일생에 한 번은 헌법을 읽어라','일생 의 발견']);
});
test('저자/출판사 필터 및 띄어쓰기 정규화',()=>{
 assert.equal(matchesBookField({title:'임의',authors:['손 원 평']},'손원평','person'),true);
 assert.equal(matchesBookField({title:'임의',publisher:'창비 출판사'},'창비','publisher'),true);
});
