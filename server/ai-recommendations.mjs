/** AI recommendation helpers: no book is ever invented by the LLM. */
export const QUESTION_COUNT=10;
export function validateProfile(body){
 if(!body||!Array.isArray(body.answers)||body.answers.length!==QUESTION_COUNT)throw Error('10개 문항의 답변을 확인해 주세요.');
 const answers=body.answers.map(a=>{if(!Array.isArray(a)||a.length>5||a.some(v=>typeof v!=='string'||v.length>80))throw Error('설문 응답 형식이 올바르지 않습니다.');return a.map(v=>v.trim()).filter(Boolean)});
 if([0,2,3,9].some(i=>!answers[i].length))throw Error('핵심 문항(1, 3, 4, 10번)에 응답해 주세요.');
 const message=typeof body.message==='string'?body.message.trim():'';
 if(message.length>1000)throw Error('상황 설명은 1,000자 이하로 작성해 주세요.');
 const excluded=normalizeExcludedBooks(body.excludeBooks);
 return {answers,message,excluded};
}
export function normalizeExcludedBooks(values){
 if(values===undefined)return [];
 if(!Array.isArray(values)||values.length>300||values.some(v=>typeof v!=='string'||v.length>300))throw Error('추천 제외 목록이 올바르지 않습니다.');
 return [...new Set(values.filter(v=>v.startsWith('isbn:')||v.startsWith('title:')))];
}
export function uniqueCandidates(groups,limit=30){
 const found=new Set();const items=[];
 for(const group of groups){for(const b of group||[]){if(!b||!b.title||!b.thumbnail)continue;
  const id=String(b.isbn||`${b.title}:${(b.authors||[]).join(',')}`).trim();if(found.has(id))continue;found.add(id);
  items.push({...b,candidateId:`candidate-${items.length+1}`});if(items.length>=limit)return items;
 }}return items;
}
export function normalizeQueries(queries){
 if(!Array.isArray(queries))return [];
 return [...new Set(queries.filter(x=>typeof x==='string').map(x=>x.trim().slice(0,65)).filter(x=>x.length>=2))].slice(0,5);
}
export function selectRealBooks(candidates,selections){
 const mapped=new Map(candidates.map(b=>[b.candidateId,b]));const seen=new Set();const result=[];
 for(const entry of Array.isArray(selections)?selections:[]){if(typeof entry?.candidateId!=='string'||seen.has(entry.candidateId)||!mapped.has(entry.candidateId))continue;
  seen.add(entry.candidateId);const book=mapped.get(entry.candidateId);result.push({book,reason:String(entry.reason||'제시된 독서 취향과 관련 있는 도서입니다.').slice(0,330)});if(result.length===3)break;
 }return result;
}
/** Gemini generateContent adapter. Keep the two-stage Bookly recommendation prompts unchanged. */
export async function askLLM(messages,{apiKey=process.env.GEMINI_API_KEY,model=process.env.GEMINI_MODEL||'gemini-3.5-flash-lite',fetchImpl=fetch,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 if(!apiKey)throw Error('GEMINI_API_KEY가 설정되지 않았습니다.');
 if(!/^[a-zA-Z0-9._-]+$/.test(model))throw Error('Gemini 모델 이름이 올바르지 않습니다.');
 const system=messages.filter(m=>m.role==='system').map(m=>m.content).join('\n\n');
 const user=messages.filter(m=>m.role!=='system').map(m=>m.content).join('\n\n');
 // 429 and temporary 5xx failures are retried with bounded exponential backoff.
 // Retry only transient provider failures; never retry invalid keys/models (4xx).
 let response;
 for(let attempt=0;attempt<3;attempt++){
  response=await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
   method:'POST',
   headers:{'Content-Type':'application/json','x-goog-api-key':apiKey},
   body:JSON.stringify({
    systemInstruction:{parts:[{text:system}]},
    contents:[{role:'user',parts:[{text:user}]}],
    generationConfig:{responseMimeType:'application/json',temperature:0.3}
   }),
   signal:AbortSignal.timeout(45000)
  });
  if(response.ok)break;
  const transient=response.status===429||[500,502,503,504].includes(response.status);
  if(transient&&attempt<2){
   const raw=Number(response.headers?.get?.('retry-after'));
   const wait=Number.isFinite(raw)&&raw>0?Math.min(raw*1000,12000):1200*2**attempt;
   await sleep(wait);
   continue;
  }
  let description='';
  try{const body=await response.json();description=String(body?.error?.message||'').slice(0,230)}catch{}
  // Do not log request headers, API keys, or full provider payloads.
  throw Error(`Gemini API status ${response.status}${description?`: ${description}`:''}`);
 }
 const data=await response.json();
 const content=data?.candidates?.[0]?.content?.parts?.filter(part=>typeof part.text==='string').map(part=>part.text).join('');
 if(!content)throw Error('Gemini 응답이 비어 있거나 생성되지 않았습니다.');
 try{return JSON.parse(content)}catch{throw Error('Gemini가 올바른 JSON을 반환하지 않았습니다. 다시 시도해 주세요.')}
}
