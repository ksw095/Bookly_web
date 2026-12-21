import {useMemo,useState} from 'react';
import {BarChart3,BookCheck,Star,Clock3,BookOpen,NotebookPen,CalendarDays} from 'lucide-react';
import type {Book} from '../model';
import BookCover from '../components/BookCover';

function dateOnly(s:string|null){return s?s.slice(0,10):''}
function duration(book:Book){const a=dateOnly(book.readingStartedAt),b=dateOnly(book.readingFinishedAt);if(!a||!b)return null;const span=Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000)+1;return span>0&&span<3660?span:null}
function bookRating(book:Book){const n=Number(book.ratingValue??book.rating);return Number.isFinite(n)&&n>0?Math.min(5,Math.max(1,n)):0}
const currentYear=new Date().getFullYear();
export default function InsightsPage({books,mode='full'}:{books:Book[];mode?:'full'|'summary'}){
 const [year,setYear]=useState(currentYear);
 const [period,setPeriod]=useState<'six'|'all'>('six');
 const [selectedRating,setSelectedRating]=useState(5);
 const [showAllRatings,setShowAllRatings]=useState(false);
 const stats=useMemo(()=>{
  const done=books.filter(b=>b.status==='DONE');
  const rated=done.map(bookRating).filter(n=>n>0);
  const durations=done.map(duration).filter((n):n is number=>n!==null);
  const yearly=done.filter(b=>dateOnly(b.readingFinishedAt).startsWith(String(year)));
  const months=Array.from({length:12},(_,i)=>({month:i+1,count:yearly.filter(b=>Number(dateOnly(b.readingFinishedAt).slice(5,7))===i+1).length}));
  const ratedBooks=done.filter(b=>bookRating(b)>0).sort((a,b)=>bookRating(b)-bookRating(a));
  const authors=new Map<string,number>();for(const b of done)for(const a of b.authors||[])authors.set(a,(authors.get(a)||0)+1);
  const favorite=[...authors.entries()].sort((a,b)=>b[1]-a[1])[0];
  const topMonth=[...months].sort((a,b)=>b.count-a.count)[0];
  const reviewed=done.filter(b=>Boolean(b.shortReview?.trim())).length;
  const highRated=rated.filter(r=>r>=4).length;
  return {done,yearly,months,ratedBooks,favorite,topMonth,reviewed,highRated,ratedCount:rated.length,averageRating:rated.length?(rated.reduce((a,b)=>a+b,0)/rated.length).toFixed(1):'—',averageDays:durations.length?Math.round(durations.reduce((a,b)=>a+b,0)/durations.length)+'일':'—'};
 },[books,year]);
 const availableYears=useMemo(()=>[...new Set([currentYear,...books.filter(b=>b.status==='DONE'&&b.readingFinishedAt).map(b=>Number(b.readingFinishedAt!.slice(0,4))).filter(y=>Number.isFinite(y)&&y>1900&&y<=currentYear+1)])].sort((a,b)=>b-a),[books]);
 const chartMonths=period==='all'?stats.months:(()=>{const latest=year===currentYear?new Date().getMonth()+1:Math.max(1,...stats.months.filter(m=>m.count>0).map(m=>m.month));const start=Math.max(1,latest-5);return stats.months.slice(start-1,latest)})();
 const chartMax=Math.max(1,...chartMonths.map(x=>x.count));
 const ratingCounts=[5,4,3,2,1].map(r=>({value:r,count:stats.ratedBooks.filter(b=>Math.floor(bookRating(b))===r).length}));
 const ratingBooks=stats.ratedBooks.filter(b=>Math.floor(bookRating(b))===selectedRating);
 return <div className="embedded-insights">
  <div className="insight-stats">
   {[{icon:BookCheck,label:`${year}년 완독`,value:`${stats.yearly.length}권`},{icon:Star,label:'완독 도서 평균 별점',value:stats.averageRating},{icon:Clock3,label:'평균 독서 기간',value:stats.averageDays},{icon:BookOpen,label:'전체 완독',value:`${stats.done.length}권`}].map(x=>{const Icon=x.icon;return <div className="insight-stat" key={x.label}><span className="insight-stat-icon"><Icon size={20}/></span><div className="insight-stat-copy"><p>{x.label}</p><strong>{x.value}</strong></div></div>})}
  </div>
  <section className="insight-panel"><div className="insight-panel-head"><div><p className="eyebrow">READING ACTIVITY</p><h2><BarChart3 size={21}/> 월별 완독 기록</h2></div><div className="insight-chart-controls"><label className="sr-only" htmlFor={`insight-year-${mode}`}>통계 연도</label><select id={`insight-year-${mode}`} aria-label="통계 연도" value={year} onChange={e=>setYear(Number(e.target.value))}>{availableYears.map(y=><option key={y} value={y}>{y}년</option>)}</select><div className="insight-period-switch" aria-label="표시 기간"><button type="button" className={period==='six'?'active':''} onClick={()=>setPeriod('six')}>6개월</button><button type="button" className={period==='all'?'active':''} onClick={()=>setPeriod('all')}>연간</button></div></div></div>
   {stats.yearly.length?<div className="insight-chart insight-chart-flex" role="img" aria-label={chartMonths.map(x=>`${x.month}월 ${x.count}권`).join(', ')}>{chartMonths.map(x=><div className="insight-bar-col" key={x.month}><span className="insight-bar-value">{x.count||''}</span><div className="insight-bar-track"><div className="insight-bar" style={{height:`${x.count?Math.max(8,x.count/chartMax*100):0}%`}}/></div><span className="insight-bar-month">{x.month}월</span></div>)}</div>:<div className="insight-no-data"><CalendarDays size={22}/><p>{year}년에는 완독일이 기록된 책이 없어요.</p><span>서재에서 완독일을 입력하면 월별 기록이 표시돼요.</span></div>}
  </section>
  {mode==='full'&&<div className="insight-columns"><section className="insight-panel"><div className="insight-panel-head"><div><p className="eyebrow">RATING DISTRIBUTION</p><h2><Star size={20}/> 나의 별점 분석</h2></div><span>{stats.ratedCount}권 평가</span></div>
   {stats.ratedBooks.length?<><div className="rating-distribution">{ratingCounts.map(r=><button type="button" key={r.value} className={'rating-distribution-row'+(selectedRating===r.value?' selected':'')} onClick={()=>{setSelectedRating(r.value);setShowAllRatings(false)}} aria-pressed={selectedRating===r.value}><span>{r.value===5?'5점':`${r.value}점대`}</span><span className="rating-distribution-track"><i style={{width:`${r.count/Math.max(1,stats.ratedCount)*100}%`}}/></span><strong>{r.count}권</strong></button>)}</div><div className="rating-books-heading"><strong>{selectedRating===5?'5점을 준 책':`${selectedRating}점대의 책`}</strong><span>{ratingBooks.length}권</span></div>{ratingBooks.length?<><div className="rating-books-list">{ratingBooks.slice(0,showAllRatings?undefined:5).map(b=><div className="rating-book-item" key={b.id}><BookCover src={b.thumbnail} title={b.title}/><div><strong>{b.title}</strong><p>{b.authors.join(', ')||'저자 미상'}</p><span>★ {bookRating(b).toFixed(1)} / 5</span></div></div>)}</div>{ratingBooks.length>5&&<button type="button" className="rating-show-more" onClick={()=>setShowAllRatings(v=>!v)}>{showAllRatings?'접기':`전체 ${ratingBooks.length}권 보기`}</button>}</>:<p className="insight-empty">아직 {selectedRating===5?'5점을 준 책':`${selectedRating}점대의 책`}이 없어요. 다른 별점을 선택해 보세요.</p>}</>:<p className="insight-empty">완독한 책에 별점을 남기면 분포와 도서 목록이 표시돼요.</p>}
  </section><section className="insight-panel"><div className="insight-panel-head"><div><p className="eyebrow">MY READING PROFILE</p><h2><BookOpen size={20}/> 나의 독서 프로필</h2></div></div><div className="reading-profile-summary"><NotebookPen size={19}/><div><small>나의 독서 키워드</small><strong>{stats.done.length===0?'첫 독서 기록을 기다리고 있어요':stats.reviewed>=Math.max(1,Math.ceil(stats.done.length/2))?'감상을 남기는 기록형 독서가':stats.ratedCount>=Math.max(1,Math.ceil(stats.done.length/2))?'별점으로 돌아보는 독서가':'나만의 서재를 채워가는 독서가'}</strong></div></div><div className="insight-profile-row"><span>가장 자주 읽은 작가</span><strong>{stats.favorite?`${stats.favorite[0]} · ${stats.favorite[1]}권`:'아직 기록 없음'}</strong></div><div className="insight-profile-row"><span>{year}년 가장 많이 완독한 달</span><strong>{stats.topMonth&&stats.topMonth.count>0?`${stats.topMonth.month}월 · ${stats.topMonth.count}권`:'기록 없음'}</strong></div><div className="insight-profile-row"><span>4점 이상 도서 비율</span><strong>{stats.ratedCount?`${Math.round(stats.highRated/stats.ratedCount*100)}%`:'기록 없음'}</strong></div><div className="insight-profile-row"><span>한줄평을 남긴 완독 도서</span><strong>{stats.reviewed} / {stats.done.length}권</strong></div><div className="insight-profile-row"><span>평균 완독 기간</span><strong>{stats.averageDays}</strong></div></section></div>}
 </div>;
}
