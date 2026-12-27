import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {exhibits} from '../experiments.js';
import {studies} from '../sound-studies.js';

const source=readFileSync(new URL('../analytics-events.js',import.meta.url),'utf8');
const base='https://djnaoyaman.github.io/1minutes/';
const share={method:'copy_link',content_type:'exhibition',item_id:'index'};
function fixture(url=base+'?private=secret#answer') {
 const sent=[],window={minaTrack:(...args)=>sent.push(args)};
 const context=vm.createContext({window,location:new URL(url)});
 vm.runInContext(source,context);
 return {sent,window,context};
}
const copy=value=>JSON.parse(JSON.stringify(value));
test('only explicit actions use the common loader, with fixed fields only',()=>{
 const f=fixture();assert.equal(f.sent.length,0);
 f.window.trackOneMinute('experience_complete',{experience_type:'museum',content_id:'memory',actual:42,score:9,answer:'private answer',query:'secret',send_to:'unauthorised'});
 assert.deepEqual(copy(f.sent),[['experience_complete',{experience_type:'museum',content_id:'memory'}]]);
 const first=f.window.trackOneMinute;vm.runInContext(source,f.context);assert.equal(f.window.trackOneMinute,first);assert.equal(f.sent.length,1);
});
test('previews, unrelated paths, opt-out and missing analytics send nothing',()=>{
 for(const url of ['http://127.0.0.1:4173/1minutes/','https://preview.example/1minutes/','https://djnaoyaman.github.io/other/',base+'404.html',base+'unknown']){
  const f=fixture(url);f.window.trackOneMinute('share',share);assert.deepEqual(f.sent,[]);
 }
 const f=fixture();f.window['ga-disable-G-L3X8XHP35G']=true;f.window.trackOneMinute('share',share);delete f.window['ga-disable-G-L3X8XHP35G'];delete f.window.minaTrack;assert.doesNotThrow(()=>f.window.trackOneMinute('share',share));assert.deepEqual(f.sent,[]);
});
test('unknown events and unsafe values are dropped, telemetry errors stay isolated',()=>{
 const f=fixture();f.window.trackOneMinute('page_view',{});
 f.window.trackOneMinute('experience_start',{experience_type:'museum',content_id:'custom_id'});
 f.window.trackOneMinute('experience_complete',{experience_type:'breath',content_id:'breath'});
 for(const override of [{method:'other'},{item_id:'breath'},{content_type:'secret'}])
  f.window.trackOneMinute('share',{...share,...override});
 assert.deepEqual(f.sent,[]);
 f.window.trackOneMinute('share',{...share,content_id:'free text / private',experience_type:42});
 assert.deepEqual(copy(f.sent),[['share',share]]);
 f.window.minaTrack=()=>{throw new Error('offline')};assert.doesNotThrow(()=>f.window.trackOneMinute('share',share));
});
test('the public IDs on all four exhibition pages and the index alias are supported',()=>{
 for(const [path,item_id,experience_type,ids] of [
  ['','index','museum',exhibits.map(x=>x.id)],
  ['index.html','index','museum',exhibits.map(x=>x.id)],
  ['breath.html','breath','breath',['breath']],
  ['frequency.html','frequency','frequency',studies.map((x,i)=>'frequency_'+i)],
  ['sensory.html','sensory','sensory',Array.from({length:8},(_,i)=>'sensory_'+i)]
 ]){
  const f=fixture(base+path);
  const expected=[];
  for(const content_id of ids)for(const name of ['experience_start','experience_complete']){
   f.window.trackOneMinute(name,{content_id,experience_type});
   expected.push([name,{content_id,experience_type}]);
  }
  for(const method of ['native','copy_link']){
   const action={method,content_type:'exhibition',item_id};
   f.window.trackOneMinute('share',action);
   expected.push(['share',action]);
  }
  assert.deepEqual(copy(f.sent),expected);
 }
});
