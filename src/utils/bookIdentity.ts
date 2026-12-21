import type {KakaoBook} from '../model';

const normalize=(value:string)=>value.replace(/<[^>]*>/g,'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');

/** Compare ISBN and title/first-author separately so different editions cannot repeat. */
export function bookIdentityKeys(book:KakaoBook):string[]{
 const isbn=String(book.isbn||'').trim().split(/\s+/).filter(Boolean).at(-1);
 const keys:string[]=[];
 if(isbn&&/^(?:[0-9Xx-]{10,20})$/.test(isbn))keys.push(`isbn:${isbn}`);
 const title=normalize(String(book.title||''));
 const author=normalize(String(book.authors?.[0]||''));
 if(title&&author)keys.push(`title:${title}:${author}`);
 return keys;
}
