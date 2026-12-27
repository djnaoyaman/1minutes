import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html');
test('canonical and structured data describe user stopped twelve experiments',()=>{
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 assert.equal(schema.url,'https://djnaoyaman.github.io/1minutes/');
 assert.match(schema.description,/自分で止め/);
 assert.match(html,/rel="canonical" href="https:\/\/djnaoyaman.github.io\/1minutes\/"/);
 for(const page of ['index.html','breath.html','frequency.html','sensory.html']){
  const source=read(page);
  assert.doesNotMatch(source,/googletagmanager\.com|google-analytics\.com|\bgtag\s*\(|G-L3X8XHP35G/i);
  assert.equal((source.match(/<script defer src="\.\/mina-measure\.js"><\/script>/g)||[]).length,1);
  assert.ok(source.indexOf('mina-measure.js')<source.indexOf('</head>'));
  assert.ok(source.indexOf('mina-measure.js')<source.indexOf('analytics-events.js'));
  assert.equal((source.match(/data-mina-consent/g)||[]).length,1);
  assert.equal((source.match(/src="\.\/analytics-events\.js\?[^"\s]+"/g)||[]).length,1);
 }
});
test('manifest paths remain inside project and PNG dimensions match',()=>{
 const m=JSON.parse(read('site.webmanifest'));
 assert.equal(m.scope,'/1minutes/'); assert.equal(m.start_url,m.scope);
 for(const i of m.icons){
   assert.ok(existsSync(new URL('../'+i.src,import.meta.url)));
   const b=readFileSync(new URL('../'+i.src,import.meta.url));
   assert.equal(b.subarray(1,4).toString(),'PNG');
   assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`,i.sizes);
 }
});
test('404 uses root anchored recovery and is excluded from sitemap',()=>{
 const f=read('404.html'); assert.match(f,/name="robots" content="noindex"/);
 assert.match(f,/href="\/1minutes\/"/);
 assert.doesNotMatch(f,/href="\.\//);
 assert.doesNotMatch(read('sitemap.xml'),/404/);
 assert.doesNotMatch(f,/googletagmanager\.com|google-analytics\.com|\bgtag\s*\(|mina-measure\.js|analytics-events\.js/i);
});
test('sitemap lists every public exhibit exactly once at its canonical URL',()=>{
 const base='https://djnaoyaman.github.io/1minutes/';
 const map=read('sitemap.xml');
 assert.match(map,/<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
 const routes=['','breath.html','frequency.html','sensory.html'];
 const locations=[...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([,url])=>url);
 assert.deepEqual(locations,routes.map(route=>base+route));
 for(const route of routes){
  const page=read(route||'index.html');
  assert.deepEqual([...page.matchAll(/rel="canonical" href="([^"]+)"/g)].map(([,url])=>url),[base+route]);
  assert.doesNotMatch(page,/<meta\s+name="(?:robots|googlebot)"[^>]*\b(?:noindex|none)\b/i);
 }
});
test('LLM notes disclose measurement and storage limitations',()=>{
 const txt=read('llms-full.txt');
 for(const name of ['WAIT','FLOW','ANTICIPATION','COUNT','OVERLOAD','STILLNESS','MEMORY','CHOICE','REPETITION','NOVELTY','RHYTHM','SYNCHRONY']) assert.ok(txt.includes(name));
 assert.match(txt,/自動終了せず/);assert.match(txt,/240/);assert.match(txt,/診断|判定しません/);
});


test('all four public exhibits have an authored search description and canonical navigation',()=>{
 const pages=['index.html','breath.html','frequency.html','sensory.html'];
 const descriptions=pages.map(page=>{
  const [head]=read(page).split('</head>');
  const hits=[...head.matchAll(/<meta name="description" content="([^"]+)">/g)];
  assert.equal(hits.length,1,page);
  return hits[0][1];
 });
 assert.equal(new Set(descriptions).size,pages.length);
 for(const page of pages.slice(1)) assert.ok(html.includes('href="./'+page+'"'),page);
 assert.doesNotMatch(html,/href="\.\/frequency\.html\?/);
});

test('MINA uses one approved container and destination, never the previous tracker',()=>{
 const loader=read('mina-measure.js');
 assert.ok(loader.includes('GTM-5C8NB8QH'));
 assert.ok(loader.includes('G-H8FLV1B8H1'));
 assert.ok(loader.includes('1minutes'));
 assert.doesNotMatch(loader.replaceAll('ga-disable-G-L3X8XHP35G',''),/G-L3X8XHP35G/);
 assert.doesNotMatch(read('analytics-events.js'),/send_to|gtag\s*\(|googletagmanager\.com/);
});
