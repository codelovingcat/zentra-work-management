import {venueDisplay} from '../../lib/eventLocation';
export function EventVenue({value}:{value?:string|null}){const v=venueDisplay(value);if(!v)return null;return v.href?<a className="inline-block max-w-full break-words text-ice-400 underline" href={v.href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{v.label}</a>:<span className="break-words">{v.label}</span>}
