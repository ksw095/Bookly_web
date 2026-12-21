import {useCallback,useEffect,useRef,useState} from 'react';
import {Search,LoaderCircle,ArrowUpDown,ChevronLeft,ChevronRight} from 'lucide-react';
import {api} from '../api';
import type {KakaoBook,Book} from '../model';
import BookCover from '../components/BookCover';
import BookDetailModal from '../components/BookDetailModal';
import {cleanBookText} from '../utils/format';

const PAGE_SIZE=20;
const MAX_KAKAO_PAGES=50;
export default function SearchPage({books,onSaved,initialQuery='',initialTarget='title'}:{books:Book[];onSaved:()=>Promise<void>;initialQuery?:string;initialTarget?:string}){
 const [query,setQuery]=useState(initialQuery),[submitted,setSubmitted]=useState(initialQuery.trim()),[target,setTarget]=useState(initialTarget),[sort,setSort]=useState('accuracy');
 const [results,setResults]=useState<KakaoBook[]>([]),[total,setTotal]=useState(0),[page,setPage]=useState(1),[busy,setBusy]=useState(false),[error,setError]=useState(''),[detail,setDetail]=useState<KakaoBook|null>(null);
 const seq=useRef(0);
 const load=useCallback(async(term:string,field:string,order:string,next:number)=>{
  const id=++seq.current;setBusy(true);setError('');
  try{const r=await api.search(term,field,order,next);if(id!==seq.current)return;
   setResults(r.documents);setTotal(r.meta.total_count);setPage(next);
  }catch(e){if(id===seq.current){setResults([]);setError((e as Error).message)}}finally{if(id===seq.current)setBusy(false)}
 },[]);
 useEffect(()=>{if(!submitted)return;setResults([]);setPage(1);void load(submitted,target,sort,1)},[submitted,target,sort,load]);
 function submit(e:React.FormEvent){e.preventDefault();const next=query.trim();if(!next)return;if(next===submitted){void load(next,target,sort,1)}else setSubmitted(next)}
 const lastPage=Math.min(MAX_KAKAO_PAGES,Math.max(1,Math.ceil(total/PAGE_SIZE)));
 const first=Math.max(1,Math.min(page-2,lastPage-4));const visiblePages=Array.from({length:Math.min(5,lastPage-first+1)},(_,i)=>first+i);
 function changePage(n:number){if(n<1||n>lastPage||busy||n===page)return;void load(submitted,target,sort,n);window.scrollTo({top:0,behavior:'smooth'})}
 return <><div className="page-heading"><p className="eyebrow">DISCOVER</p><h1>도서 검색</h1><p>책을 발견하고 마음에 드는 도서를 서재에 담아보세요.</p></div>
 <form className="search-bar" onSubmit={submit}><Search size={21}/><input aria-label="도서 검색어" placeholder="책 제목, 저자, 출판사 검색" value={query} onChange={e=>setQuery(e.target.value)}/><button className="btn-primary search-icon-submit" type="submit" aria-label="도서 검색" title="도서 검색" disabled={busy||!query.trim()}><Search size={20} strokeWidth={2.2}/></button></form>
 <div className="filter-row"><label>검색 기준 <select value={target} onChange={e=>setTarget(e.target.value)}><option value="title">제목</option><option value="person">저자</option><option value="publisher">출판사</option></select></label><label><ArrowUpDown size={14}/> 정렬 <select value={sort} onChange={e=>setSort(e.target.value)}><option value="accuracy">정확도순</option><option value="latest">최신순</option></select></label></div>
 {error&&<p role="alert" className="error">{error}</p>}
 <div className="section-title"><h2>검색 결과</h2>{submitted&&<span className="muted small">{sort==='accuracy'?'정확도순':'최신순'} · {page} / {lastPage}페이지 · API 검색 후보 {total.toLocaleString()}건</span>}</div>
 {busy?<div className="empty"><LoaderCircle className="spin" size={26}/><h3>책을 찾는 중이에요</h3></div>:results.length?<div className="results-grid">{results.map((b,i)=><button type="button" className="result-tile result-clickable" key={`${b.isbn}-${i}`} onClick={()=>setDetail(b)}><BookCover src={b.thumbnail} title={cleanBookText(b.title)}/><div className="result-info"><h3>{cleanBookText(b.title)}</h3><p>{b.authors.join(', ')||'저자 미상'}</p><small>{b.publisher||'출판사 미상'}</small><small className="result-publication">{b.datetime?.slice(0,4)?`${b.datetime.slice(0,4)}년 출판`:'출판연도 정보 없음'}</small><span className="details-link">상세 보기 · 서재 담기 →</span></div></button>)}</div>:<div className="empty"><Search size={28}/><h3>{submitted?'이 페이지에 일치하는 책이 없어요':'어떤 책을 찾고 있나요?'}</h3><p>{submitted?'카카오에서 반환한 도서 중 검색 기준에 맞는 제목이 없습니다. 다른 페이지나 검색어를 선택해 주세요.':'검색 결과를 누르면 도서 상세 정보를 확인할 수 있어요.'}</p></div>}
 {submitted&&!busy&&lastPage>1&&<nav className="pagination" aria-label="도서 검색 페이지"><button type="button" disabled={page===1} aria-label="이전 페이지" onClick={()=>changePage(page-1)}><ChevronLeft size={17}/></button>{first>1&&<><button type="button" onClick={()=>changePage(1)}>1</button>{first>2&&<span>…</span>}</>}{visiblePages.map(n=><button type="button" key={n} className={page===n?'active':''} aria-current={page===n?'page':undefined} onClick={()=>changePage(n)}>{n}</button>)}{visiblePages[visiblePages.length-1]<lastPage&&<>{visiblePages[visiblePages.length-1]<lastPage-1&&<span>…</span>}<button type="button" onClick={()=>changePage(lastPage)}>{lastPage}</button></>}<button type="button" disabled={page===lastPage} aria-label="다음 페이지" onClick={()=>changePage(page+1)}><ChevronRight size={17}/></button></nav>}
 {submitted&&target==='title'&&<p className="search-disclaimer">검색 후보 건수는 카카오 API 기준이며, 각 페이지에서는 제목에 검색어가 포함된 도서만 표시합니다. 따라서 페이지별 표시 권수는 20권보다 적을 수 있습니다.</p>}
 {detail&&<BookDetailModal book={detail} books={books} onClose={()=>setDetail(null)} onSaved={onSaved}/>}</>
}
