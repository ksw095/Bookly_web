import type {Book, KakaoBook, User, Status} from '../model';


/** Development-only demo. No production authentication and no AWS requests. */
export const previewUser: User = {id:'preview-user', email:'preview@bookly.local'};
const now = '2026-11-01T09:00:00.000Z';
const seed: Array<{title:string;authors:string[];publisher:string;status:Status;color:string;rating:number;progress:number;review:string;quote:string}> = [
  {title:'데미안',authors:['헤르만 헤세'],publisher:'민음사',status:'READING',color:'#334b66',rating:0,progress:.65,review:'',quote:''},
  {title:'불편한 편의점',authors:['김호연'],publisher:'나무옆의자',status:'READING',color:'#bd945b',rating:0,progress:.32,review:'',quote:''},
  {title:'아몬드',authors:['손원평'],publisher:'창비',status:'DONE',color:'#6c8d79',rating:5,progress:1,review:'서로 다른 감정을 이해하는 이야기',quote:'이해한다는 것은 무엇일까.'},
  {title:'달러구트 꿈 백화점',authors:['이미예'],publisher:'팩토리나인',status:'DONE',color:'#86749c',rating:4,progress:1,review:'상상력이 가득한 따뜻한 소설',quote:'오늘 밤에는 어떤 꿈을 꿀까.'},
  {title:'채식주의자',authors:['한강'],publisher:'창비',status:'DONE',color:'#567868',rating:5,progress:1,review:'오래 곱씹게 되는 작품',quote:'내면의 세계를 바라보는 시선.'},
  {title:'모순',authors:['양귀자'],publisher:'쓰다',status:'WISH',color:'#9b6472',rating:0,progress:0,review:'',quote:''},
  {title:'어린 왕자',authors:['앙투안 드 생텍쥐페리'],publisher:'문예출판사',status:'DONE',color:'#3e7291',rating:5,progress:1,review:'어른이 되어 읽으니 더욱 새로운 책',quote:'가장 중요한 것은 눈에 보이지 않아.'},
  {title:'1984',authors:['조지 오웰'],publisher:'민음사',status:'WISH',color:'#855c56',rating:0,progress:0,review:'',quote:''},
  {title:'사피엔스',authors:['유발 하라리'],publisher:'김영사',status:'READING',color:'#748d99',rating:0,progress:.15,review:'',quote:''},
  {title:'작별하지 않는다',authors:['한강'],publisher:'문학동네',status:'WISH',color:'#6a7898',rating:0,progress:0,review:'',quote:''},
  {title:'노르웨이의 숲',authors:['무라카미 하루키'],publisher:'민음사',status:'DONE',color:'#657e63',rating:4,progress:1,review:'깊은 여운이 남는다',quote:'시간은 누구에게나 다르게 흘러간다.'},
  {title:'파친코',authors:['이민진'],publisher:'인플루엔셜',status:'DONE',color:'#936e53',rating:5,progress:1,review:'인물들이 살아 있는 듯했다',quote:'매일을 살아낸다는 것.'},
  {title:'이기적 유전자',authors:['리처드 도킨스'],publisher:'을유문화사',status:'WISH',color:'#3e7772',rating:0,progress:0,review:'',quote:''},
  {title:'미드나잇 라이브러리',authors:['매트 헤이그'],publisher:'인플루엔셜',status:'READING',color:'#53689a',rating:0,progress:.47,review:'',quote:''},
  {title:'물고기는 존재하지 않는다',authors:['룰루 밀러'],publisher:'곰출판',status:'WISH',color:'#8e899b',rating:0,progress:0,review:'',quote:''},
  {title:'나미야 잡화점의 기적',authors:['히가시노 게이고'],publisher:'현대문학',status:'DONE',color:'#9c8561',rating:4,progress:1,review:'사람을 이어주는 이야기',quote:'누군가에게 건네는 작은 답장.'},
  {title:'코스모스',authors:['칼 세이건'],publisher:'사이언스북스',status:'WISH',color:'#415b85',rating:0,progress:0,review:'',quote:''},
  {title:'총, 균, 쇠',authors:['재레드 다이아몬드'],publisher:'문학사상',status:'WISH',color:'#80664c',rating:0,progress:0,review:'',quote:''}
];
function escapeXml(s:string){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')}
function cover(title:string,author:string,color:string):string {
 const text=title.length>10?title.slice(0,9)+'…':title;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="340" viewBox="0 0 240 340"><rect width="240" height="340" fill="${color}"/><rect x="14" y="12" width="212" height="316" rx="3" fill="none" stroke="#ffffff" stroke-opacity="0.25"/><path d="M28 57H212" stroke="white" stroke-opacity=".25"/><text x="120" y="38" text-anchor="middle" fill="white" font-size="11" letter-spacing="3" font-family="sans-serif">BOOKLY</text><text x="120" y="159" text-anchor="middle" fill="white" font-weight="bold" font-size="25" font-family="sans-serif">${escapeXml(text)}</text><text x="120" y="261" text-anchor="middle" fill="white" font-size="15" font-family="sans-serif">${escapeXml(author.slice(0,16))}</text></svg>`;
 return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
export const mockCatalogue:KakaoBook[]=seed.map((b,i)=>({
 title:b.title,authors:b.authors,publisher:b.publisher,isbn:`978890000${String(i).padStart(4,'0')}`,datetime:`202${i%6}-03-12T00:00:00.000+09:00`,thumbnail:cover(b.title,b.authors[0],b.color),contents:`『${b.title}』은(는) ${b.authors[0]}의 작품입니다. 이 설명은 로컬 화면 미리보기를 위한 예시이며 실제 카카오 도서 소개가 아닙니다.`,url:'',price:15000+i*500,sale_price:14000+i*400
}));
const initialBooks:Book[]=seed.map((b,i)=>({id:`preview-book-${i+1}`,title:b.title,authors:b.authors,publisher:b.publisher,isbn:mockCatalogue[i].isbn,datetime:mockCatalogue[i].datetime,thumbnail:mockCatalogue[i].thumbnail,status:b.status,rating:b.rating,ratingValue:b.rating||null,memo:b.status==='DONE'?'로컬 미리보기용 독서 메모입니다.':'',shortReview:b.review||null,quote:b.quote||null,progress:b.progress,createdAt:now,readingStartedAt:b.status==='WISH'?null:`2026-${String((i%8)+2).padStart(2,'0')}-05T09:00:00.000Z`,readingFinishedAt:b.status==='DONE'?`2026-${String((i%8)+3).padStart(2,'0')}-22T09:00:00.000Z`:null}));
const key='bookly-preview-v035-books';
let inMemory=initialBooks.map(x=>({...x}));
export function getMockBooks():Book[]{
 try{const text=window.sessionStorage.getItem(key);if(text){const parsed=JSON.parse(text);if(Array.isArray(parsed))return parsed as Book[]}}catch{}return inMemory.map(x=>({...x}));
}
function setMockBooks(books:Book[]){inMemory=books;try{window.sessionStorage.setItem(key,JSON.stringify(books))}catch{}}
function parseBody(options?:RequestInit):Record<string,unknown>{try{return JSON.parse(String(options?.body||'{}'))}catch{return {}}}
export async function mockRequest<T>(path:string,options?:RequestInit):Promise<T>{
 const method=(options?.method||'GET').toUpperCase();const body=parseBody(options);
 let result:unknown;
 if(path==='/auth/me'&&method==='DELETE')result={ok:true};
 else if(path==='/auth/me')result=previewUser;
 else if(path==='/auth/logout')result={ok:true};
 else if(path==='/auth/password')result={ok:true};
 else if(path==='/my/books'&&method==='GET')result=getMockBooks();
 else if(path==='/my/books'&&method==='POST'){
   const next={...body,id:`preview-added-${Date.now()}`,createdAt:new Date().toISOString(),ratingValue:body.rating??null,shortReview:body.shortReview??null,quote:body.quote??null} as Book;
   setMockBooks([next,...getMockBooks()]);result=next;
 }
 else if(path.startsWith('/my/books/')&&method==='PUT'){
   const id=decodeURIComponent(path.substring('/my/books/'.length));
   setMockBooks(getMockBooks().map(book=>book.id===id?{...book,...body,id} as Book:book));result=getMockBooks().find(book=>book.id===id);
 }
 else if(path.startsWith('/my/books/')&&method==='DELETE'){
   const id=decodeURIComponent(path.substring('/my/books/'.length));setMockBooks(getMockBooks().filter(book=>book.id!==id));result={ok:true};
 }
 else if(path==='/recommendations/ai'&&method==='POST'){
   const mood=Array.isArray(body.answers)?String((body.answers as string[][])?.[0]?.[0]||'현재 기분'): '현재 기분';
   result={summary:`[미리보기 예시] ${mood}에 대한 설문 응답을 기반으로 선정한 예시입니다. 실제 AI 및 카카오 API를 호출하지 않았습니다.`,recommendations:[{book:mockCatalogue[0],reason:'[미리보기 예시] 자신의 마음을 돌아보는 이야기를 찾는 상황을 가정했어요.'},{book:mockCatalogue[2],reason:'[미리보기 예시] 인물의 감정을 이해하는 이야기입니다.'},{book:mockCatalogue[3],reason:'[미리보기 예시] 새로운 세계에 몰입하고 싶은 상황을 가정했어요.'}]};
 }
 else if(path.startsWith('/recommendations/today')){
   const themes=['한국문학 소설','세계문학 소설','문학상 수상작','에세이 베스트셀러','고전문학','인문학 교양','철학 에세이','심리학 교양','경제경영 교양','사회과학 교양','과학 교양서','역사 교양서','자기계발 베스트셀러','브랜딩 마케팅','트렌드 분석'];
   const day=new Date(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())+'T00:00:00Z');
   const start=new Date(Date.UTC(day.getUTCFullYear(),0,1));
   const dayNo=Math.floor((day.getTime()-start.getTime())/86400000)+1;
   const category=themes[dayNo%themes.length];
   const exclude=new Set(new URLSearchParams(path.split('?')[1]).get('exclude')?.split(',').filter(Boolean)||[]);
   const fresh=mockCatalogue.filter(b=>!exclude.has(b.isbn));
   const choices=(fresh.length>=3?fresh:mockCatalogue).sort(()=>Math.random()-.5).slice(0,3);
   result={category,documents:choices,partial:false};
 }
 else if(path.startsWith('/books?')){
   const params=new URLSearchParams(path.split('?')[1]);const q=(params.get('query')||'').trim().toLowerCase();const target=params.get('target')||'title';const sort=params.get('sort')||'accuracy';const page=Math.max(1,Number(params.get('page')||1));
   const filtered=mockCatalogue.filter(b=>{
      if(!q)return false;
      const value=target==='person'?b.authors.join(' '):target==='publisher'?b.publisher:b.title;
      return value.toLowerCase().includes(q);
   });
   if(sort==='latest')filtered.sort((a,b)=>b.datetime.localeCompare(a.datetime));
   result={documents:filtered.slice((page-1)*20,page*20),meta:{total_count:filtered.length,pageable_count:filtered.length,is_end:page*20>=filtered.length}};
 }
 else throw new Error('미리보기에서 지원하지 않는 요청입니다.');
 return result as T;
}
