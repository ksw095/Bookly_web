/** Book identity across Kakao editions: compare both ISBN and normalized title + author. */
export function normalizedTitle(title){
 return String(title||'').replace(/<[^>]*>/g,'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
}
export function normalizedAuthor(author){
 return String(author||'').replace(/<[^>]*>/g,'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
}
export function bookIdentityKeys(book){
 const isbn=String(book?.isbn||'').trim().split(/\s+/).filter(Boolean).at(-1);
 const keys=[];
 if(isbn&&/^(?:[0-9Xx-]{10,20})$/.test(isbn))keys.push(`isbn:${isbn}`);
 const title=normalizedTitle(book?.title);
 const author=normalizedAuthor((book?.authors||[])[0]);
 if(title&&author)keys.push(`title:${title}:${author}`);
 return keys;
}
export function excludedIdentitySet(excluded=[]){
 const set=new Set();
 for(const key of excluded){
  if(typeof key!=='string')continue;
  if(key.startsWith('isbn:'))set.add(key);
  if(key.startsWith('title:')){
   const [title, ...authorParts]=key.slice(6).split(':');
   const author=authorParts.join(':').split(',')[0];
   const t=normalizedTitle(title),a=normalizedAuthor(author);
   if(t&&a)set.add(`title:${t}:${a}`);
  }
 }
 return set;
}
export function hasMatchingIdentity(book,keys){return bookIdentityKeys(book).some(key=>keys.has(key))}
export function addBookIdentity(book,keys){for(const key of bookIdentityKeys(book))keys.add(key)}
