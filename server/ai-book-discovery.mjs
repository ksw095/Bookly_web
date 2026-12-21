import {bookIdentityKeys,excludedIdentitySet,hasMatchingIdentity,addBookIdentity} from './ai-book-identity.mjs';
/** AI candidate discovery. Kakao provides publication dates and sale status, NOT bestseller rankings. */
const BLOCKED_STATUS=/절판|품절|판매\s*중지|판매\s*중단|판매\s*종료|미판매/;

export function publishedYear(book){
 const raw=String(book?.datetime||'');
 const match=/^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
 if(!match)return null;
 const year=Number(match[1]);
 return year>=1900&&year<=new Date().getUTCFullYear()+2?year:null;
}
export function canRecommendBook(book){
 return Boolean(book?.title?.trim()&&book?.thumbnail?.trim()&&!BLOCKED_STATUS.test(String(book.status||'')));
}
export function uniqueKey(book){
 const isbn=String(book.isbn||'').trim().split(/\s+/).filter(Boolean).at(-1);
 return isbn&&/^(?:[0-9Xx-]{10,20})$/.test(isbn)?`isbn:${isbn}`:`title:${String(book.title).trim().toLowerCase()}:${(book.authors||[]).join(',').toLowerCase()}`;
}
/**
 * Balanced candidate discovery across topic searches and relevance/new-publication order.
 * Search ranking is not interpreted as popularity or personal suitability.
 * Publication year is a small tie-break, not a hard filter: a relevant older work
 * should not be excluded merely because 12 recent search hits were found.
 */
export function shorterSearchQueries(query){
 const words=String(query||'').trim().split(/\s+/).filter(Boolean);
 const candidates=[];
 // Back off gradually: "현실을 잊는 몰입 소설" -> "몰입 소설" -> "소설".
 // Avoid adjectives/particles that don't work well with literal keyword search.
 const generic=new Set(['있는','없는','싶은','싶다','위한','독서','책','도서','읽는','읽고','나를','현실을','기분','좋은','즐거운','가장','정말','느끼는']);
 const significant=words.filter(w=>!generic.has(w));
 if(significant.length>2)candidates.push(significant.slice(-2).join(' '));
 if(significant.length>=2)candidates.push(significant.slice(0,2).join(' '));
 const bookTerms=['소설','에세이','판타지','추리','미스터리','SF','역사','과학','인문','철학','심리','성장','모험','로맨스','시집','경제','자기계발','교양'];
 for(const term of bookTerms){if(words.some(w=>w===term||w.startsWith(term)))candidates.push(term)}
 const finalWord=significant.at(-1);
 if(finalWord&&finalWord.length>=2&&finalWord.length<=9)candidates.push(finalWord);
 return [...new Set(candidates.filter(q=>q!==query&&q.length>=2))].slice(0,4);
}


/** Exclude obvious book bundles and explanatory reading guides when the reader requests
 * immersion in a STORY. This is intentionally conservative: we do not guess plot,
 * literary merit, or target age from a short Kakao description. */
export function unsuitableNarrativeListing(book){
 const title=String(book?.title||'').replace(/<[^>]+>/g,'').trim();
 // A retailer bundle is not a single reading experience.
 if(/(?:세트|전집|전권|합본|묶음|패키지|북세트|북박스)/i.test(title))return true;
 // These phrases in titles signal books about reading or analysing fiction.
 if(/(?:소설|문학|SF|판타지|시집|작품)\s*(?:읽기|가이드|입문|해설|강의|수업|공부|분석|이론|안내)/i.test(title))return true;
 if(/(?:읽는\s*법|쓰는\s*법|작법|독후감\s*쓰기|문학\s*비평)/i.test(title))return true;
 return false;
}

/** Soft category buckets only for candidate-pool diversity, never a user preference. */
export function broadBookCategory(book){
 const txt=`${String(book?.title||'')} ${String(book?.contents||'').slice(0,250)}`.toLowerCase();
 if(/(?:\bsf\b|사이언스\s*픽션|과학\s*소설|공상\s*과학|우주\s*전쟁)/i.test(txt))return 'sf';
 if(/판타지|마법|이세계|환생|빙의|드래곤/i.test(txt))return 'fantasy';
 if(/추리|미스터리|스릴러|탐정|범죄\s*소설/i.test(txt))return 'mystery';
 if(/시집|시선집|시\s*모음/i.test(txt))return 'poetry';
 if(/에세이|산문집|수필/i.test(txt))return 'essay';
 if(/자기\s*계발|성공학|습관|재테크/i.test(txt))return 'self-help';
 if(/심리|마음|감정|고민|위로/i.test(txt))return 'psychology';
 if(/소설|이야기|서사|성장|청춘|인물|일상/i.test(txt))return 'story';
 return 'other';
}

/**
 * Search diverse original queries first. Only when too few usable books are found,
 * retry shorter keywords and a genre-compatible broad fallback. Any previously
 * recommended books remain excluded from every pass.
 */
export async function discoverAiCandidates(search,queries,{now=new Date(),limit=30,minRecent=12,excluded=[],fallbackQueries=[],narrativeFocus=false,neutralGenre=false}={}){
 const excludedSet=excludedIdentitySet(excluded);
 const year=now.getFullYear();
 const searches=queries.slice(0,8);
 const seen=new Set(), buckets=[];
 let attempts=0, failed=0;
 async function searchRound(roundQueries){
  const groups=await Promise.all(roundQueries.flatMap(query=>['accuracy','latest'].map(async sort=>{
   attempts++;
   try{const result=await search(query,{sort,size:30});return {query,sort,books:(result?.documents||[]).slice(0,30)}}
   catch(e){failed++;console.error('Bookly AI Kakao search failed:',sort,String(e?.message||e).slice(0,150));return {query,sort,books:[]}}
  })));
  for(const group of groups){
   const books=[];
   for(const book of group.books){
    if(!canRecommendBook(book))continue;
    if(narrativeFocus&&unsuitableNarrativeListing(book))continue;
    if(hasMatchingIdentity(book,excludedSet)||hasMatchingIdentity(book,seen))continue;
    addBookIdentity(book,seen);
    const pubYear=publishedYear(book);
    const contents=String(book.contents||'').replace(/<[^>]*>/g,'').trim();
    const evidence=Number(Boolean((book.authors||[]).length))+Number(contents.length>=65)+Number(contents.length>=145);
    const fresh=pubYear!==null&&pubYear>=year-4&&pubYear<=year;
    books.push({...book,_evidence:evidence,_fresh:fresh,_year:pubYear});
   }
   books.sort((a,b)=>b._evidence-a._evidence||Number(b._fresh)-Number(a._fresh));
   buckets.push(books);
  }
 }
 await searchRound(searches);
 const discovered=()=>buckets.reduce((total,group)=>total+group.length,0);
 if(discovered()<Math.min(3,limit)){
  const fallback=[...new Set([
   ...searches.flatMap(shorterSearchQueries),
   ...fallbackQueries.map(v=>String(v||'').trim()).filter(v=>v.length>=2)
  ])].filter(q=>!searches.includes(q)).slice(0,7);
  if(fallback.length){
   console.info(`Bookly AI candidate fallback: original=${discovered()}, shorterQueries=${fallback.length}`);
   await searchRound(fallback);
  }
 }
 if(!discovered())console.warn(`Bookly AI candidate search empty: queries=${searches.length}, attempted=${attempts}, failed=${failed}, excluded=${excludedSet.size}`);
 const ordered=[];
 let depth=0;
 while(ordered.length<(neutralGenre?limit*3:limit)&&buckets.some(group=>group.length>depth)){
  for(let i=0;i<buckets.length&&ordered.length<(neutralGenre?limit*3:limit);i++){
   const item=buckets[i][depth];if(item)ordered.push(item);
  }
  depth++;
 }
 // When no genre preference was stated, limit any one recognizable narrow
 // topic from monopolising the LLM's 40 candidate slots. Keep broad/unknown
 // categories available and only use the soft limit when a varied pool exists.
 let balanced=ordered.slice(0,limit);
 if(neutralGenre&&ordered.length>0){
  const perCategory=new Map(), chosen=[], deferred=[];
  const cap=Math.max(5,Math.ceil(limit/5));
  for(const book of ordered){
   const category=broadBookCategory(book);
   const count=perCategory.get(category)||0;
   if(category!=='other'&&count>=cap){deferred.push(book);continue}
   perCategory.set(category,count+1);chosen.push(book);
  }
  // Do not artificially return fewer candidates if there isn't sufficient diversity.
  balanced=[...chosen,...deferred].slice(0,limit);
 }
 return balanced.map(({_evidence,_fresh,_year,...book},index)=>({...book,candidateId:`candidate-${index+1}`}));
}
