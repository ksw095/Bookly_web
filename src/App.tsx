import {useState} from 'react';
import {BookOpen,House,Search,LibraryBig,BookMarked,UserRound,Menu,X,PanelLeftClose,PanelLeftOpen,Sparkles} from 'lucide-react';
import type {Book} from './model';
import {useSession} from './hooks/useSession';
import {useBooks} from './hooks/useBooks';
import {isPreviewMode} from './preview/previewMode';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import LibraryPage from './pages/LibraryPage';
import RecordsPage from './pages/RecordsPage';
import AccountPage from './pages/AccountPage';
import AuthPage from './pages/AuthPage';
import AiRecommendPage from './pages/AiRecommendPage';
import BookEditor from './components/BookEditor';
const navigation=[{id:'home',name:'홈',icon:House},{id:'search',name:'도서 검색',icon:Search},{id:'library',name:'나의 서재',icon:LibraryBig},{id:'records',name:'독서 아카이브',icon:BookMarked},{id:'ai',name:'AI 도서 추천',icon:Sparkles}] as const;
type Page=typeof navigation[number]['id']|'account';
type NavigateContext={query?:string;searchTarget?:string;aiIntent?:string};
export default function App(){
 const previewMode=isPreviewMode();
 const {user,setUser,loading:sessionLoading}=useSession(previewMode);
 const {books,loading,error,refresh}=useBooks(Boolean(user),previewMode);
 const [page,setPage]=useState<Page>('home'),[selected,setSelected]=useState<Book|null>(null),[mobileMenu,setMobileMenu]=useState(false),[collapsed,setCollapsed]=useState(false);
 const [searchEntry,setSearchEntry]=useState<{id:number;query:string;target:string}>({id:0,query:'',target:'title'});
 const [aiEntry,setAiEntry]=useState<{id:number;intent:string}>({id:0,intent:''});
 function navigate(next:string,context?:NavigateContext){
  if(next==='search')setSearchEntry(prev=>({id:prev.id+1,query:context?.query||'',target:context?.searchTarget||'title'}));
  if(next==='ai')setAiEntry(prev=>({id:prev.id+1,intent:context?.aiIntent||''}));
  setPage(next as Page);setMobileMenu(false);window.scrollTo({top:0,behavior:'smooth'});
 }
 if(!previewMode&&sessionLoading)return <div className="startup">Bookly <span>✦</span></div>;
 if(!user)return <AuthPage onAuthenticated={u=>{setUser(u);setPage('home')}}/>;
 const nav=()=>navigation.map(item=>{const Icon=item.icon;return <button key={item.id} className={page===item.id?'nav-item active':'nav-item'} onClick={()=>navigate(item.id)}><Icon size={19}/><span>{item.name}</span></button>});
 return <div className={'app-shell'+(collapsed?' sidebar-collapsed':'')}><aside className={'sidebar'+(mobileMenu?' sidebar-open':'')}><div className="brand"><BookOpen size={28}/><span>Bookly</span><button className="close-menu" aria-label="메뉴 닫기" onClick={()=>setMobileMenu(false)}><X size={18}/></button></div><p className="sidebar-subtitle">MY READING SPACE</p><nav className="side-nav" aria-label="주 메뉴">{nav()}</nav><div className="sidebar-bottom"><span>기록할수록 나의 독서가 완성된다 ✦</span></div></aside>{mobileMenu&&<div className="menu-backdrop" onClick={()=>setMobileMenu(false)}/>}<div className="main-area"><header className="topbar"><button className="desktop-sidebar-toggle" aria-label={collapsed?"사이드바 펼치기":"사이드바 접기"} aria-expanded={!collapsed} onClick={()=>setCollapsed(v=>!v)}>{collapsed?<PanelLeftOpen size={21}/>:<PanelLeftClose size={21}/>}</button><button className="menu-toggle" aria-label="메뉴 열기" onClick={()=>setMobileMenu(true)}><Menu size={21}/></button><button type="button" className={"topbar-account topbar-account-button"+(page==='account'?' selected':'')} aria-label="내 계정으로 이동" title="내 계정" onClick={()=>navigate('account')}><div className="user-avatar"><UserRound size={16}/></div><span>{user.email.split('@')[0]}</span></button></header><main className="page-content">{previewMode&&<div className="preview-notice">미리보기 모드 · 예시 데이터로 화면을 확인하고 있어요. 실제 DB에는 저장되지 않습니다.</div>}{error&&<p className="error">기록을 불러오지 못했습니다: {error}</p>}{loading&&<p className="muted small">독서 기록을 불러오는 중...</p>}{page==='home'&&<HomePage books={books} onOpen={setSelected} onNavigate={navigate} onSaved={refresh}/>}{page==='search'&&<SearchPage key={searchEntry.id} initialQuery={searchEntry.query} initialTarget={searchEntry.target} books={books} onSaved={refresh}/ >}{page==='library'&&<LibraryPage books={books} onOpen={setSelected}/ >}{page==='records'&&<RecordsPage books={books} onOpen={setSelected}/ >}{page==='ai'&&<AiRecommendPage key={aiEntry.id} initialIntent={aiEntry.intent} storageOwner={user.email} books={books} onSaved={refresh}/>} {page==='account'&&<AccountPage user={user} onLogout={()=>{setUser(null);setSelected(null)}}/>}</main></div><nav className="mobile-bottom-nav" aria-label="모바일 메뉴">{nav()}</nav>{selected&&<BookEditor key={selected.id} book={selected} onClose={()=>setSelected(null)} onSaved={refresh} onDeleted={refresh}/>}</div>;
}
