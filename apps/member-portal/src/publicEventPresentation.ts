import {safeResourceUrl} from './resourceUrl';
export function publicEventDate(value:string){const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):'Tarih henüz belirlenmedi'}
export function publicEventLocation(value:string|null|undefined):{label:string;href:string|null}|null{
 const text=value?.trim();if(!text)return null;
 const direct=safeResourceUrl(text);if(direct)return {label:'Konumu haritada aç',href:direct};
 // Also support "Venue name\nhttps://maps..." in the existing location field.
 const match=text.match(/^(.*?)\s+(https:\/\/[^\s]+)$/s);
 if(match){const href=safeResourceUrl(match[2]);if(href&&match[1].trim())return {label:match[1].trim(),href}}
 // A malformed or unsupported URL is not converted into a clickable link.
 if(/(?:[a-z][a-z0-9+.-]*:\/\/|javascript:|data:)/i.test(text))return {label:'Konum bilgisi mevcut',href:null};
 const maps=new URL('https://www.google.com/maps/search/');maps.searchParams.set('api','1');maps.searchParams.set('query',text);return {label:text,href:maps.toString()};
}
