import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pg from 'pg';
import {randomUUID} from 'node:crypto';
import {validateProfile,normalizeQueries,selectRealBooks,askLLM} from './ai-recommendations.mjs';
import {discoverAiCandidates} from './ai-book-discovery.mjs';
import {excludedIdentitySet,hasMatchingIdentity,addBookIdentity} from './ai-book-identity.mjs';
import {structuredProfile,INTENT_PROMPT,RANKING_PROMPT,filterEvaluatedRecommendations,meaningfulAnswers} from './ai-personalization.mjs';
import {todayCategory,chooseRecommendations,collectRecommendationCandidates} from './recommendations.mjs';
import {normalizeReadingDate,validateReadingPeriod} from './reading-dates.mjs';
import {filterSearchDocuments} from './search-utils.mjs';
import {isJsonContentType} from './request-content-type.mjs';

const production=process.env.NODE_ENV==='production';
const secure=process.env.COOKIE_SECURE==='true';
const jwtSecret=process.env.JWT_SECRET;
const dbUrl=process.env.DATABASE_URL;
const appOrigin=process.env.APP_ORIGIN;
if(production){
 const mandatory=['DATABASE_URL','JWT_SECRET','KAKAO_REST_API_KEY'];
 const missing=mandatory.filter(k=>!process.env[k]);
 if(missing.length||(jwtSecret?.length||0)<32||!process.env.PGSSLROOTCERT){
  throw new Error(`Production config incomplete: ${missing.join(', ') || 'JWT_SECRET / PGSSLROOTCERT'}`);
 }
}
const pool=dbUrl?new pg.Pool({connectionString:dbUrl,ssl:process.env.PGSSLROOTCERT?{ca:(await import('node:fs')).readFileSync(process.env.PGSSLROOTCERT,'utf8'),rejectUnauthorized:true}:undefined,max:8,connectionTimeoutMillis:10000}):null;
const app=express();app.disable('x-powered-by');app.set('trust proxy','loopback');
app.use(helmet({referrerPolicy:{policy:'no-referrer'},contentSecurityPolicy:false}));
app.use(express.json({limit:'40kb'}));app.use(cookieParser());
const cookieOptions={httpOnly:true,secure,sameSite:'lax',path:'/',maxAge:7*24*60*60*1000};
const clearCookie=res=>res.clearCookie('bookly_session',{path:'/',sameSite:'lax',secure});
function error(res,status,message){return res.status(status).json({error:message})}
const authLimiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'요청이 너무 많습니다. 잠시 후 다시 시도하세요.'}});
const searchLimiter=rateLimit({windowMs:60*1000,limit:60,standardHeaders:'draft-7',legacyHeaders:false});
app.use('/api/auth',authLimiter);
app.use('/api/books',searchLimiter);
app.use('/api', (req,res,next)=>{
 if(!['POST','PUT','PATCH','DELETE'].includes(req.method))return next();
 const origin=req.get('Origin');
 const allowed=[appOrigin,...(!production?['http://localhost:5173','http://127.0.0.1:5173','http://localhost:3001','http://127.0.0.1:3001']:[])].filter(Boolean);
 if((origin&&!allowed.includes(origin))||(production&&!origin))return error(res,403,'허용되지 않은 요청 출처입니다.');
 if(req.get('Content-Type')&&!isJsonContentType(req.get('Content-Type')))return error(res,415,'JSON 요청만 허용합니다.');
 next();
});
function ready(req,res,next){if(!pool||!jwtSecret)return error(res,503,'서버 데이터베이스 또는 인증 설정이 필요합니다.');next()}
async function auth(req,res,next){
 try{const token=req.cookies.bookly_session;if(!token)throw Error();
  const data=jwt.verify(token,jwtSecret,{algorithms:['HS256']});
  const {rows}=await pool.query('SELECT id,email,email_verified_at,session_version FROM app_users WHERE id=$1',[data.sub]);
  if(!rows[0]||rows[0].session_version!==data.sv)throw Error();
  req.userId=rows[0].id;req.currentUser=rows[0];next();
 }catch{return error(res,401,'로그인이 필요합니다. 다시 로그인하세요.')}
}
const emailValid=e=>typeof e==='string'&&e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const validPassword=p=>typeof p==='string'&&p.length>=10&&p.length<=128;
const safe=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
app.get('/api/health',(_req,res)=>res.json({status:'ok',databaseConfigured:Boolean(pool),kakaoConfigured:Boolean(process.env.KAKAO_REST_API_KEY)}));
app.post('/api/auth/register',ready,safe(async(req,res)=>{
 const email=String(req.body?.email||'').trim().toLowerCase(),password=req.body?.password;
 if(!emailValid(email)||!validPassword(password))return error(res,400,'올바른 이메일과 10~128자 비밀번호를 입력하세요.');
 const hash=await bcrypt.hash(password,12),id=randomUUID();
 try{await pool.query('INSERT INTO app_users(id,email,password_hash) VALUES($1,$2,$3)',[id,email,hash]);}
 catch(e){if(e.code==='23505')return error(res,409,'이미 가입된 이메일입니다.');throw e}
 res.cookie('bookly_session',jwt.sign({sub:id,sv:0},jwtSecret,{expiresIn:'7d',algorithm:'HS256'}),cookieOptions);
 res.status(201).json({id,email});
}));
app.post('/api/auth/login',ready,safe(async(req,res)=>{
 const email=String(req.body?.email||'').trim().toLowerCase(),password=req.body?.password;
 if(!emailValid(email)||typeof password!=='string')return error(res,400,'이메일과 비밀번호를 확인하세요.');
 const {rows}=await pool.query('SELECT id,email,password_hash,session_version FROM app_users WHERE email=$1',[email]);
 const valid=rows[0]&&await bcrypt.compare(password,rows[0].password_hash);
 if(!valid)return error(res,401,'이메일 또는 비밀번호가 올바르지 않습니다.');
 res.cookie('bookly_session',jwt.sign({sub:rows[0].id,sv:rows[0].session_version},jwtSecret,{expiresIn:'7d',algorithm:'HS256'}),cookieOptions);
 res.json({id:rows[0].id,email:rows[0].email});
}));
app.put('/api/auth/password',ready,auth,safe(async(req,res)=>{
 const {currentPassword,newPassword}=req.body||{};
 if(typeof currentPassword!=='string'||!validPassword(newPassword))return error(res,400,'현재 비밀번호와 10~128자의 새 비밀번호를 입력하세요.');
 if(currentPassword===newPassword)return error(res,400,'새 비밀번호는 기존 비밀번호와 달라야 합니다.');
 const {rows}=await pool.query('SELECT password_hash FROM app_users WHERE id=$1',[req.userId]);
 if(!rows[0]||!(await bcrypt.compare(currentPassword,rows[0].password_hash)))return error(res,401,'현재 비밀번호가 올바르지 않습니다.');
 const hash=await bcrypt.hash(newPassword,12);
 const updated=await pool.query('UPDATE app_users SET password_hash=$1, session_version=session_version+1 WHERE id=$2 RETURNING session_version',[hash,req.userId]);
 // Rotate the cookie and invalidate old sessions after a password change.
 res.cookie('bookly_session',jwt.sign({sub:req.userId,sv:updated.rows[0].session_version},jwtSecret,{expiresIn:'7d',algorithm:'HS256'}),cookieOptions);
 res.json({ok:true});
}));
app.post('/api/auth/logout',(_req,res)=>{clearCookie(res);res.json({ok:true})});
app.get('/api/auth/me',ready,auth,(req,res)=>res.json({id:req.currentUser.id,email:req.currentUser.email}));
const fields='id,title,authors,publisher,isbn,datetime,thumbnail,status,rating,rating_value AS "ratingValue",memo,short_review AS "shortReview",quote,progress,created_at AS "createdAt",reading_started_at AS "readingStartedAt",reading_finished_at AS "readingFinishedAt"';
app.get('/api/my/books',ready,auth,async(req,res,next)=>{try{const {rows}=await pool.query(`SELECT ${fields} FROM books WHERE user_id=$1 ORDER BY created_at DESC`,[req.userId]);res.json(rows)}catch(e){next(e)}});
function bookInput(x){if(!x||typeof x.title!=='string'||!x.title.trim()||x.title.length>300||!['WISH','READING','DONE'].includes(x.status))throw Error('책 제목과 상태를 확인하세요.');const readingStart=normalizeReadingDate(x.readingStartedAt,'독서 시작일'),readingEnd=normalizeReadingDate(x.readingFinishedAt,'독서 종료일');validateReadingPeriod(readingStart,readingEnd);const progress=x.status==='DONE'?1:Math.max(0,Math.min(1,Number(x.progress)||0));const rating=Math.max(0,Math.min(5,Math.round(Number(x.rating)||0)));const val=x.ratingValue===null||x.ratingValue===undefined?null:Number(x.ratingValue);if(val!==null&&(!Number.isFinite(val)||val<0||val>5))throw Error('별점 범위를 확인하세요.');return [x.title.trim(),Array.isArray(x.authors)?x.authors.slice(0,10).map(String):[],String(x.publisher||'').slice(0,200),String(x.isbn||'').slice(0,80),String(x.datetime||'').slice(0,80),String(x.thumbnail||'').slice(0,1000),x.status,rating,val,String(x.memo||'').slice(0,10000),String(x.shortReview||'').slice(0,2000),String(x.quote||'').slice(0,3000),progress,readingStart,readingEnd]}
app.post('/api/my/books',ready,auth,async(req,res,next)=>{try{let v;try{v=bookInput(req.body)}catch(e){return error(res,400,e.message)}const id=randomUUID();const {rows}=await pool.query(`INSERT INTO books(id,user_id,title,authors,publisher,isbn,datetime,thumbnail,status,rating,rating_value,memo,short_review,quote,progress,reading_started_at,reading_finished_at) VALUES($1,$2,${Array.from({length:15},(_,i)=>'$'+(i+3)).join(',')}) RETURNING ${fields}`,[id,req.userId,...v]);res.status(201).json(rows[0])}catch(e){next(e)}});
app.put('/api/my/books/:id',ready,auth,async(req,res,next)=>{try{let v;try{v=bookInput(req.body)}catch(e){return error(res,400,e.message)}const setters=['title','authors','publisher','isbn','datetime','thumbnail','status','rating','rating_value','memo','short_review','quote','progress','reading_started_at','reading_finished_at'].map((f,i)=>`${f}=$${i+3}`).join(',');const {rows}=await pool.query(`UPDATE books SET ${setters}, updated_at=NOW() WHERE id=$1 AND user_id=$2 RETURNING ${fields}`,[req.params.id,req.userId,...v]);if(!rows[0])return error(res,404,'도서를 찾을 수 없습니다.');res.json(rows[0])}catch(e){next(e)}});
app.delete('/api/my/books/:id',ready,auth,async(req,res,next)=>{try{const result=await pool.query('DELETE FROM books WHERE id=$1 AND user_id=$2',[req.params.id,req.userId]);if(!result.rowCount)return error(res,404,'도서를 찾을 수 없습니다.');res.json({ok:true})}catch(e){next(e)}});

app.delete('/api/auth/me',ready,auth,safe(async(req,res)=>{
 await pool.query('DELETE FROM app_users WHERE id=$1',[req.userId]);
 clearCookie(res);res.json({ok:true});
}));
const allowedTargets=new Set(['title','person','publisher']);
async function kakaoSearch(query,{page=1,size=20,sort='accuracy',target}={}){
 if(!process.env.KAKAO_REST_API_KEY)throw Error('KAKAO_REST_API_KEY가 설정되지 않았습니다.');
 const params=new URLSearchParams({query,sort,page:String(page),size:String(size)});
 if(allowedTargets.has(target))params.set('target',target);
 const response=await fetch(`https://dapi.kakao.com/v3/search/book?${params}`,{headers:{Authorization:`KakaoAK ${process.env.KAKAO_REST_API_KEY}`},signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error(`Kakao API status ${response.status}`);
 return response.json();
}
app.get('/api/books',safe(async(req,res)=>{
 const query=String(req.query.query||'').trim().slice(0,120);
 if(!query)return error(res,400,'검색어를 입력하세요.');
 try{
  const page=Math.min(50,Math.max(1,Math.floor(Number(req.query.page)||1)));
  const target=String(req.query.target||'title');
  const upstream=await kakaoSearch(query,{page,size:20,sort:req.query.sort==='latest'?'latest':'accuracy',target});
  res.json({...upstream,documents:filterSearchDocuments(upstream.documents,query,target)});
 }catch(e){console.error('Kakao search failed',e.message);return error(res,502,'도서 API와 통신할 수 없습니다.')}
}));
let recommendationsCache={day:'',category:'',candidates:[],pending:null};
app.get('/api/recommendations/today',searchLimiter,safe(async(req,res)=>{
 const now=new Date();
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const category=todayCategory(now);
 try{
  if(recommendationsCache.day!==day||recommendationsCache.category!==category||!recommendationsCache.candidates.length){
   // Concurrent requests share one Kakao query. Cache candidates, not the selected three books.
   if(!recommendationsCache.pending){
    recommendationsCache.pending=collectRecommendationCandidates(query=>kakaoSearch(query,{size:50}),category).then(candidates=>{
     recommendationsCache={day,category,candidates,pending:null};
     return candidates;
    }).finally(()=>{recommendationsCache.pending=null});
   }
   await recommendationsCache.pending;
  }
  if(!recommendationsCache.candidates.length)return error(res,502,'추천 도서 후보를 찾지 못했습니다. 잠시 후 다시 시도해주세요.');
  const previous=String(req.query.exclude||'').split(',').filter(Boolean).slice(0,20);
  const documents=chooseRecommendations(recommendationsCache.candidates,previous,3);
  res.set('Cache-Control','no-store');
  res.json({category,documents,partial:false});
 }catch(e){console.error('recommendations failed',e.message);error(res,502,'오늘의 추천 도서를 가져오지 못했습니다.')}
}));
const aiLimiter=rateLimit({windowMs:15*60*1000,limit:8,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'AI 추천 요청이 많습니다. 잠시 후 다시 시도하세요.'}});
app.post('/api/recommendations/ai',aiLimiter,ready,auth,safe(async(req,res)=>{
 let profile;try{profile=validateProfile(req.body)}catch(e){return error(res,400,e.message)}
 if(!process.env.GEMINI_API_KEY)return error(res,503,'AI 추천 기능을 사용하려면 서버에 GEMINI_API_KEY를 설정해야 합니다.');
 const {excluded,...userProfile}=profile;
 try{
  // Keep the existing two Gemini calls: first structured discovery, then evidence-based ranking.
  const structured=structuredProfile(userProfile);
  const intent=await askLLM([{role:'system',content:INTENT_PROMPT},{role:'user',content:JSON.stringify(structured)}]);
  const queries=normalizeQueries(intent.searchQueries);
  if(!queries.length)return error(res,502,'AI가 적절한 검색 조건을 생성하지 못했습니다. 다시 시도해 주세요.');
  // Search both relevance and recency, with balanced contributions from each theme.
  // Fallback genres are derived from the user's own preferences, not assumed moods.
  const genres=meaningfulAnswers(userProfile.answers[4]);
  const neutralGenre=genres.length===0;
  const genreChoices=genres.join(' ');
  const fallbackGenres=['소설','에세이','판타지','추리','미스터리','역사','과학','인문','철학','심리','성장','모험','로맨스','경제','자기계발']
   .filter(term=>genreChoices.includes(term));
  const experience=meaningfulAnswers(userProfile.answers[3]).join(' ');
  const narrativeFocus=/몰입|이야기|공감|서사|인물/.test(experience)&&!/지식 습득/.test(experience);
  // When genre is neutral, protect against model-created genre fixation.
  // Broad searches provide alternatives, while the second Gemini pass still
  // judges user suitability rather than blindly preferring any genre.
  const diversityQueries=neutralGenre?(narrativeFocus?['소설','성장 소설','에세이']:['소설','에세이','인문']):[];
  const searchQueries=[...new Set([...queries,...diversityQueries])].slice(0,8);
  const fallbackQueries=[...new Set([...fallbackGenres,...(neutralGenre?['소설','에세이']:[])])];
  const candidates=await discoverAiCandidates(kakaoSearch,searchQueries,{excluded,limit:40,fallbackQueries,narrativeFocus,neutralGenre});
  if(!candidates.length)return error(res,409,'아직 추천하지 않은 책을 찾지 못했어요. 설문 조건을 수정해 다시 시도해 주세요.');
  const compact=candidates.map(({candidateId,title,authors,publisher,contents,datetime})=>({candidateId,title,authors,publisher,contents:String(contents||'').slice(0,600),year:String(datetime||'').slice(0,4)}));
  const ranked=await askLLM([{role:'system',content:RANKING_PROMPT},{role:'user',content:JSON.stringify({profile:structured,interpretation:{summary:String(intent.summary||'').slice(0,500),positiveConstraints:intent.positiveConstraints||[],negativeConstraints:intent.negativeConstraints||[],primaryPriority:String(intent.primaryPriority||'').slice(0,120)},candidates:compact})}]);
  // Defense in depth: never return a previously recommended title under a different ISBN,
  // nor two editions of the same work within one response.
  const used=excludedIdentitySet(excluded);
  const recommendations=selectRealBooks(candidates,filterEvaluatedRecommendations(candidates,ranked,userProfile))
   .filter(({book})=>{if(hasMatchingIdentity(book,used))return false;addBookIdentity(book,used);return true;});
  if(!recommendations.length)return error(res,502,'AI 추천 결과를 확인할 수 없습니다. 다시 시도해 주세요.');
  res.set('Cache-Control','no-store');res.json({summary:String(intent.summary||'').slice(0,600),recommendations});
 }catch(e){console.error('AI recommendations failed:',e.message);return error(res,502,'AI 추천 중 오류가 발생했습니다. 서버의 AI API 설정과 호출 한도를 확인해 주세요.');}
}));
app.use((err,req,res,next)=>{if(err.message?.includes('유효하지 않거나 만료된 링크'))return error(res,400,err.message);console.error(err);error(res,500,'서버 요청 처리 중 오류가 발생했습니다.')});
app.listen(Number(process.env.PORT)||3001,'127.0.0.1',()=>console.log('Bookly API running on loopback'));
