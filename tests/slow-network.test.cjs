const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const root=path.join(__dirname,'..'),origin='https://example.test';
const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve()};
function timers(){let id=0;const pending=new Map();return {setTimeout(fn,ms){pending.set(++id,{fn,ms});return id},clearTimeout(id){pending.delete(id)},run(ms){for(const [id,t] of [...pending])if(t.ms===ms){pending.delete(id);t.fn()}},pending};}
async function bridge(decode){
 const clock=timers(),sent=[];
 const context={document:{readyState:'complete',documentElement:{classList:{add(){}}},body:{},querySelector:()=>null,querySelectorAll:()=>[{decode}],addEventListener(){}},parent:{location:{origin},postMessage:m=>sent.push(m)},window:{},location:{origin,protocol:'https:'},addEventListener(){},MutationObserver:class{observe(){}},setTimeout:clock.setTimeout,clearTimeout:clock.clearTimeout};
 vm.runInNewContext(fs.readFileSync(path.join(root,'journey-bridge.js'),'utf8'),context);await settle();return {clock,sent};
}
async function cutout({cancel=false}={}){
 const clock=timers(),sent=[],events={},nodes={};
 const node=()=>({classList:{add(){},remove(){},contains(){return false}},append(){},style:{},remove(){},querySelectorAll:()=>[{decode:()=>new Promise(()=>{})}]});
 for(const id of ['scene','portrait','paper'])nodes[id]=node();nodes.portrait.src='https://example.test/photo.webp';
 const parent={postMessage:m=>sent.push(m)};
 const context={parent,window:{},location:{origin},document:{body:{dataset:{scene:'camera'}},createElement:node,getElementById:id=>nodes[id]},Image:class{constructor(){this.style={}}},matchMedia:()=>({matches:true}),addEventListener:(t,fn)=>events[t]=fn,setTimeout:clock.setTimeout,clearTimeout:clock.clearTimeout};
 vm.runInNewContext(fs.readFileSync(path.join(root,'person-transition.js'),'utf8'),context);
 const departure=events.message({source:parent,origin,data:{type:'journey:depart'}});await settle();assert.equal(sent.length,0);
 if(cancel)await events.message({source:parent,origin,data:{type:'journey:activate'}});
 clock.run(800);await departure;clock.run(0);
 assert.equal(sent.filter(m=>m.type==='departed').length,cancel?0:1,cancel?'Reactivation cancels a late departure':'Stalled cutout image cannot trap Next');
}
(async()=>{
 const slow=await bridge(()=>new Promise(()=>{}));assert(!slow.sent.some(m=>m.type==='loaded'));
 slow.clock.run(600);await settle();assert.equal(slow.sent.filter(m=>m.type==='loaded').length,1,'Slow image has a bounded wait');
 const fast=await bridge(()=>Promise.resolve());assert(fast.sent.some(m=>m.type==='loaded'));assert.equal(fast.clock.pending.size,0,'Fast image does not incur the timeout');
 const broken=await bridge(()=>Promise.reject(Error('offline')));assert(broken.sent.some(m=>m.type==='loaded'),'Broken image does not block navigation');
 await cutout();await cutout({cancel:true});
 for(const file of fs.readdirSync(root).filter(x=>x.endsWith('.html'))){const html=fs.readFileSync(path.join(root,file),'utf8');for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){if(!m[1].includes('application/json'))new vm.Script(m[2],{filename:file});}}
 console.log('PASS: stalled/failed/fast image readiness, stalled cutout departure, cancellation, and inline-script syntax.');
})().catch(e=>{console.error(e);process.exitCode=1});
