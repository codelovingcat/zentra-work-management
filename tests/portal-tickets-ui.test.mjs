import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import React from 'react';
import {act,create} from 'react-test-renderer';
import ts from 'typescript';
import {ticketCode} from '../src/lib/ticketCode.ts';
const require=createRequire(import.meta.url);
const ticket={id:'own',reference:'a0000000-0000-4000-8000-000000000001',state:'valid',registration_state:'confirmed',event_state:'open',title:'Meetup',starts_at:null,ends_at:'2099-01-01T00:00:00Z'};
function component(rows,search=''){
 const exports={};const code=ts.transpileModule(readFileSync(new URL('../apps/member-portal/src/Tickets.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const deps={'./public-event.css':{},'./PublicEventLocation':{PublicEventLocation:()=>null},'./publicEventPresentation':{publicEventDate:()=> 'Etkinlik günü'},'./ticket-cards.css':{},'./calendar-action.css':{},'../../../src/components/calendar/GoogleCalendarLink':{GoogleCalendarLink:()=>React.createElement('span',{'data-calendar':true},'Takvim')},react:React,'react/jsx-runtime':require('react/jsx-runtime'),'./client':{client:{rpc:async()=>({data:rows,error:null})}},'../../../src/lib/ticketCode':{ticketCode},'../../../src/components/events/TicketQr':{TicketQr:({value})=>React.createElement('svg',{'data-code':value})}};
 runInNewContext(code,{exports,Date,URLSearchParams,window:{location:{search}},require:k=>deps[k]});return exports.Tickets;
}
test('only usable owned tickets render QR; foreign selector cannot reveal a ticket',async()=>{
 for(const [rows,search,count] of [[[ticket],'',1],[[{...ticket,state:'revoked'}],'',0],[[{...ticket,event_state:'cancelled'}],'',0],[[ticket],'?ticket=foreign',0],[[],'',0]]){
  let v;const C=component(rows,search);await act(async()=>{v=create(React.createElement(C));});assert.equal(v.root.findAllByType('svg').length,count);
  if(search)assert.match(JSON.stringify(v.toJSON()),/size ait değil/);
  await act(async()=>v.unmount());
 }
});

test('active ticket offers cancel only, cancelled or expired ticket offers delete only',async()=>{
 for(const [row,cancel,hide] of [[{...ticket,can_cancel:true,ends_at:'2099-01-01T00:00:00Z'},true,false],[{...ticket,can_cancel:false,state:'revoked',registration_state:'cancelled'},false,true],[{...ticket,can_cancel:false,ends_at:'2020-01-01T00:00:00Z'},false,true]]){
  let v;const C=component([row]);await act(async()=>{v=create(React.createElement(C));});
  const names=v.root.findAllByType('button').map(b=>b.children.join(''));
  assert.equal(names.includes('Bileti iptal et'),cancel);
  assert.equal(names.includes('Bileti sil'),hide);
  await act(async()=>v.unmount());
 }
});

test('calendar actions are absent for past/cancelled tickets and follow the QR on active tickets',async()=>{for(const [row,visible] of [[ticket,true],[{...ticket,ends_at:'2020-01-01T00:00:00Z'},false],[{...ticket,event_state:'cancelled'},false]]){let v;const C=component([row]);await act(async()=>{v=create(React.createElement(C));});assert.equal(v.root.findAllByProps({'data-calendar':true}).length,visible?1:0);if(visible){const json=JSON.stringify(v.toJSON());assert.ok(json.indexOf('data-code')<json.indexOf('data-calendar'));}await act(async()=>v.unmount());}});

test('one or several tickets use the same stacked horizontal card layout',async()=>{for(const rows of [[ticket],[ticket,{...ticket,id:'second',internal:true}]]){let v;const C=component(rows);await act(async()=>{v=create(React.createElement(C))});assert.equal(v.root.findByProps({className:'ticket-stack'}).findAllByType('article').length,rows.length);for(const card of v.root.findAllByType('article')){assert.equal(card.props.className,'ticket-card');assert.ok(card.findByProps({className:'ticket-card-information'}));assert.ok(card.findByProps({className:'ticket-card-code'}));}assert.match(JSON.stringify(v.toJSON()),/Etkinlik tarihi/);assert.match(JSON.stringify(v.toJSON()),/Dış katılımcı bileti/);await act(async()=>v.unmount())}});
