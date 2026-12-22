export function entryTimeLabel(checkedIn?:string|null,eventDate?:string|null,state?:string,now=Date.now()){
 if(state==='cancelled'||state==='revoked')return 'İptal';
 if(checkedIn&&Number.isFinite(Date.parse(checkedIn)))return new Date(checkedIn).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'});
 if(!eventDate||!Number.isFinite(Date.parse(eventDate)))return 'Giriş kaydı yok';
 const day=(v:number)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(v).filter(p=>p.type!=='literal').map(p=>p.value).join('-');
 if(Date.parse(eventDate)>now)return 'Etkinlik yaklaşıyor';
 return day(Date.parse(eventDate))===day(now)?'Giriş bekleniyor':'Giriş kaydı yok';
}
