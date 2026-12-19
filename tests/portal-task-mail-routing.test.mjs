import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import React from 'react';
import {act,create} from 'react-test-renderer';
import ts from 'typescript';
const require=createRequire(import.meta.url);
const taskId='a0000000-0000-4000-8000-000000000001';
const token='a'.repeat(64);
function harness(rpcResult,initialSession){
 const exports={};const calls=[],destinations=[],scrubs=[];let session=initialSession;
 const code=ts.transpileModule(readFileSync(new URL('../apps/member-portal/src/SharedTask.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const deps={react:React,'react/jsx-runtime':require('react/jsx-runtime'),'./branding.css':{},'./usePortalSession':{usePortalSession:()=>session},'./SignIn':{SignIn:({taskMail})=>React.createElement('form',{'data-task-mail':taskMail},'Giriş yap')},'./client':{client:{rpc:async(name,args)=>{calls.push({name,args});return rpcResult}}}};
 const window={location:{hash:'#access='+token,replace:path=>destinations.push(path)},history:{replaceState:(_a,_b,path)=>scrubs.push(path)}};
 runInNewContext(code,{exports,window,URLSearchParams,encodeURIComponent,require:key=>deps[key]});
 return {C:exports.SharedTask,calls,destinations,scrubs,setSession(value){session=value}};
}
test('signed-out mail recipient signs in before exchange and active task opens directly',async()=>{
 const h=harness({data:{task_id:taskId,title:'Test'},error:null},{user:null,loading:false,error:false});
 let v;await act(async()=>{v=create(React.createElement(h.C))});
 assert.equal(h.calls.length,0);assert.equal(h.destinations.length,0);assert.equal(v.root.findByType('form').props['data-task-mail'],true);assert.equal(h.scrubs[0],'/task/view');
 h.setSession({user:{id:'member-a'},loading:false,error:false});await act(async()=>v.update(React.createElement(h.C)));
 assert.equal(h.calls.length,1);assert.equal(h.calls[0].name,'read_task_mail_link');assert.equal(h.calls[0].args.p_token,token);assert.deepEqual(h.destinations,['/?task='+taskId]);
 await act(async()=>v.unmount());
});
test('invalid completed or foreign capability never redirects or displays task content',async()=>{
 const h=harness({data:null,error:null},{user:{id:'member-b'},loading:false,error:false});
 let v;await act(async()=>{v=create(React.createElement(h.C))});
 assert.equal(h.calls.length,1);assert.deepEqual(h.destinations,[]);assert.match(JSON.stringify(v.toJSON()),/Görev artık aktif değil/);await act(async()=>v.unmount());
});
