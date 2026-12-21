import {useEffect,useState} from 'react';
import {Sparkles,ArrowLeft,ArrowRight,LoaderCircle,RefreshCw,CheckCircle2,ClipboardList,ChevronDown,ChevronUp,Pencil,Trash2,History} from 'lucide-react';
import type {Book,KakaoBook} from '../model';
import {api} from '../api';
import BookCover from '../components/BookCover';
import BookDetailModal from '../components/BookDetailModal';
import {cleanBookText} from '../utils/format';
import {bookIdentityKeys} from '../utils/bookIdentity';

const UNKNOWN_MOOD='지금 감정을 잘 모르겠어요';
const CUSTOM_PREFIX='직접 입력: ';
const summaryFields=[{label:'현재 기분',idx:0},{label:'기분에 영향을 준 상황',idx:1},{label:'원하는 감정',idx:2},{label:'원하는 독서 경험',idx:3},{label:'선호 장르',idx:4},{label:'책의 분위기',idx:5},{label:'읽기 난이도',idx:6},{label:'선호 분량',idx:7},{label:'피하고 싶은 요소',idx:8},{label:'가장 중요한 추천 기준',idx:9}];
const questions=[
 {title:'지금 기분에 가장 가까운 것은?',options:['편안함','불안함','우울함','설렘','지침','복잡함'],multi:true,required:true},
 {title:'그 기분에 영향을 준 상황은?',options:['학업·진로','인간관계','일·업무','일상의 반복','특별한 이유 없음'],multi:false,required:false},
 {title:'책을 읽고 나서 어떤 감정을 느끼고 싶나요?',options:['위로받고 싶다','기분 전환하고 싶다','용기를 얻고 싶다','생각을 정리하고 싶다','흥미와 긴장감을 느끼고 싶다'],multi:false,required:true},
 {title:'어떤 독서 경험을 원하나요?',options:['현실에 공감하는 이야기','현실을 잊게 하는 몰입','깊은 생각과 성찰','새로운 지식 습득'],multi:false,required:true},
 {title:'선호하는 도서 종류는?',options:['소설','에세이','인문·철학','과학·역사','자기계발','상관없음'],multi:true,required:false},
 {title:'책의 분위기는 어느 쪽이 좋나요?',options:['따뜻하고 잔잔함','밝고 유쾌함','진지하고 묵직함','긴장감 있고 강렬함','상관없음'],multi:false,required:false},
 {title:'읽기 편한 난이도는?',options:['가볍게 읽기 쉬운 책','적당히 생각할 거리 있는 책','깊이 있고 어려운 책'],multi:false,required:false},
 {title:'선호하는 분량은?',options:['200쪽 미만','200~350쪽','350쪽 이상','상관없음'],multi:false,required:false},
 {title:'피하고 싶은 요소는?',options:['무거운 결말','폭력적 묘사','지나치게 교훈적인 내용','전문적인 설명','없음'],multi:true,required:false},
 {title:'지금 가장 중요한 추천 기준은?',options:['현재 기분과의 적합성','재미와 몰입감','읽기 쉬운 정도','새로운 관점','평소 취향과의 유사성'],multi:false,required:true}
] as const;
type Recommendation={book:KakaoBook;reason:string};
type Result={summary:string;recommendations:Recommendation[]};
type SavedSession={id:string;signature:string;answers:string[][];message:string;createdAt:string;batches:Result[]};
const emptyAnswers=()=>questions.map(()=>[] as string[]);
const makeAnswers=(intent:string)=>questions.map((_,i)=>i===2&&intent==='위로받고 싶다'?[intent]:i===3&&['현실을 잊게 하는 몰입','새로운 지식 습득'].includes(intent)?[intent]:[]);
const bookKey=(b:KakaoBook)=>{const isbn=String(b.isbn||'').trim().split(/\s+/).filter(Boolean).at(-1);return isbn&&/^(?:[0-9Xx-]{10,20})$/.test(isbn)?`isbn:${isbn}`:`title:${String(b.title||'').trim().toLowerCase()}:${(b.authors||[]).join(',').toLowerCase()}`};
const signatureFor=(answers:string[][],message:string)=>JSON.stringify({answers,message:message.trim()});
function readSessions(key:string):SavedSession[]{try{const raw=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(raw))return [];return raw.filter((v):v is SavedSession=>Boolean(v&&typeof v.id==='string'&&typeof v.signature==='string'&&Array.isArray(v.answers)&&Array.isArray(v.batches)))}catch{return []}}
const makeId=()=>`${Date.now()}-${Math.random().toString(36).slice(2,8)}`;

/** This request is a single HTTP call: show activity, not fictitious stage completion. */
function RecommendationLoading({more=false}:{more?:boolean}){
 return <div className={'ai-search-feedback'+(more?' ai-search-feedback-inline':'')} role="status" aria-live="polite" aria-label="AI가 도서를 검색하고 평가하고 있습니다">
  <span className="ai-search-spinner" aria-hidden="true"><LoaderCircle size={30}/></span>
  <div className="ai-search-feedback-copy"><strong>{more?'다른 책 3권을 찾고 있어요':'당신에게 어울리는 책을 찾고 있어요'}</strong><p>독서 취향 분석 · 실제 도서 탐색 · 조건별 적합성 검토</p><small>AI와 도서 검색 서비스의 응답을 기다리는 중입니다. 결과가 준비되면 자동으로 표시돼요.</small></div>
  <span className="ai-search-dots" aria-hidden="true"><i/><i/><i/></span>
 </div>
}

export default function AiRecommendPage({books,onSaved,initialIntent='',storageOwner='preview'}:{books:Book[];onSaved:()=>Promise<void>;initialIntent?:string;storageOwner?:string}){
 const storageKey=`bookly:ai-recommendations:v2:${storageOwner.toLowerCase()}`;
 const [sessions,setSessions]=useState<SavedSession[]>(()=>readSessions(storageKey));
 // A new visit to the AI tab starts at the questionnaire. Previous recommendations
 // remain in localStorage and can be reopened explicitly from the history panel.
 const [currentId,setCurrentId]=useState('');
 const [answers,setAnswers]=useState<string[][]>(()=>makeAnswers(initialIntent));
 const [message,setMessage]=useState('');
 const [step,setStep]=useState(0);
 const [customInputs,setCustomInputs]=useState<string[]>(()=>questions.map((_,i)=>answers[i].find(v=>v.startsWith(CUSTOM_PREFIX))?.slice(CUSTOM_PREFIX.length)||''));
 const [otherOpen,setOtherOpen]=useState<boolean[]>(()=>questions.map((_,i)=>answers[i].some(v=>v.startsWith(CUSTOM_PREFIX))));
 const [showAllSummary,setShowAllSummary]=useState(false);
 const [loading,setLoading]=useState(false),[error,setError]=useState(''),[result,setResult]=useState<Result|null>(null);
 const [selected,setSelected]=useState<KakaoBook|null>(null);
 const [showHistory,setShowHistory]=useState(false),[batchIndex,setBatchIndex]=useState(0);
 const index=Math.min(step,9),q=questions[index];
 const current=sessions.find(s=>s.id===currentId);
 const completedFields=summaryFields.filter(item=>answers[item.idx].length>0);
 const visibleSummaryFields=showAllSummary?completedFields:completedFields.slice(0,5);
 const allStoredCount=sessions.reduce((count,s)=>count+s.batches.reduce((total,b)=>total+b.recommendations.length,0),0);
 useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(sessions))}catch{/* storage full or disabled: current page still works */}},[sessions,storageKey]);
 function choose(option:string){setAnswers(old=>old.map((a,i)=>{if(i!==index)return a;const custom=a.filter(x=>x.startsWith(CUSTOM_PREFIX));if(!q.multi)return [option];if(option==='없음'||option==='상관없음')return [option];const withoutUnknown=index===0?a.filter(x=>x!==UNKNOWN_MOOD):a;if(withoutUnknown.includes(option))return withoutUnknown.filter(x=>x!==option);const base=withoutUnknown.filter(x=>x!=='없음'&&x!=='상관없음'&&!x.startsWith(CUSTOM_PREFIX));return [...base,option].slice(0,5-custom.length).concat(custom)}));if(!q.multi)setOtherOpen(old=>old.map((v,i)=>i===index?false:v))}
 function toggleUnknownMood(){setAnswers(old=>old.map((a,i)=>i===0?(a.includes(UNKNOWN_MOOD)?[]:[UNKNOWN_MOOD]):a));setOtherOpen(old=>old.map((v,i)=>i===0?false:v))}
 function toggleOther(){const open=!otherOpen[index];setOtherOpen(old=>old.map((v,i)=>i===index?open:v));setAnswers(old=>old.map((a,i)=>i===index?(open?(q.multi?a.filter(x=>x!==UNKNOWN_MOOD&&x!=='없음'&&x!=='상관없음').slice(0,4):[]).concat(customInputs[index].trim()?[CUSTOM_PREFIX+customInputs[index].trim()]:[]):a.filter(x=>!x.startsWith(CUSTOM_PREFIX))):a))}
 function changeCustom(value:string){const v=value.slice(0,60);setCustomInputs(old=>old.map((x,i)=>i===index?v:x));setAnswers(old=>old.map((a,i)=>i===index?([...a.filter(x=>!x.startsWith(CUSTOM_PREFIX)),...(v.trim()?[CUSTOM_PREFIX+v.trim()]:[])]).slice(0,5):a))}
 const canContinue=(!q.required||answers[index].length>0)&&(!otherOpen[index]||Boolean(customInputs[index].trim()));
 function goToQuestion(n:number){setStep(n);setError('');setShowAllSummary(false);setResult(null);window.scrollTo({top:0,behavior:'smooth'})}
 function startFresh(){setCurrentId('');setAnswers(emptyAnswers());setMessage('');setOtherOpen(questions.map(()=>false));setCustomInputs(questions.map(()=>''));setResult(null);setError('');setStep(0);setShowHistory(false)}
 function editAnswers(){setResult(null);setStep(0);setError('');setShowHistory(false)}
 function selectSession(s:SavedSession,batch=s.batches.length-1){setCurrentId(s.id);setAnswers(s.answers.map(a=>[...a]));setMessage(s.message);setOtherOpen(questions.map((_,i)=>s.answers[i]?.some(v=>v.startsWith(CUSTOM_PREFIX))||false));setCustomInputs(questions.map((_,i)=>s.answers[i]?.find(v=>v.startsWith(CUSTOM_PREFIX))?.slice(CUSTOM_PREFIX.length)||''));setResult(s.batches[batch]);setBatchIndex(batch);setStep(10);setError('');window.scrollTo({top:0,behavior:'smooth'})}
 async function submit(){setError('');setLoading(true);try{
  const signature=signatureFor(answers,message);
  const matched=current?.signature===signature?current:undefined;
  const excluded=[...new Set(sessions.filter(s=>s.signature===signature).flatMap(s=>s.batches.flatMap(b=>b.recommendations.flatMap(r=>bookIdentityKeys(r.book)))))].slice(-300);
  const response=await api.aiRecommend({answers,message,excludeBooks:excluded});
  // Also guard the browser result: avoid repeats across requests and within this batch.
  const used=new Set(excluded);
  const fresh=response.recommendations.filter(r=>{
   const keys=bookIdentityKeys(r.book);
   if(keys.some(key=>used.has(key)))return false;
   keys.forEach(key=>used.add(key));
   return true;
  });
  if(!fresh.length)throw Error('새로운 추천 책을 찾지 못했어요. 다른 독서 조건으로 시도해 주세요.');
  const batch={...response,recommendations:fresh};
  const id=matched?.id||makeId();
  const next:SavedSession={id,signature,answers:answers.map(a=>[...a]),message,createdAt:matched?.createdAt||new Date().toISOString(),batches:[...(matched?.batches||[]),batch]};
  setSessions(old=>[next,...old.filter(s=>s.id!==id)]);setCurrentId(id);setResult(batch);setBatchIndex(next.batches.length-1);setShowHistory(false);
 }catch(e){setError((e as Error).message)}finally{setLoading(false)}}
 function deleteSession(session:SavedSession){
  const count=session.batches.reduce((total,b)=>total+b.recommendations.length,0);
  if(!window.confirm(`이 추천 세션의 도서 ${count}권과 설문 답변을 삭제할까요?\n다른 추천 세션과 나의 서재는 그대로 유지됩니다.`))return;
  setSessions(old=>old.filter(s=>s.id!==session.id));
  if(currentId===session.id){
   // The displayed recommendation belongs to the deleted session.
   // Return to the questionnaire without altering the remaining sessions.
   startFresh();
   setShowHistory(true);
  }
 }
 const bookCards=(recommendations:Recommendation[],prefix:string)=>recommendations.map(({book,reason},i)=><article className="ai-result-card" key={`${prefix}-${bookKey(book)}-${i}`}><div className="ai-result-book"><BookCover src={book.thumbnail} title={book.title}/><div><span className="ai-result-rank">PICK {String(i+1).padStart(2,'0')}</span><h3>{cleanBookText(book.title)}</h3><p>{book.authors.join(', ')||'저자 미상'}</p><small>{book.publisher}{/^\d{4}/.test(book.datetime||'')?` · ${book.datetime.slice(0,4)}년 출간`:''}</small></div></div><p className="ai-result-reason">{reason}</p><button className="btn-primary" type="button" onClick={()=>setSelected(book)}>상세 보기 · 서재 담기 <ArrowRight size={15}/></button></article>);
 return <><div className="page-heading ai-page-heading"><p className="eyebrow">BOOKLY AI · PERSONALIZED DISCOVERY</p><h1>지금 나에게 필요한 책</h1><p>같은 기분이어도 원하는 이야기는 다르니까. 나의 상황과 독서 취향을 함께 살펴볼게요.</p>{!result&&sessions.length>0&&<div className="ai-past-link-row"><button className="btn-secondary" type="button" onClick={()=>setShowHistory(v=>!v)}><History size={16}/> 지난 AI 추천 {allStoredCount}권 {showHistory?'접기':'살펴보기'}</button></div>}</div>
 {!result?<div className="ai-layout"><section className="ai-question-panel"><div className="ai-step-head"><span><Sparkles size={17}/> 독서 취향 알아보기</span><strong>{step<10?`${step+1} / 10`:'마지막 단계'}</strong></div><div className="ai-progress"><span style={{width:`${(step+1)/11*100}%`}}/></div>
 {step<10?<><p className="eyebrow">QUESTION {String(step+1).padStart(2,'0')}</p><h2>{q.title}</h2><p className="ai-helper">{index===0?'복수 선택하거나 직접 적어도 괜찮아요.':q.multi?'여러 개 선택할 수 있어요.':'하나를 선택해 주세요.'}{!q.required?' · 건너뛰어도 괜찮아요.':''}</p><div className="ai-options">{q.options.map(o=><button type="button" key={o} className={'ai-option'+(answers[index].includes(o)?' chosen':'')} onClick={()=>choose(o)} aria-pressed={answers[index].includes(o)}><span>{o}</span>{answers[index].includes(o)?<CheckCircle2 size={19}/>:<span className="ai-empty-circle"/>}</button>)}</div><div className="ai-other-block"><button type="button" className={'ai-mood-extra'+(otherOpen[index]?' selected':'')} onClick={toggleOther} aria-expanded={otherOpen[index]}>기타 · 직접 입력 {otherOpen[index]?<CheckCircle2 size={17}/>:null}</button>{otherOpen[index]&&<div className="ai-mood-input"><label htmlFor={`ai-custom-${index}`}>선택지에 없는 생각이나 취향을 적어 주세요.</label><input id={`ai-custom-${index}`} value={customInputs[index]} maxLength={60} onChange={e=>changeCustom(e.target.value)} placeholder="직접 입력해 주세요"/><small>{customInputs[index].length} / 60</small></div>}{index===0&&<button type="button" className={'ai-mood-extra'+(answers[0].includes(UNKNOWN_MOOD)?' selected':'')} onClick={toggleUnknownMood}>지금 감정을 잘 모르겠어요 {answers[0].includes(UNKNOWN_MOOD)?<CheckCircle2 size={17}/>:null}</button>}</div></>:<><p className="eyebrow">YOUR STORY</p><h2>지금의 상황을 조금 더 들려주세요.</h2><p className="ai-helper">왜 그런 기분인지, 어떤 책은 읽고 싶지 않은지 자유롭게 적어 주세요. 선택 문항만으로 표현하기 어려운 맥락을 AI가 참고해요.</p><textarea className="ai-story" maxLength={1000} rows={7} value={message} onChange={e=>setMessage(e.target.value)} placeholder="예: 취업 준비로 불안해요. 무조건 긍정적인 자기계발서보다는 현실적인 인물 이야기로 공감하고 싶어요."/><small className="ai-counter">{message.length} / 1000</small><p className="ai-privacy">설문과 자유 입력은 Gemini API로 전송되고 Bookly DB에는 저장되지 않아요. 추천 내역과 답변은 이 브라우저에 저장되며, 전체 추천 목록에서 삭제할 수 있어요. 민감한 개인정보는 입력하지 마세요.</p></>}
 <div className="ai-nav"><button type="button" className="btn-secondary" disabled={step===0||loading} onClick={()=>setStep(v=>v-1)}><ArrowLeft size={16}/> 이전</button><div className="grow"/>{step<10?<button className="btn-primary" type="button" disabled={!canContinue||loading} onClick={()=>setStep(s=>s+1)}>다음 <ArrowRight size={16}/></button>:<button type="button" className="btn-primary" disabled={loading} onClick={()=>void submit()}>{loading?<><LoaderCircle className="spin" size={16}/> 추천 도서 찾는 중...</>:<><Sparkles size={16}/> 맞춤 도서 추천받기</>}</button>}</div>{loading&&<RecommendationLoading/>}{error&&<p className="error" role="alert">{error}</p>}</section>
 <aside className="ai-summary-panel" aria-label="현재 나의 추천 프로필"><div className="ai-summary-head"><span className="ai-summary-icon"><ClipboardList size={23}/></span><div><p className="eyebrow">YOUR READING PROFILE</p><h3>나의 추천 프로필</h3></div></div><div className="ai-summary-story"><strong>감정보다 중요한 건 읽고 싶은 이야기</strong><p>같은 ‘우울함’이라도 누군가는 공감을 원하고, 누군가는 완전히 다른 세계에 몰입하고 싶을 수 있어요.</p></div><p className="ai-summary-lead">선택한 답변을 누르면 해당 질문으로 바로 이동해 수정할 수 있어요.</p><div className="ai-summary-fields">{visibleSummaryFields.length?visibleSummaryFields.map(item=><button type="button" className={'ai-summary-field ai-summary-jump'+(step===item.idx?' is-current':'')} key={item.idx} onClick={()=>goToQuestion(item.idx)} title={`${item.idx+1}번 문항 수정`}><span>{String(item.idx+1).padStart(2,'0')} · {item.label} <Pencil size={12}/></span><strong>{answers[item.idx].join(' · ')}</strong></button>):<div className="ai-summary-empty">첫 답변을 선택하면 독서 취향이 여기에 표시돼요.</div>}{message.trim()&&<button type="button" className="ai-summary-field ai-summary-jump" onClick={()=>goToQuestion(10)}><span>나의 이야기 <Pencil size={12}/></span><strong>{message.slice(0,110)}{message.length>110?'…':''}</strong></button>}</div>{completedFields.length>5&&<button type="button" className="ai-summary-expand" onClick={()=>setShowAllSummary(v=>!v)}>{showAllSummary?'간단히 보기':`나머지 ${completedFields.length-5}개 답변 보기`}</button>}<p className="ai-summary-footnote">Bookly AI는 설문과 자유 입력, 실제 도서 검색 결과를 함께 검토해 추천해요.</p>{step===10&&<p className="ai-summary-caution">AI 추천은 도서 소개를 근거로 하므로 실제 내용과 다를 수 있어요.</p>}</aside></div>:<><div className="ai-result-toolbar"><div className="ai-results-actions"><button className="btn-secondary" type="button" disabled={loading} onClick={editAnswers}><Pencil size={15}/> 문항 수정</button><button className="btn-secondary" type="button" disabled={loading} onClick={startFresh}>초기 화면</button></div></div><section className="ai-result-intro"><span className="ai-result-icon"><Sparkles size={24}/></span><div className="ai-result-intro-copy"><p className="eyebrow">YOUR PERSONALIZED PICKS</p><h2>당신을 위한 도서 추천</h2><p>{result.summary||'응답을 바탕으로 어울리는 도서를 골랐어요.'}</p></div></section><div className="ai-round-header"><strong>{batchIndex+1}차 추천 · {result.recommendations.length}권</strong></div><div className="ai-result-grid">{bookCards(result.recommendations,`current-${currentId}-${batchIndex}`)}</div><div className="ai-more-row"><button type="button" className="btn-primary" disabled={loading} onClick={()=>void submit()}>{loading?<><LoaderCircle className="spin" size={16}/> 새로운 책을 찾는 중...</>:<><RefreshCw size={16}/> 다른 책 3권 더 추천받기</>}</button><button type="button" className="btn-secondary" onClick={()=>setShowHistory(v=>!v)}><History size={16}/> 전체 추천 도서 보기 ({allStoredCount}권) {showHistory?<ChevronUp size={15}/>:<ChevronDown size={15}/>}</button></div>{loading&&<RecommendationLoading more/>}{error&&<p role="alert" className="error">{error}</p>}{result.recommendations.length<3&&<p className="ai-helper">조건에 맞는 새 도서를 찾은 만큼만 표시했어요.</p>}</>}
 {showHistory&&<section className="ai-history"><div className="ai-history-head"><div><p className="eyebrow">YOUR RECOMMENDATION HISTORY</p><h2>지금까지 추천받은 책</h2><p>브라우저에 저장된 추천 내역 · 설문 조건별로 구분돼요.</p></div></div>{sessions.map((s,i)=><div className="ai-history-session" key={s.id}><div className="ai-history-session-head"><strong>추천 세션 {sessions.length-i} · {s.batches.reduce((n,b)=>n+b.recommendations.length,0)}권</strong><div className="ai-history-session-controls"><span>{new Date(s.createdAt).toLocaleDateString('ko-KR')} · {s.batches.length}차 추천</span><button className="ai-history-session-delete" type="button" disabled={loading} onClick={()=>deleteSession(s)} aria-label={`추천 세션 ${sessions.length-i} 삭제`}><Trash2 size={14}/> 세션 삭제</button></div></div><div className="ai-history-books">{s.batches.flatMap((b,bIdx)=>b.recommendations.map(({book,reason},rIdx)=><button className="ai-history-book" type="button" key={`${s.id}-${bIdx}-${bookKey(book)}-${rIdx}`} onClick={()=>{selectSession(s,bIdx);setSelected(book)}}><BookCover src={book.thumbnail} title={book.title}/><span><small>{bIdx+1}차 추천</small><strong>{cleanBookText(book.title)}</strong><small>{book.authors.join(', ')}</small><em>{reason}</em></span><ArrowRight size={16}/></button>))}</div>{s.id!==currentId&&<button className="ai-history-return" onClick={()=>selectSession(s)} type="button">이 추천 세션 열기 <ArrowRight size={15}/></button>}</div>)}</section>}
 {selected&&<BookDetailModal book={selected} books={books} onClose={()=>setSelected(null)} onSaved={onSaved}/>}</>;
}
