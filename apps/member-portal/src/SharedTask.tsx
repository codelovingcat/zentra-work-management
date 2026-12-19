import './branding.css';
import {useEffect,useRef,useState} from 'react';
import {client} from './client';
import {usePortalSession} from './usePortalSession';
import {SignIn} from './SignIn';
const validToken=(value:string)=>/^[0-9a-f]{64}$/.test(value);
const validId=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
type Result={data:unknown;error:unknown};
export function SharedTask(){
 const token=useRef(new URLSearchParams(window.location.hash.slice(1)).get('access')??'');
 const {user,loading,error:sessionError}=usePortalSession();
 const [state,setState]=useState<'ready'|'pending'|'invalid'|'error'>(()=>validToken(token.current)?'ready':'invalid');
 const [attempt,setAttempt]=useState(0);
 const request=useRef<{userId:string;promise:Promise<Result>}|null>(null);
 useEffect(()=>{window.history.replaceState(null,'','/task/view')},[]);
 useEffect(()=>{
  // Preserve capability in component memory while the recipient signs in.
  // Never consume it anonymously; no view screen for active tasks.
  if(loading||!user||!validToken(token.current))return;
  let active=true;setState('pending');
  if(!request.current||request.current.userId!==user.id)request.current={userId:user.id,promise:Promise.resolve(client.rpc('read_task_mail_link',{p_token:token.current}))};
  void request.current.promise.then(({data,error})=>{
   if(!active)return;
   if(error){request.current=null;setState('error');return}
   const task=data as {task_id?:unknown}|null;
   if(!validId(task?.task_id)){setState('invalid');return}
   token.current='';
   window.location.replace('/?task='+encodeURIComponent(task.task_id));
  }).catch(()=>{if(active){request.current=null;setState('error')}});
  return()=>{active=false};
 },[loading,user?.id,attempt]);
 if(state==='invalid')return <main className="portal-main"><section className="card" style={{maxWidth:560,margin:"clamp(16px,8vh,80px) auto",textAlign:"center",padding:"clamp(24px,5vw,44px)"}}><img src="/branding/ttc-logo.png" alt="TTC" width={84} height={44}/><div aria-hidden="true" style={{width:116,height:116,margin:"18px auto",display:"grid",placeItems:"center",borderRadius:32,background:"rgba(126,165,215,.12)"}}><svg width="84" height="84" viewBox="0 0 84 84" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="19" y="12" width="46" height="60" rx="8"/><path d="M32 12V8h20v4M29 33h26M29 43h17M29 53h10"/><circle cx="61" cy="61" r="13" fill="#6b8ebd" stroke="#fff"/><path d="m55 61 4 4 8-9" stroke="#fff"/></svg></div><p className="eyebrow">GÖREV DURUMU</p><h1>Görev artık aktif değil</h1><p>Bu görev tamamlanmış, silinmiş veya değiştirilmiş olabilir. Bağlantının süresi dolmuş ya da hesabınıza ait olmayabilir.</p><a className="primary" href="/">Yine de paneli görüntüle</a></section></main>;
 if(loading)return <main className="portal-login" role="status">Oturum kontrol ediliyor…</main>;
 if(!user)return <>{sessionError&&<p role="alert">Oturum doğrulanamadı.</p>}<SignIn taskMail/></>;
 if(state==='error')return <main className="portal-main"><section className="card"><h1>Görev açılamadı</h1><p role="alert">Bağlantı doğrulanamadı. Tekrar deneyin.</p><button type="button" className="primary" onClick={()=>setAttempt(n=>n+1)}>Tekrar dene</button></section></main>;
 return <main className="portal-main" role="status">Görev açılıyor…</main>;
}
