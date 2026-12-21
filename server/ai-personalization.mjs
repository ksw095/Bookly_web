/** Structured intent and evidence-aware recommendation helpers. No third-party data feeds. */
export const QUESTION_LABELS=[
 '현재 기분','기분에 영향을 준 상황','읽은 뒤 느끼고 싶은 감정','원하는 독서 경험',
 '선호 도서 종류','원하는 책의 분위기','읽기 난이도','선호 분량','피하고 싶은 요소','가장 중요한 추천 기준'
];
export function isNoPreference(value){return /^(상관\s*없음|없음|특별한\s*선호\s*없음|무관|아무거나)$/.test(String(value||'').trim())}
export function meaningfulAnswers(answers){return (answers||[]).filter(answer=>!isNoPreference(answer))}
export function structuredProfile(profile){
 return {
  questionnaire:QUESTION_LABELS.map((question,i)=>({number:i+1,question,answers:meaningfulAnswers(profile.answers[i]),noPreference:(profile.answers[i]||[]).some(isNoPreference)})),
  freeText:profile.message||'',
  priorities:{primaryGoal:meaningfulAnswers(profile.answers[3]),mustPrioritize:meaningfulAnswers(profile.answers[9]),avoid:meaningfulAnswers(profile.answers[8]),genre:meaningfulAnswers(profile.answers[4]),mood:meaningfulAnswers(profile.answers[5]),readingLevel:meaningfulAnswers(profile.answers[6])},
  interpretationRules:['현재 기분은 선호 장르가 아니다.','원하는 독서 경험과 가장 중요한 추천 기준을 우선한다.','피하고 싶은 요소는 부정 조건이다.','없음·상관없음은 중립 응답이며 그 항목에서 장르나 분위기를 추론하거나 임의의 가중치를 주지 않는다.','직접 입력 응답을 정해진 보기보다 덜 중요하게 취급하지 않는다.']
 };
}
export const INTENT_PROMPT=`사용자가 답한 각 질문과 답변의 의미를 구분해 한국어 도서 검색을 설계하세요.
- 원하는 독서 경험, 가장 중요한 추천 기준, 자유 서술은 최우선으로 해석하세요. 현재 기분만으로 특정 장르를 단정하지 마세요.
- 피하고 싶은 요소는 반드시 negativeConstraints에 기록하고 검색 방향에서도 피하세요. 사용자가 '없음'이라고 한 경우 회피 조건이 아닙니다.
- 책의 제목을 만들어내거나 실제 책을 읽어 보았다고 주장하지 마세요.
- 카카오 도서검색은 도서명·책 소개 등에 기반한 키워드 검색입니다. '위로받고 싶다' 같은 감정 단어만 반복하지 말고 실제 작품의 주제·소재·장르·서사 특성을 표현하세요.
- 4~5개의 서로 겹치지 않는 짧은 한국어 검색어를 생성하세요. 카카오 도서검색은 긴 문장형 표현으로 검색 시 0건이 나올 수 있습니다. 각 검색어는 가급적 1~2개 핵심 단어(예: 미스터리, 성장 소설, 역사 소설)로 제한하세요. 감정이나 독서 경험은 검색어에 그대로 길게 쓰지 말고 소재·장르·주제의 대표 명사로 치환하세요. 장르, 소재, 분위기 등 서로 다른 탐색 방향을 사용하세요.
- 장르·분위기에 '상관없음'이라고 답했다면 장르를 임의로 특정하지 마세요. SF·판타지·추리 등 특정 장르 검색어만 여러 개 만들지 말고, 내용과 목적이 다른 소재를 다양하게 탐색하세요.
- '현실을 잊게 하는 몰입'은 'SF/판타지' 선호를 뜻하지 않습니다. 특정 장르를 추측하는 대신 사건·인물·갈등 등 읽는 경험을 고려하세요.
- '상관없음'을 새로운 선호 장르로 해석하거나 임의의 제약 조건으로 만들지 마세요.
- 장르를 임의로 강요하지 않고 너무 범용적인 '좋은 책', '힐링 책', '베스트셀러' 검색어는 피하세요.
반드시 다음 JSON만 출력하세요:
{"summary":"사용자가 원하는 독서 경험을 명료하게 요약","positiveConstraints":["..."],"negativeConstraints":["..."],"primaryPriority":"...","searchQueries":["장르","장르 소재","서사 주제","분위기 소재"]}`;
export const RANKING_PROMPT=`제공된 카카오 도서검색 실제 후보만 평가하고 추천하세요.
- 각 후보의 도서 소개(contents), 제목, 저자 등의 실제 근거로만 판단하세요. 소개에 없는 결말/폭력/분량/서사 설정은 추측하지 마세요.
- 사용자의 4번 독서 경험과 10번 최우선 조건을 가장 중요하게 평가하세요. 현재 기분에서 장르를 추론하지 마세요.
- 9번 '피하고 싶은 요소'가 책 소개에 명백히 존재하면 추천하지 마세요. 정보가 없어 확인이 불가하면 unknown으로 적고 '회피 조건 충족'이라 주장하지 마세요.
- 평가 가중 기준: 독서 경험 35%, 최우선 추천 기준 30%, 장르·분위기·난이도 25%, 도서 정보 충실도 10%. 모든 점수는 0~5이며 문구에 근거가 없으면 추정하지 않고 0~2점으로 보수적으로 평가하세요.
- 출간 연도는 단독 추천 이유가 아니며 출간 연도·최근 5년·인기도·베스트셀러 순위·판매 상태를 추천 설명에 포함하지 마세요.
- 5번·6번 등 '상관없음'인 항목은 중립으로 처리하고 특정 장르를 선호한다고 가정하지 마세요. 10번 최우선 기준이 '현재 기분과의 적합성'이면 사용자의 현재 상황과 3번·4번 원하는 경험을 중심으로 판단하세요.
- '몰입'은 SF·판타지 선택이 아니므로 이를 이유로 SF에 가산점을 주지 마세요. 도서 자체가 독립적인 서사 작품인지 검토하고, 입문서·독서 가이드·문학 해설서·모음집 세트를 실제 작품인 것처럼 추천하지 마세요.
- 특정 장르를 명시적으로 요구하지 않았다면 최종 3권이 우연히 같은 좁은 장르로만 쏠리지 않도록 비교하세요. 단 장르 다양성 자체보다 사용자의 독서 목적 적합성을 우선하세요.
- 후보에 없는 도서나 인기/평점/책의 결말을 만들어내지 마세요. 책 소개가 미흡하면 무리하게 완벽한 책이라고 주장하지 마세요.
- 적합한 후보 3권을 고르되 가능한 한 소재가 다른 책으로 구성하세요. 추천 사유 1~2문장은 사용자 응답 중 그 책과 직접 관련된 구체적인 조건을 하나 이상 인용·참조하고, 실제 책 소개의 고유한 소재·인물·서사 특성과 연결하세요. 세 권 모두 같은 서두나 추상적인 문구를 반복하지 마세요. 설명에 '완벽히 맞다', '반드시' 같은 단정은 피하세요.
- 먼저 최대 6개의 유력 후보에 대해 짧은 조건 평가를 하고 그중 최종 3권을 선정합니다. 추천에 쓸 수 있는 근거가 부족한 경우 억지로 3권을 만들지 마세요.
반드시 다음 JSON만 출력하세요:
{"assessments":[{"candidateId":"candidate-1","goal":4,"priority":5,"taste":4,"evidence":4,"avoidStatus":"clear|unknown|violated","evidenceNote":"책 소개에 나타난 구체적인 근거"}],"recommendations":[{"candidateId":"candidate-1","reason":"사용자 질문별 응답과 이 책의 실제 소개를 잇는 짧은 설명"}]}`;
export function recommendationWeights(profile){
 const answers=profile?.answers||[];
 const primary=meaningfulAnswers(answers[9]).join(' ');
 const neutralGenre=meaningfulAnswers(answers[4]).length===0;
 // The user's explicit priority changes scoring. Do not allocate style/genre
 // weight to an unspecified genre preference.
 if(/현재 기분|기분.*적합/.test(primary))return {goal:0.45,priority:0.40,taste:neutralGenre?0.05:0.10,evidence:neutralGenre?0.10:0.05};
 if(/재미|몰입/.test(primary))return {goal:0.40,priority:0.40,taste:0.15,evidence:0.05};
 if(/읽기 쉬운/.test(primary))return {goal:0.30,priority:0.35,taste:0.30,evidence:0.05};
 if(neutralGenre)return {goal:0.40,priority:0.35,taste:0.15,evidence:0.10};
 return {goal:0.35,priority:0.30,taste:0.25,evidence:0.10};
}
export function filterEvaluatedRecommendations(candidates,ranked,profile){
 const validIds=new Set(candidates.map(c=>c.candidateId));
 const assessments=new Map((Array.isArray(ranked?.assessments)?ranked.assessments:[]).filter(a=>validIds.has(a?.candidateId)).map(a=>[a.candidateId,a]));
 const chosen=Array.isArray(ranked?.recommendations)?ranked.recommendations:[];
 const weights=recommendationWeights(profile);
 const score=rating=>rating?(Object.entries(weights).reduce((total,[key,weight])=>total+Math.max(0,Math.min(5,Number(rating[key])||0))*weight,0)):-1;
 return chosen.filter(entry=>{
  if(!validIds.has(entry?.candidateId))return false;
  const rating=assessments.get(entry.candidateId);
  if(rating?.avoidStatus==='violated')return false;
  // Explicitly poor fit to both major goals should never survive ranking.
  if(rating&&Number(rating.goal)<=1&&Number(rating.priority)<=1)return false;
  return true;
 }).sort((a,b)=>score(assessments.get(b.candidateId))-score(assessments.get(a.candidateId))).slice(0,3);
}
