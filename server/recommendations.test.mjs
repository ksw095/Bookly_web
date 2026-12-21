import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyKeywords,koreanDayOfYear,rotatedKeywords,recommendable,getDailyRecommendations,seriesKey} from './recommendations.mjs';
const make=(title,publisher='문학동네')=>({title,authors:['작가'],publisher,isbn:title,thumbnail:'https://example.com/cover.jpg',contents:'소설',datetime:''});
test('15개 주제를 한국 시간 기준 일별로 회전한다',()=>{assert.equal(dailyKeywords.length,15);assert.equal(koreanDayOfYear(new Date('2026-01-01T01:00:00Z')),1);assert.equal(rotatedKeywords(new Date('2026-01-01T01:00:00Z'))[0],dailyKeywords[1]);});
test('원본 iOS 제외 단어/출판사 필터를 적용한다',()=>{assert.equal(recommendable(make('흥미로운 소설')),true);assert.equal(recommendable(make('어린이 소설')),false);assert.equal(recommendable(make('훌륭한 소설','해커스')),false);assert.equal(recommendable({...make('도서'),thumbnail:''}),false);});
test('시리즈 제목의 연도/개정판을 제거한다',()=>{assert.equal(seriesKey(make('소설 2025 개정판')),seriesKey(make('소설 2026')))});
test('각 검색 키워드당 최대 1권, 중복 제거, 전체 최대 8권',async()=>{let count=0;const result=await getDailyRecommendations(async()=>({documents:[make('첫번째 책'),make('두번째 책 '+count++)]}));assert.equal(result.documents.length,2);});
import {todayCategory,recommendationCandidates,chooseRecommendations} from './recommendations.mjs';
test('오늘의 카테고리는 날짜별 순환 주제와 동일하다',()=>{const d=new Date('2026-11-14T09:00:00Z');assert.equal(todayCategory(d),rotatedKeywords(d)[0]);});
test('추천 후보는 필터/중복 제외를 유지한다',()=>{const candidates=recommendationCandidates([make('좋은 소설'),make('좋은 소설'),make('어린이 소설'),make('다른 소설')]);assert.equal(candidates.length,2);});
test('이전 방문 추천을 후보가 충분한 경우 제외하고 세 권 고른다',()=>{const books=Array.from({length:9},(_,i)=>make('문학 '+i));const pick=chooseRecommendations(books,['문학 0','문학 1','문학 2'],3,()=>0.1);assert.equal(pick.length,3);assert.equal(pick.some(b=>['문학 0','문학 1','문학 2'].includes(b.isbn)),false);});

import {recommendationSearchQueries,collectRecommendationCandidates} from './recommendations.mjs';
test('오늘의 카테고리가 검색 후보로 부족하면 같은 주제의 넓은 검색어를 순서대로 요청한다',async()=>{
 const queries=[];
 const candidates=await collectRecommendationCandidates(async q=>{queries.push(q);return {documents:q==='에세이 베스트셀러'?[]:[make('나의 에세이 '+q)]}},'에세이 베스트셀러',2);
 assert.equal(queries[0],'에세이 베스트셀러');
 assert.equal(queries[1],'에세이');
 assert.equal(candidates.length,2);
});
test('카테고리 탐색은 다른 주제로 넘어가지 않는다',()=>{
 const qs=recommendationSearchQueries('에세이 베스트셀러');
 assert.equal(qs.includes('경제학'),false);
 assert.equal(new Set(qs).size,qs.length);
});
test('첫 검색 API가 실패해도 다음 검색어에서 복구한다',async()=>{
 const found=await collectRecommendationCandidates(async q=>{if(q==='철학 에세이')throw Error('API failed');return {documents:[make('의미 있는 철학 '+q)]}},'철학 에세이',1);
 assert.equal(found.length,1);
});
