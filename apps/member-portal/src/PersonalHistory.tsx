import {useEffect,useState} from 'react';
import {client} from './client';
import {personalEventLabel,type PersonalEvent} from '../../../src/lib/personalEventHistory';
import {ideaTitles,statuses,type IdeaKind} from '../../../src/lib/ideas';
type Idea={id:string;subject:string;kind:string;status:string};
type Result<T>={state:'loading'|'error'|'ready';rows:T[]};
export function PersonalHistory({memberId}:{memberId:string}){
 const [ideas,setIdeas]=useState<Result<Idea>>({state:'loading',rows:[]}),[events,setEvents]=useState<Result<PersonalEvent>>({state:'loading',rows:[]}),[revision,setRevision]=useState(0);
 useEffect(()=>{let active=true;setIdeas({state:'loading',rows:[]});setEvents({state:'loading',rows:[]});
 const loadIdeas=async()=>{const all:Idea[]=[];for(let offset=0;;offset+=100){const r=await client.from('ideas').select('id,subject,kind,status').eq('created_by',memberId).order('created_at',{ascending:false}).order('id').range(offset,offset+99);if(r.error)throw r.error;if(!active)return;all.push(...(r.data??[]));if((r.data??[]).length<100)break}if(active)setIdeas({state:'ready',rows:all})};
 void loadIdeas().catch(()=>{if(active)setIdeas({state:'error',rows:[]})});
 void Promise.resolve().then(()=>client.rpc('get_my_membership_summary')).then(({data,error})=>{if(!active)return;if(error||!Array.isArray(data?.events))throw Error('Membership unavailable');setEvents({state:'ready',rows:data.events})}).catch(()=>{if(active)setEvents({state:'error',rows:[]})});
 return()=>{active=false}},[memberId,revision]);
 const groups=[{name:'Fikirlerim',state:ideas.state,rows:ideas.rows.map(i=>({id:i.id,label:i.subject+' · '+(ideaTitles[i.kind as IdeaKind]??i.kind)+' · '+(statuses[i.status as keyof typeof statuses]??i.status)}))},{name:'Etkinliklerim',state:events.state,rows:events.rows.map(e=>({id:e.id,label:personalEventLabel(e)}))}];
 return <div className="personal-history">{groups.map(g=><section className="card" key={g.name} aria-label={g.name}><h2>{g.name}</h2>{g.state==='loading'?<p role="status" className="small muted">Yükleniyor…</p>:g.state==='error'?<p role="alert" className="small">Bilgiler alınamadı. <button type="button" onClick={()=>setRevision(n=>n+1)}>Tekrar dene</button></p>:g.rows.length?<ul className="personal-history-list">{g.rows.map(r=><li key={r.id}>{r.label}</li>)}</ul>:<p className="small muted">Henüz kayıt yok.</p>}</section>)}</div>
}
