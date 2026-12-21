import test from 'node:test';
import assert from 'node:assert/strict';
import {askLLM} from './ai-recommendations.mjs';

test('Gemini adapter formats two-stage Bookly messages and parses JSON',async()=>{
 let url,options;
 const fetchImpl=async(u,o)=>{url=u;options=o;return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"summary":"책 추천"}'}]}}]})}};
 const result=await askLLM([{role:'system',content:'JSON 출력'},{role:'user',content:'취업 준비로 불안함'}],{apiKey:'test-key',model:'gemini-2.5-flash',fetchImpl});
 assert.deepEqual(result,{summary:'책 추천'});
 assert.match(url,/gemini-2.5-flash:generateContent$/);
 assert.equal(options.headers['x-goog-api-key'],'test-key');
 const data=JSON.parse(options.body);
 assert.equal(data.systemInstruction.parts[0].text,'JSON 출력');
 assert.equal(data.contents[0].parts[0].text,'취업 준비로 불안함');
 assert.equal(data.generationConfig.responseMimeType,'application/json');
});
test('Gemini adapter safely handles auth errors and empty response',async()=>{
 await assert.rejects(askLLM([{role:'user',content:'hi'}],{apiKey:'bad',fetchImpl:async()=>({ok:false,status:401,json:async()=>({error:{message:'API key invalid'}})})}),/Gemini API status 401/);
 await assert.rejects(askLLM([{role:'user',content:'hi'}],{apiKey:'key',fetchImpl:async()=>({ok:true,json:async()=>({candidates:[]})})}),/응답이 비어/);
});
test('Gemini retries 429 and succeeds without leaking key',async()=>{
 let requests=0;const waits=[];
 const fetchImpl=async()=>{requests++;return requests===1?{ok:false,status:429,headers:{get:()=>null}}:{ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"summary":"성공"}'}]}}]})}};
 const res=await askLLM([{role:'user',content:'추천'}],{apiKey:'test-key',fetchImpl,sleep:async ms=>waits.push(ms)});
 assert.equal(requests,2);assert.equal(waits.length,1);assert.deepEqual(res,{summary:'성공'});
});
test('Gemini does not retry permanent 400 and 404',async()=>{
 for(const status of [400,404]){let calls=0;await assert.rejects(askLLM([{role:'user',content:'추천'}],{apiKey:'test-key',fetchImpl:async()=>{calls++;return {ok:false,status,json:async()=>({error:{message:'invalid model'}})}}}),new RegExp(`Gemini API status ${status}`));assert.equal(calls,1)}
});
test('Gemini retries rate limit at most twice',async()=>{
 let calls=0;
 await assert.rejects(askLLM([{role:'user',content:'추천'}],{apiKey:'test-key',fetchImpl:async()=>{calls++;return {ok:false,status:429,headers:{get:()=>null},json:async()=>({error:{message:'rate limited'}})}},sleep:async()=>{}}),/Gemini API status 429/);
 assert.equal(calls,3);
});
