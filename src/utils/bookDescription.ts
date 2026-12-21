/** Kakao book contents is a short excerpt, not necessarily a complete synopsis. */
export function completeDescription(raw:string):{text:string;truncated:boolean}{
 const source=raw.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
 if(!source)return {text:'',truncated:false};
 // Sentences can end in Korean/English full stops or question/exclamation marks.
 const ends=[...source.matchAll(/[.!?。！？](?=\s|$|[”"'’])/g)];
 if(!ends.length)return {text:source,truncated:false};
 const last=ends[ends.length-1];const end=(last.index||0)+last[0].length;
 const suffix=source.slice(end).trim();
 if(suffix.length<8)return {text:source,truncated:false};
 return {text:source.slice(0,end).trim(),truncated:true};
}
