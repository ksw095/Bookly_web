import test from 'node:test';
import assert from 'node:assert/strict';
import {structuredProfile,QUESTION_LABELS,INTENT_PROMPT,RANKING_PROMPT,filterEvaluatedRecommendations,recommendationWeights} from './ai-personalization.mjs';
import {discoverAiCandidates} from './ai-book-discovery.mjs';
const answers=Array.from({length:10},(_,i)=>[`answer-${i}`]);
test('each user answer keeps its question, priority and avoidance meaning',()=>{
 const result=structuredProfile({answers,message:'독서 목적이 중요해요'});
 assert.equal(result.questionnaire.length,10);
 assert.equal(result.questionnaire[8].question,'피하고 싶은 요소');
 assert.deepEqual(result.priorities.avoid,['answer-8']);
 assert.deepEqual(result.priorities.mustPrioritize,['answer-9']);
 assert.match(INTENT_PROMPT,/4~5개/);
 assert.match(RANKING_PROMPT,/35%/);
});
test('ranker must reject confirmed avoid violations and forged ids',()=>{
 const candidates=[{candidateId:'candidate-1'},{candidateId:'candidate-2'},{candidateId:'candidate-3'}];
 const output={assessments:[{candidateId:'candidate-1',avoidStatus:'violated'},{candidateId:'candidate-2',avoidStatus:'unknown'}],recommendations:[{candidateId:'candidate-1',reason:'나쁜 조건'},{candidateId:'candidate-2',reason:'확실한 근거'},{candidateId:'fake',reason:'허구'}]};
 assert.deepEqual(filterEvaluatedRecommendations(candidates,output).map(x=>x.candidateId),['candidate-2']);
});
test('candidate shortlist includes several distinct search themes',async()=>{
 const call=[];
 const search=async (q,{sort})=>{call.push([q,sort]);return {documents:Array.from({length:15},(_,i)=>({title:`${q} ${sort} 도서 ${i}`,isbn:`${q}-${sort}-${i}`,authors:['저자'],thumbnail:'https://example.com/c.jpg',contents:'이 도서는 이야기와 인물 및 현실의 갈등 등을 설명하는 간략한 소개입니다.'}))}};
 const results=await discoverAiCandidates(search,['추리 소설','인물 성장','가벼운 모험'],{limit:12});
 assert.equal(results.length,12);
 assert.equal(call.length,6);
 for(const q of ['추리 소설','인물 성장','가벼운 모험'])assert.ok(results.some(b=>b.title.startsWith(q)),q);
});
test('weighted evidence evaluation orders chosen candidates and removes obvious poor-fit picks',()=>{
 const candidates=[{candidateId:'candidate-1'},{candidateId:'candidate-2'},{candidateId:'candidate-3'}];
 const output={assessments:[
  {candidateId:'candidate-1',goal:3,priority:3,taste:3,evidence:3,avoidStatus:'clear'},
  {candidateId:'candidate-2',goal:5,priority:5,taste:5,evidence:5,avoidStatus:'clear'},
  {candidateId:'candidate-3',goal:1,priority:1,taste:5,evidence:5,avoidStatus:'clear'}],
 recommendations:candidates.map(x=>({candidateId:x.candidateId,reason:'근거'}))};
 assert.deepEqual(filterEvaluatedRecommendations(candidates,output).map(x=>x.candidateId),['candidate-2','candidate-1']);
});

test('no-preference genre is neutral and primary priority shifts weighting',()=>{
 const data=Array.from({length:10},()=>[]);
 data[0]=['지침'];data[3]=['현실을 잊게 하는 몰입'];data[4]=['상관없음'];data[5]=['상관없음'];data[8]=['폭력적 묘사'];data[9]=['현재 기분과의 적합성'];
 const profile={answers:data,message:''};
 const s=structuredProfile(profile);
 assert.equal(s.questionnaire[4].noPreference,true);
 assert.deepEqual(s.questionnaire[4].answers,[]);
 assert.deepEqual(s.priorities.avoid,['폭력적 묘사']);
 const weights=recommendationWeights(profile);
 assert.equal(weights.goal,0.45);
 assert.equal(weights.priority,0.40);
 assert.equal(weights.taste,0.05);
 assert.ok(Math.abs(Object.values(weights).reduce((a,b)=>a+b,0)-1)<1e-9);
 assert.match(RANKING_PROMPT,/SF.*가산점/);
});
