import type {Book,KakaoBook,User} from './model';
import {isPreviewMode} from './preview/previewMode';
import {mockRequest} from './preview/mockData';
async function request<T>(path:string,options?:RequestInit):Promise<T>{if(isPreviewMode())return mockRequest<T>(path,options);const response=await fetch('/api'+path,{credentials:'same-origin',headers:{...(options?.body!=null?{'Content-Type':'application/json'}:{}),...options?.headers},...options});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||`요청 실패 (${response.status})`);return data as T}
export const api={
 me:()=>request<User>('/auth/me'),
 login:(email:string,password:string)=>request<User>('/auth/login',{method:'POST',body:JSON.stringify({email,password})}),
 register:(email:string,password:string)=>request<User>('/auth/register',{method:'POST',body:JSON.stringify({email,password})}),
 logout:()=>request('/auth/logout',{method:'POST'}),deleteAccount:()=>request('/auth/me',{method:'DELETE'}),
 changePassword:(currentPassword:string,newPassword:string)=>request<{ok:boolean}>('/auth/password',{method:'PUT',body:JSON.stringify({currentPassword,newPassword})}),
 books:()=>request<Book[]>('/my/books'),add:(book:Partial<Book>)=>request<Book>('/my/books',{method:'POST',body:JSON.stringify(book)}),update:(book:Book)=>request<Book>(`/my/books/${encodeURIComponent(book.id)}`,{method:'PUT',body:JSON.stringify(book)}),remove:(id:string)=>request(`/my/books/${encodeURIComponent(id)}`,{method:'DELETE'}),
 search:(query:string,target:string,sort:string,page=1)=>request<{documents:KakaoBook[];meta:{total_count:number;pageable_count?:number;is_end:boolean}}>(`/books?${new URLSearchParams({query,target,sort,page:String(page)})}`),
 aiRecommend:(payload:{answers:string[][];message:string;excludeBooks?:string[]})=>request<{summary:string;recommendations:{book:KakaoBook;reason:string}[]}>('/recommendations/ai',{method:'POST',body:JSON.stringify(payload)}),
 recommendations:(exclude:string[]=[])=>request<{documents:KakaoBook[];category:string;partial?:boolean}>(`/recommendations/today?${new URLSearchParams({exclude:exclude.join(',')})}`)
};
