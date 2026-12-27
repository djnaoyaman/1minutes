import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const base='https://djnaoyaman.github.io/1minutes/';
const loadScript=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const loader=loadScript('mina-measure.js'),bridge=loadScript('analytics-events.js');
const consent='mina:consent:1minutes:v1';
function fixture({url=base,settings={},flags={},navigator={},cookie='',unavailable=false}={}){
 const node=()=>({
  children:[],setAttribute(name,value){this[name]=value},
  append(...items){this.children.push(...items)},
  addEventListener(type,fn){this[type]=fn},focus(){}
 });
 const store=new Map(Object.entries(settings));
 const localStorage={
  getItem(key){if(unavailable)throw Error('blocked');return store.get(key)??null},
  setItem(key,value){if(unavailable)throw Error('blocked');store.set(key,value)}
 };
 const panel=node(),scripts=[],listeners={};
 const subscribe=(type,fn)=>{listeners[type]=fn};
 const window={...flags,addEventListener:subscribe};
 window.top=window.self=window;
 const document={
  querySelector:name=>name==='[data-mina-consent]'?panel:null,
  head:{appendChild:script=>scripts.push(script)},createElement:node,
  cookie,addEventListener:subscribe
 };
 const context=vm.createContext({window,document,location:new URL(url),navigator,URLSearchParams,localStorage,sessionStorage:{getItem(){return null}}});
 for(const src of [loader,bridge,loader,bridge])vm.runInContext(src,context);
 const sent=()=>Array.from(window.dataLayer||[]).filter(x=>x[0]==='event');
 const click=label=>panel.children[1].children.find(e=>e.textContent===label).click();
 return {scripts,window,sent,store,listeners,click};
}
test('no third-party script and no events for previews, opt-outs or 404',()=>{
 for(const options of [
  {url:'http://127.0.0.1:4173/1minutes/'},{url:base+'404.html'},
  {url:base+'?preview=1'},{url:base+'?mina_no_track=1'},
  {url:base+'#debug'},{url:base+'?gtm_debug=1'},
  {settings:{'mina:production':'1'}},{settings:{'mina:opt-out':'1'}},
  {settings:{analytics_consent:'denied'}},{flags:{'ga-disable-G-L3X8XHP35G':true}},
  {flags:{'ga-disable-G-H8FLV1B8H1':true}},{cookie:'mina_internal=1'},
  {navigator:{webdriver:true}},{navigator:{globalPrivacyControl:true}},
  {navigator:{doNotTrack:'1'}},{unavailable:true}
 ]){
  const f=fixture({...options,settings:{[consent]:'granted',...options.settings}});
  f.window.trackOneMinute('experience_start',{experience_type:'museum',content_id:'wait'});
  assert.equal(f.scripts.length,0,JSON.stringify(options));
  assert.equal(f.sent().length,0);
 }
});
test('explicit consent gives one clean view, then only validated actions; declining stops collection',()=>{
 for(const [route,type,id] of [['','museum','memory'],['index.html','museum','wait'],['breath.html','breath','breath'],['frequency.html','frequency','frequency_5'],['sensory.html','sensory','sensory_7']]){
  const f=fixture({url:base+route+'?token=secret#answer'});
  const start=()=>f.window.trackOneMinute('experience_start',{experience_type:type,content_id:id,score:342,token:'private'});
  start();
  assert.equal(f.scripts.length,0);assert.equal(f.sent().length,0);
  f.click('許可する');f.listeners.pageshow();f.listeners.visibilitychange();f.listeners.storage();
  assert.equal(f.scripts.length,1);assert.equal(f.scripts[0].src,'https://www.googletagmanager.com/gtm.js?id=GTM-5C8NB8QH');
  assert.equal(f.window.dataLayer.find(x=>x[0]==='set')[1].send_page_view,false);
  assert.equal(f.sent().length,1);assert.equal(f.sent()[0][1],'page_view');
  start();assert.equal(f.sent()[1][2].content_id,id);
  assert.equal(f.sent()[1][2].experience_type,type);
  for(const event of f.sent()){
   const v=event[2];assert.equal(v.site_id,'1minutes');assert.equal(v.site_category,'lifestyle');
   assert.equal(v.content_group,'exhibition');assert.equal(v.send_to,'G-H8FLV1B8H1');
   assert.equal(v.page_location,base+(route==='index.html'?'':route));assert.equal(v.page_referrer,'');
   assert.doesNotMatch(JSON.stringify(v),/secret|answer|score|private|token/);
  }
  f.click('許可しない');start();assert.equal(f.sent().length,2);assert.equal(f.window['ga-disable-G-H8FLV1B8H1'],true);
 }
});
test('storage withdrawal and GTM failures suppress subsequent events',()=>{
 for(const error of [false,true]){
  const f=fixture({settings:{[consent]:'granted'}});
  assert.equal(f.sent().length,1);
  if(error)f.scripts[0].onerror();else{f.store.delete(consent);f.listeners.storage();}
  f.window.trackOneMinute('experience_complete',{experience_type:'museum',content_id:'wait'});
  assert.equal(f.sent().length,1);
 }
});
