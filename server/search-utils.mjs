/** Removes HTML tags and entities in a defensive, dependency-free way. */
export function plainText(value){return String(value||'').replace(/<[^>]*>/g,' ').replace(/&(?:amp|nbsp|quot|lt|gt|#39);/gi,' ').replace(/\s+/g,' ').trim();}
export function matchesBookField(book,query,target){
 const needle=plainText(query).normalize('NFKC').toLocaleLowerCase('ko-KR').replace(/\s+/g,'');
 if(!needle)return false;
 const value=target==='person'?(book.authors||[]).join(' '):target==='publisher'?book.publisher:book.title;
 return plainText(value).normalize('NFKC').toLocaleLowerCase('ko-KR').replace(/\s+/g,'').includes(needle);
}
export function filterSearchDocuments(documents,query,target){return (Array.isArray(documents)?documents:[]).filter(book=>matchesBookField(book,query,target));}
