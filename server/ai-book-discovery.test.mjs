import test from 'node:test';
import assert from 'node:assert/strict';
import {canRecommendBook,discoverAiCandidates,publishedYear,unsuitableNarrativeListing,broadBookCategory} from './ai-book-discovery.mjs';
const book=(title,year,status='정상판매')=>({title,thumbnail:'https://example.org/a.jpg',isbn:title,authors:['작가'],datetime:`${year}-04-01T00:00:00.000+09:00`,status});
test('publication year and Kakao sale-status filter',()=>{
 assert.equal(publishedYear(book('신간',2026)),2026);
 assert.equal(publishedYear({...book('날짜없는책',2026),datetime:''}),null);
 assert.equal(canRecommendBook(book('절판',2025,'절판')),false);
 assert.equal(canRecommendBook(book('품절',2025,'품절')),false);
 assert.equal(canRecommendBook(book('판매',2025)),true);
});
test('recent publications are preferred, both search modes used, duplicates removed',async()=>{
 const calls=[];
 const search=async(q,{sort})=>{calls.push(`${q}:${sort}`);return {documents:sort==='latest'?[book('2026 신간',2026),book('2024 신간',2024),book('절판',2026,'절판')]:[book('2026 신간',2026),book('2004 구간',2004)]}};
 const result=await discoverAiCandidates(search,['힐링 소설'],{now:new Date('2026-11-29'),minRecent:2});
 assert.deepEqual(calls,['힐링 소설:accuracy','힐링 소설:latest']);
 assert.deepEqual(result.map(b=>b.title),['2026 신간','2024 신간','2004 구간']);
 assert.deepEqual(result.map(b=>b.candidateId),['candidate-1','candidate-2','candidate-3']);
});
test('fallback expands to last decade and older books only when recent are sparse',async()=>{
 const search=async(q,{sort})=>({documents:sort==='latest'?[book('2025 신간',2025)]:[book('2020 도서',2020),book('1999 도서',1999)]});
 const result=await discoverAiCandidates(search,['추리'],{now:new Date('2026-11-29'),minRecent:2});
 assert.deepEqual(result.map(b=>b.title),['2020 도서','2025 신간','1999 도서']);
});
test('API failure on one search does not discard the other search results',async()=>{
 const result=await discoverAiCandidates(async(q,{sort})=>{if(sort==='latest')throw Error('temporary');return {documents:[book('2026 도서',2026)]}},['소설'],{now:new Date('2026-11-29')});
 assert.equal(result.length,1);
});

test('older relevance results remain available instead of being automatically discarded',async()=>{
 const search=async(q,{sort})=>({documents:sort==='latest'?[book('2025 도서',2025),book('2024 도서',2024)]:[book('2020 도서',2020),book('1995 책',1995)]});
 const list=await discoverAiCandidates(search,['위로'],{now:new Date('2026-11-29'),minRecent:8});
 assert.deepEqual(list.map(b=>b.title),['2020 도서','2025 도서','1995 책','2024 도서']);
});

test('repeat requests exclude previously recommended ISBNs before Gemini ranking',async()=>{
 const bookA={...book('A',2026),isbn:'9781111111111'};
 const bookB={...book('B',2026),isbn:'9782222222222'};
 const search=async()=>({documents:[bookA,bookB]});
 const result=await discoverAiCandidates(search,['마음의 위로'],{now:new Date('2026-11-29'),excluded:['isbn:9781111111111']});
 assert.deepEqual(result.map(b=>b.title),['B']);
});

test('repeat requests exclude title-author fallback when ISBN unavailable',async()=>{
 const noIsbn={...book('선호하는 책',2026),isbn:''};
 const search=async()=>({documents:[noIsbn]});
 const result=await discoverAiCandidates(search,['에세이'],{now:new Date('2026-11-29'),excluded:['title:선호하는 책:작가']});
 assert.equal(result.length,0);
});

test('empty long searches automatically retry short Kakao-compatible keywords',async()=>{
 const calls=[];
 const search=async(q,{sort})=>{calls.push(`${q}:${sort}`);return {documents:q==='소설'?[book('추천 가능한 소설',2026)]:[]};};
 const found=await discoverAiCandidates(search,['현실을 잊는 몰입 소설'],{limit:10});
 assert.deepEqual(found.map(b=>b.title),['추천 가능한 소설']);
 assert.ok(calls.includes('소설:accuracy'));
});
test('all fallback passes preserve excluded ISBN and title rules',async()=>{
 const search=async(q)=>({documents:q==='소설'?[{...book('이미 추천한 책',2026),isbn:'9781111111111'},book('새로운 책',2026)]:[]});
 const found=await discoverAiCandidates(search,['현실을 잊는 몰입 소설'],{excluded:['isbn:9781111111111'],limit:10});
 assert.deepEqual(found.map(b=>b.title),['새로운 책']);
});
test('broad fallback is used only when original discovery is sparse',async()=>{
 const calls=[];
 const search=async(q)=>{calls.push(q);return {documents:q==='소설'?[book('넓은 검색에서 찾은 책',2026)]:[]};};
 const found=await discoverAiCandidates(search,['기분 전환 몰입'],{fallbackQueries:['소설'],limit:10});
 assert.ok(found.some(b=>b.title==='넓은 검색에서 찾은 책'));
});

test('immersive narrative discovery rejects reading guides and multi-book bundles',async()=>{
 const guide={...book('SF 소설 읽기',2025),contents:'SF 작품을 공부하는 안내서'};
 const bundle={...book('SF 소설×시 세트',2026),contents:'두 권 합본 상품'};
 const story={...book('돌아온 소녀',2024),contents:'주인공이 일상을 떠나 새로운 곳에서 여러 사건을 만나는 서사'};
 assert.equal(unsuitableNarrativeListing(guide),true);
 assert.equal(unsuitableNarrativeListing(bundle),true);
 assert.equal(unsuitableNarrativeListing(story),false);
 const search=async()=>({documents:[guide,bundle,story]});
 const immersive=await discoverAiCandidates(search,['소설'],{limit:5,narrativeFocus:true});
 assert.deepEqual(immersive.map(b=>b.title),['돌아온 소녀']);
 const nonImmersive=await discoverAiCandidates(search,['소설'],{limit:5});
 assert.equal(nonImmersive.length,3);
});
test('neutral genre balances available categories in candidate pool without hallucinating preferences',async()=>{
 const titles=Array.from({length:20},(_,i)=>book(`SF 외계 우주 이야기 ${i}`,2026));
 const different=Array.from({length:20},(_,i)=>book(`따뜻한 에세이 ${i}`,2025));
 const search=async(q)=>({documents:q==='sf'?titles:different});
 const result=await discoverAiCandidates(search,['sf','에세이'],{limit:12,neutralGenre:true});
 assert.equal(result.length,12);
 assert.ok(result.some(b=>b.title.startsWith('SF')));
 assert.ok(result.some(b=>b.title.includes('에세이')));
 assert.equal(broadBookCategory({title:'SF 장편 소설',contents:''}),'sf');
});

test('exclude same title and author even when ISBN differs across Kakao listings',async()=>{
 const prior={...book('날개가 전해 준 것',2026),authors:['오가와 이토'],isbn:'9781234567890'};
 const edition={...prior,isbn:'9799876543210'};
 const other={...book('다른 도서',2026),isbn:'9789876543210'};
 const found=await discoverAiCandidates(async()=>({documents:[edition,other]}),['위로'],{excluded:['isbn:9781234567890','title:날개가 전해 준 것:오가와 이토']});
 assert.deepEqual(found.map(x=>x.title),['다른 도서']);
});
test('deduplicate different ISBNs of same title and author within same Kakao candidate pool',async()=>{
 const first={...book('바람이 전해 준 이야기',2026),authors:['저자 A'],isbn:'9781111111111'};
 const differentEdition={...first,isbn:'9792222222222'};
 const found=await discoverAiCandidates(async()=>({documents:[first,differentEdition]}),['소설']);
 assert.equal(found.length,1);
});
test('normalizes whitespace and punctuation in exclusion title-author keys',async()=>{
 const bookA={...book('날개가 전해 준 것!',2026),authors:['오가와 이토'],isbn:'9791111111111'};
 const found=await discoverAiCandidates(async()=>({documents:[bookA]}),['소설'],{excluded:['title:날개가 전해 준 것:오가와 이토']});
 assert.equal(found.length,0);
});
