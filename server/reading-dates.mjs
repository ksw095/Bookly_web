/** Validate an explicitly entered calendar date, or accept existing ISO timestamps. */
export function normalizeReadingDate(value, label='독서 날짜') {
 if(value===null||value===undefined||value==='')return null;
 if(typeof value!=='string')throw Error(`${label} 형식을 확인하세요.`);
 const day=/^\d{4}-\d{2}-\d{2}$/.test(value)?value:(/^\d{4}-\d{2}-\d{2}T/.test(value)?value.slice(0,10):null);
 if(!day)throw Error(`${label}는 YYYY-MM-DD 형식이어야 합니다.`);
 const parsed=new Date(`${day}T12:00:00.000Z`);
 if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==day)throw Error(`${label}가 올바른 날짜가 아닙니다.`);
 return `${day}T12:00:00.000Z`;
}
export function validateReadingPeriod(start,end){
 const startDay=start?.slice(0,10),endDay=end?.slice(0,10);
 if(startDay&&endDay&&startDay>endDay)throw Error('독서 시작일은 종료일보다 늦을 수 없습니다.');
}
