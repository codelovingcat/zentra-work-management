// Only explicit Google Maps links may travel from an internal field to the public venue.
export function googleMapsLink(value?:string|null):string|null{
 const v=value?.trim();if(!v||v.length>2048||/[\s\\\x00-\x1f\x7f]/.test(v))return null;
 try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 const h=u.hostname.toLowerCase(),p=u.pathname;
 if(h==='maps.app.goo.gl'&&p.length>1)return v;
 if(h==='goo.gl'&&p.startsWith('/maps/'))return v;
 if((h==='www.google.com'||h==='google.com'||h==='www.google.com.tr'||h==='google.com.tr')&&(p==='/maps'||p.startsWith('/maps/')))return v;
 if(h==='maps.google.com'||h==='maps.google.com.tr')return v;
 return null;}catch{return null}
}
export function venueName(value?:string|null):string{
 const v=value?.trim()??'';const i=v.lastIndexOf('\n');return i>=0&&googleMapsLink(v.slice(i+1))?v.slice(0,i).trim():v;
}
export function publishedVenue(name?:string|null,location?:string|null):string{
 const label=venueName(name);if(!label)return '';const map=googleMapsLink(location);
 if(map&&!/^https?:\/\//i.test(label))return label+'\n'+map;
 return label;
}
export function venueDisplay(value?:string|null):{label:string;href:string|null}|null{
 const v=value?.trim();if(!v)return null;
 const i=v.lastIndexOf('\n'),map=i>=0?googleMapsLink(v.slice(i+1)):null;
 if(map&&v.slice(0,i).trim())return {label:v.slice(0,i).trim(),href:map};
 const direct=googleMapsLink(v);if(direct)return {label:'Konumu haritada aç',href:direct};
 if(/(?:[a-z][a-z0-9+.-]*:\/\/|javascript:|data:)/i.test(v))return {label:'Konum bilgisi mevcut',href:null};
 const u=new URL('https://www.google.com/maps/search/');u.searchParams.set('api','1');u.searchParams.set('query',v);return {label:v,href:u.toString()};
}
