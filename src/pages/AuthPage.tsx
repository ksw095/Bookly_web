import {useState} from 'react';
import {BookOpen,ArrowRight,Eye,EyeOff} from 'lucide-react';
import {api} from '../api';
import type {User} from '../model';
export default function AuthPage({onAuthenticated}:{onAuthenticated:(u:User)=>void}){
 const [mode,setMode]=useState<'login'|'register'>('login');
 const [email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[showPassword,setShowPassword]=useState(false);
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');try{
  const user=mode==='login'?await api.login(email,password):await api.register(email,password);
  onAuthenticated(user);
 }catch(err){setError((err as Error).message)}finally{setBusy(false)}}
 return <main className="auth-page"><div className="auth-art"><div className="auth-logo"><BookOpen size={28}/> Bookly</div><div><p className="eyebrow">YOUR PERSONAL READING SPACE</p><h1>읽는 순간을 기록하고,<br/>나만의 서재를 완성하세요.</h1><p>위시리스트부터 완독 후의 감상까지, 책과 함께한 모든 시간을 한곳에.</p></div><div className="auth-foot">기록할수록 나의 독서가 완성된다 ✦</div></div><div className="auth-form-wrap"><form className="auth-form" onSubmit={submit}><p className="eyebrow">WELCOME TO BOOKLY</p><h2>{mode==='login'?'다시 만나 반가워요':'나만의 서재를 시작해요'}</h2><p className="muted">{mode==='login'?'로그인하고 독서 기록을 이어가세요.':'이메일과 비밀번호로 바로 가입할 수 있어요.'}</p>
 <label>이메일<input autoComplete="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
 <label>비밀번호<div className="password-input-wrap"><input autoComplete={mode==='login'?'current-password':'new-password'} type={showPassword?'text':'password'} minLength={mode==='login'?1:10} maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==='login'?'비밀번호':'10자 이상 입력'}/><button className="password-visibility" type="button" aria-label={showPassword?'비밀번호 숨기기':'비밀번호 표시'} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></label>
 {error&&<p role="alert" className="error">{error}</p>}
 <button className="btn-primary full" disabled={busy} type="submit">{busy?'처리 중...':mode==='login'?'로그인':'회원가입'} <ArrowRight size={18}/></button>
 <div className="auth-actions"><button className="text-button" type="button" onClick={()=>{setMode('login');setError('')}}>로그인</button><button className="text-button" type="button" onClick={()=>{setMode('register');setError('')}}>회원가입</button></div>
 </form></div></main>
}
