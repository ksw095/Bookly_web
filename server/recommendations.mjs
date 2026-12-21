// Port of HomeViewController.loadTodayBooks and RecommendationFilter.swift (ksw095/Bookly).
export const dailyKeywords=['한국문학 소설','세계문학 소설','문학상 수상작','에세이 베스트셀러','고전문학','인문학 교양','철학 에세이','심리학 교양','경제경영 교양','사회과학 교양','과학 교양서','역사 교양서','자기계발 베스트셀러','브랜딩 마케팅','트렌드 분석'];
const bannedKeywords=`어린이 아동 유아 초등 초등학생 초등학교 중등 중학생 청소년 아이 아이들 어린이를위한 어린이용 주니어 키즈 kids kid child children 교육 교재 교과서 참고서 문제집 학습서 학습 워크북 기출 수험서 시험대비 내신 자습서 익힘책 평가문제집 개념서 기본서 특강 강의 수업 선생님 교사용 학생용 학년 학기 동화 그림책 만화 학습만화 웹툰 코믹 애니메이션 캐릭터 캐릭터북 스토리북 그림동화 명작동화 전래동화 창작동화 스크래치 엔트리 어린이코딩 코딩교실 코딩교육 코딩공부 컴퓨팅사고력 사고력코딩 놀이 색칠 색칠북 스티커 스티커북 만들기 종이접기 퍼즐 퀴즈 숨은그림찾기 활동북 쓰기 따라쓰기 필사 세트 전집 전권 박스 박스세트 패키지 부록 별책 별책부록 카드북 노트 다이어리 굿즈 포스터 스페셜 한정판 특별판 리커버 개정판 합본 미니북 포켓북 cd dvd 오디오북 전자책 ebook 자격증 공무원 공시 토익 토플 수능 모의고사 검정고시 완벽가이드 한권으로끝내는 따라하며배우는`.split(' ');
const bannedPublishers=`천재교육 비상교육 미래엔 좋은책신사고 동아출판 디딤돌 길벗스쿨 시대고시 에듀윌 해커스 ybm ne능률 다락원 마더텅 수경출판사 개념원리 쎄듀 키출판사 한빛에듀 예림당 아이세움 아울북 웅진주니어 비룡소 창비교육`.split(' ');
export const removeHTML=s=>String(s||'').replace(/<[^>]*>/g,'');
export const normalize=s=>removeHTML(s).toLowerCase().replace(/[\s\-_·:()[\]<>]/g,'');
export function recommendable(doc){
 const title=removeHTML(doc.title).trim();
 if(!title||!String(doc.thumbnail||'').trim())return false;
 const all=normalize([title,(doc.authors||[]).join(' '),doc.publisher||'',removeHTML(doc.contents)].join(' '));
 const publisher=normalize(doc.publisher||'');
 return !bannedKeywords.some(k=>all.includes(normalize(k)))&&!bannedPublishers.some(k=>publisher.includes(normalize(k)));
}
export const uniqueKey=d=>`${removeHTML(d.title)}-${(d.authors||[]).join(',')}-${d.publisher||''}`.toLowerCase().replace(/ /g,'');
export const seriesKey=d=>`${removeHTML(d.title).toLowerCase().replace(/\d{4}/g,'').replace(/\d+/g,'').replace(/년|개정판|최신판|특별판| /g,'')}-${(d.authors||[]).join(',').toLowerCase().replace(/ /g,'')}-${String(d.publisher||'').toLowerCase().replace(/ /g,'')}`.trim();
export function koreanDayOfYear(now=new Date()){
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const [y,m,d]=day.split('-').map(Number);
 return Math.floor((Date.UTC(y,m-1,d)-Date.UTC(y,0,1))/86400000)+1;
}
export function rotatedKeywords(now=new Date()){
 const i=koreanDayOfYear(now)%dailyKeywords.length;
 return [...dailyKeywords.slice(i),...dailyKeywords.slice(0,i)];
}
export async function getDailyRecommendations(search,now=new Date()){
 const chosen=[],seen=new Set(),series=new Set(),errors=[];
 for(const keyword of rotatedKeywords(now)){
  if(chosen.length>=8)break;
  try{
   const response=await search(keyword,50);
   for(const doc of response.documents||[]){
    if(!recommendable(doc))continue;
    const key=uniqueKey(doc),group=seriesKey(doc);
    if(seen.has(key)||series.has(group))continue;
    seen.add(key);series.add(group);chosen.push(doc);break; // iOS: at most one from each keyword
   }
  }catch(e){errors.push(`${keyword}: ${e.message}`)}
 }
 if(!chosen.length&&errors.length)throw new Error('추천 데이터를 가져오지 못했습니다.');
 return {documents:chosen,partial:errors.length>0};
}

/** Current day's fixed theme. Candidate filtering is the same as the existing recommendation algorithm. */
export function todayCategory(now=new Date()){return rotatedKeywords(now)[0]}
export function recommendationCandidates(documents){
 const selected=[],seen=new Set(),series=new Set();
 for(const doc of documents||[]){
  if(!recommendable(doc))continue;
  const key=uniqueKey(doc),group=seriesKey(doc);
  if(seen.has(key)||series.has(group))continue;
  seen.add(key);series.add(group);selected.push(doc);
 }
 return selected;
}
export function chooseRecommendations(candidates,previous=[],count=3,random=Math.random){
 const previousSet=new Set(previous);
 const fresh=candidates.filter(b=>!previousSet.has(String(b.isbn||uniqueKey(b))));
 const preferred=fresh.length>=count?fresh:candidates;
 const shuffled=[...preferred];
 for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
 return shuffled.slice(0,count);
}


/** Broader searches stay within the calendar-selected topic when the Kakao search
 * snippet filter eliminates most results from the exact multiword query. */
const topicQueries={
 '한국문학 소설':['한국 소설','한국문학','장편소설'],
 '세계문학 소설':['세계문학','해외 소설','세계 고전 소설'],
 '문학상 수상작':['문학상','수상 소설','문학상 작품'],
 '에세이 베스트셀러':['에세이','한국 에세이','산문집','감성 에세이'],
 '고전문학':['고전소설','고전문학','세계 고전'],
 '인문학 교양':['인문학','인문 교양','인문학 책'],
 '철학 에세이':['철학','철학 에세이','철학 교양'],
 '심리학 교양':['심리학','심리 교양','심리학 책'],
 '경제경영 교양':['경제경영','경제학 교양','경영학'],
 '사회과학 교양':['사회과학','사회학','사회 교양'],
 '과학 교양서':['과학 교양','과학책','교양 과학'],
 '역사 교양서':['역사','역사 교양','역사책'],
 '자기계발 베스트셀러':['자기계발','자기개발','습관'],
 '브랜딩 마케팅':['브랜딩','마케팅','브랜드'],
 '트렌드 분석':['트렌드','미래 트렌드','트렌드 분석']
};
export function recommendationSearchQueries(category){
 return [...new Set([category,...(topicQueries[category]||[])])];
}
export async function collectRecommendationCandidates(search,category,minCandidates=12){
 const all=[];const seen=new Set();const groups=new Set();let successful=0;let lastError=null;
 for(const query of recommendationSearchQueries(category)){
  try{
   const response=await search(query);successful++;
   for(const doc of recommendationCandidates(response.documents)){
    const key=uniqueKey(doc),group=seriesKey(doc);
    if(seen.has(key)||groups.has(group))continue;
    seen.add(key);groups.add(group);all.push(doc);
   }
   if(all.length>=minCandidates)break;
  }catch(e){lastError=e;}
 }
 if(!successful&&lastError)throw lastError;
 return all;
}
