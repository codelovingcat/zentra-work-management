import {GoogleCalendarLink} from '../../../src/components/calendar/GoogleCalendarLink';
import './calendar-action.css';
import './ticket-cards.css';
import { useEffect, useRef, useState } from 'react';
import { client } from './client';
import { ticketCode } from '../../../src/lib/ticketCode';
import { TicketQr } from '../../../src/components/events/TicketQr';
type Ticket={internal?:boolean;can_cancel?:boolean;id:string;reference:string;state:string;registration_state:string;event_state:string;title:string;summary?:string|null;starts_at:string|null;ends_at:string|null;location:string|null;checked_in_at:string|null};
export function Tickets() {
 const [rows,setRows]=useState<Ticket[]|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;setRows(null);setError(false);
  void Promise.resolve(client.rpc('get_my_tickets')).then(({data,error})=>{if(active){if(error)setError(true);else setRows(data??[]);}}).catch(()=>{if(active)setError(true);});return()=>{active=false;};
 },[retry]);
 const [cancelPending,setCancelPending]=useState<string|null>(null),[cancelMessage,setCancelMessage]=useState('');
 const cancelLock=useRef(false);
 async function changeTicket(ticket:Ticket,action:'cancel'|'hide'){
  if(cancelLock.current)return;
  const active=ticket.state==='valid'&&ticket.registration_state==='confirmed'&&['open','closed'].includes(ticket.event_state)&&!!ticket.ends_at&&Date.parse(ticket.ends_at)>Date.now();
  if(action==='cancel'&&!ticket.can_cancel)return;
  if(action==='hide'&&active)return;
  const prompt=action==='cancel'?'Bileti iptal etmek istediğinizden emin misiniz?':'Bilet yalnızca kişisel listenizden kaldırılacak; katılım geçmişi korunacak. Devam edilsin mi?';
  if(!window.confirm(prompt+(ticket.internal&&active?' Etkinlik görevlendirmeniz değişmez.':'')))return;
  cancelLock.current=true;setCancelPending(ticket.id);setCancelMessage('');
  try{const {data,error}=await client.rpc('manage_own_event_ticket',{p_ticket_id:ticket.id,p_action:action});if(error)throw Error();const status=data?.status;
    if(status==='hidden'){setRows(previous=>previous?.filter(row=>row.id!==ticket.id)??[]);setCancelMessage('Bilet listenizden kaldırıldı.');showAll();}
    else if(status==='cancelled'||status==='already_cancelled')setCancelMessage('Biletiniz iptal edildi.');
    else if(status==='active_ticket')setCancelMessage('Önce aktif bileti iptal edin.');
    else if(status==='already_checked_in')setCancelMessage('Girişi yapılmış aktif bilet iptal edilemez.');
    else setCancelMessage('Bilet değiştirilemedi veya artık kullanıma açık değil.');
    setRetry(n=>n+1);
  }catch{setCancelMessage('Bilet işlemi tamamlanamadı. Veritabanı bağlantısını veya güncellemesini kontrol edin.')}finally{cancelLock.current=false;setCancelPending(null)}
 }
 const [selected,setSelected]=useState(()=>new URLSearchParams(window.location.search).get('ticket'));
 function showAll(){const url=new URL(window.location.href);url.searchParams.delete('ticket');window.history.replaceState(null,'',url.pathname+url.search);setSelected(null);}
 return <section className="card" aria-label="Biletlerim"><p className="eyebrow">ETKİNLİK KATILIMI</p><h2>Biletlerim</h2><button onClick={()=>setRetry(n=>n+1)}>Biletleri yenile</button>
  {cancelMessage&&<p role="status">{cancelMessage}</p>}
  {error?<p role="alert">Biletler yüklenemedi. Yeniden deneyin.</p>:rows===null?<p role="status">Biletler yükleniyor…</p>:<>
   {selected&&!rows.some(t=>t.id===selected)&&<p role="alert">Bu bilet bulunamadı veya size ait değil.</p>}
   {!rows.length&&<p>Henüz biletiniz yok. Bir etkinlik kayıt bağlantısından katılabilirsiniz.</p>}
   <div className="ticket-stack">{rows.filter(t=>!selected||t.id===selected).map(t=>{
    const end=t.ends_at?Date.parse(t.ends_at):NaN;
    const ended=Number.isFinite(end)&&end<=Date.now();
    const upcoming=Number.isFinite(end)&&end>Date.now();
    const available=upcoming&&['open','closed'].includes(t.event_state)&&t.registration_state==='confirmed'&&t.state!=='revoked';
    const code=ticketCode(t.reference);
    return <article key={t.id} className="ticket-card"><div className="ticket-card-information"><h3>{t.title}</h3><p className="small muted">{t.internal?'Topluluk üyesi bileti':'Dış katılımcı bileti'}</p>{t.summary&&<p className="task-description">{t.summary}</p>}{t.location&&<p className="ticket-card-location">{t.location}</p>}<p>{t.starts_at?new Date(t.starts_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):'Tarih belirtilmemiş'} · İstanbul</p>{t.ends_at&&<p className="small muted">Son gün: {new Date(t.ends_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})} · İstanbul</p>}
     <p role="status">{t.state==='revoked'||t.registration_state!=='confirmed'?'Bilet iptal edildi':ended?'Etkinlik sona erdi':t.state==='checked_in'?'Giriş kaydedildi':!available?'Bilet kullanıma kapalı':'Biletiniz hazır'}</p>
     <p className="small ticket-reference">Bilet referansı: {t.reference}</p>
     {t.checked_in_at&&<p className="small">Giriş: {new Date(t.checked_in_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})}</p>}</div>
     <div className="ticket-card-code">{available&&t.state==='valid'&&code&&<><TicketQr value={code} label={t.title+' giriş bileti'}/><p className="small muted">Bu QR kapı girişinde kullanılır. Giriş bağlantısı değildir.</p></>}</div>
     <div className="note-actions ticket-card-actions">{available&&t.state==='valid'&&<button type="button" disabled={cancelPending!==null||!t.can_cancel} title={!t.can_cancel?'Bilet iptal işlemi henüz kullanıma açık değil':undefined} onClick={()=>void changeTicket(t,'cancel')}>Bileti iptal et</button>}{(!available||t.state==='revoked'||t.registration_state==='cancelled')&&<button type="button" disabled={cancelPending!==null} onClick={()=>void changeTicket(t,'hide')}>{cancelPending===t.id?'İşleniyor…':'Bileti sil'}</button>}</div>
     {available&&<div className="note-actions ticket-calendar-actions"><GoogleCalendarLink kind="event" title={t.title} start={t.starts_at} end={t.ends_at} location={t.location}/></div>}
    </article>;
   })}</div>{selected&&<button type="button" onClick={showAll}>Tüm biletlerim</button>}
  </>}
 </section>;
}
