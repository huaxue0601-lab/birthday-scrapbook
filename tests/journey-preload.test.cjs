const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
class Element {
 constructor(){this.events={};this.children=[];this.classList={add(){},toggle(){}};this.contentWindow={postMessage(){}};}
 addEventListener(t,fn){this.events[t]=fn} append(x){this.children.push(x)} remove(){this.removed=true}
}
const ids=new Map(['journey','journey-previous','journey-next','journey-status','journey-loading','journey-retry','journey-loading-copy','startup-retry','opening-document'].map(k=>[k,new Element()]));
ids.get('opening-document').textContent='"<html>opening</html>"';
const timers=new Map(),events={},documentEvents={};let serial=0;
const doc={hidden:false,getElementById:id=>ids.get(id),createElement:()=>new Element(),body:new Element(),documentElement:new Element(),addEventListener:(t,fn)=>documentEvents[t]=fn};
const origin='https://example.test',ctx={document:doc,location:{origin},addEventListener:(t,fn)=>events[t]=fn,setTimeout:(fn,ms)=>{timers.set(++serial,{fn,ms});return serial},clearTimeout:id=>timers.delete(id),BirthdaySound:{stop(){},prioritizeScene(){}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','journey.js'),'utf8'),ctx);
const frames=ids.get('journey').children;
const send=(frame,type)=>events.message({origin,source:frame.contentWindow,data:{channel:'birthday-journey',type}});
const settle=async()=>{for(let n=0;n<5;n++)await Promise.resolve()};
const prepare=()=>{for(const [id,t] of [...timers])if(t.ms===350){timers.delete(id);t.fn()}};
(async()=>{
 assert.equal(frames.length,1,'Opening alone starts initially');
 send(frames[0],'loaded');await settle();assert.equal(frames.length,1,'First paint gets a head start');
 prepare();assert.equal(frames.length,2,'A stalled image cannot block preparing the next page');assert(frames[1].hidden);
 await frames[0].events.load();await settle();prepare();assert.equal(frames.length,2,'Late image completion cannot duplicate preparation');
 send(frames[1],'loaded');await frames[1].events.load();await settle();prepare();assert.equal(frames.length,2,'Hidden preload cannot cascade');
 send(frames[0],'complete');await settle();assert.equal(frames[1].hidden,false,'Prepared birthday is reused');
 prepare();assert.equal(frames.length,3,'Camera prepares while birthday is visible');
 send(frames[2],'loaded');await frames[2].events.load();send(frames[1],'complete');ids.get('journey-next').events.click();await settle();assert.equal(frames[2].hidden,false);
 ids.get('journey-previous').events.click();await settle();prepare();assert.equal(frames.length,3,'Back navigation cancels stale preload');
 ids.get('journey-next').events.click();await settle();doc.hidden=true;prepare();assert.equal(frames.length,3,'Background tabs do not start new downloads');
 doc.hidden=false;documentEvents.visibilitychange();await settle();prepare();assert.equal(frames.length,4,'Returning resumes one-page preparation');
 console.log('PASS: first-paint priority, preload despite stalled images, no hidden cascade, instant reuse, back cancellation and background handling.');
})().catch(e=>{console.error(e);process.exitCode=1});
