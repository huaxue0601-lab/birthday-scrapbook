const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
class Element {
 constructor(){this.events={};this.attrs={};this.style={};this.hidden=false;this.disabled=false;this.open=false;this.textContent='';this.classes=new Set();this.classList={add:(...xs)=>xs.forEach(x=>this.classes.add(x)),remove:(...xs)=>xs.forEach(x=>this.classes.delete(x)),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x),contains:x=>this.classes.has(x)};}
 addEventListener(type,handler){this.events[type]=handler;}
 setAttribute(k,v){this.attrs[k]=v;}
 focus(){}
 animate(){return {finished:Promise.resolve(),cancel(){}};}
 getBoundingClientRect(){return {left:0,top:0,width:100,height:60};}
 hasPointerCapture(id){return this.pointer===id;}
 setPointerCapture(id){this.pointer=id;}
 releasePointerCapture(){this.pointer=null;}
 showModal(){this.open=true;}
 close(){this.open=false;}
}
const selectors=['.slot-machine','.slot-lever','#reset-slot','#continue-slot','.slot-message','#slot-status','.slot-mouth','.slot-close'];
const nodes=new Map(selectors.map(k=>[k,new Element()]));
const tickets=Array.from({length:3},()=>{const el=new Element();el.attrs['aria-hidden']='true';const copy=new Element();el.querySelector=()=>copy;return el;});
const tracks=Array.from({length:3},()=>new Element());const dialog=new Element();
dialog.querySelector=s=>nodes.get(s);dialog.querySelectorAll=s=>s==='.slot-ticket'?tickets:tracks;
const events={},windowEvents={},dispatches=[],sounds=[];
const document={body:{hasAttribute:()=>true,append(){}},createElement:()=>dialog,addEventListener:(type,fn)=>events[type]=fn,dispatchEvent:e=>dispatches.push(e.type)};
const math=Object.create(Math);let random=.5;math.random=()=>random;
const ctx={document,Math:math,matchMedia:()=>({matches:!process.argv.includes("--animated"),addEventListener(){}}),addEventListener:(t,f)=>windowEvents[t]=f,BirthdaySound:{play:n=>sounds.push(n),end:n=>sounds.push('end:'+n),stop:()=>sounds.push('stop')},Event:class{constructor(type){this.type=type;}},location:{},parent:{},window:{}};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'..','slot-preview.js'),'utf8'),ctx);
const tick=async()=>{for(let i=0;i<35;i++)await Promise.resolve();};
const visible=()=>tickets.filter(t=>t.attrs['aria-hidden']==='false');
const pulls=()=>sounds.filter(s=>s==='voucher').length;
const click=()=>{const lever=nodes.get('.slot-lever');if(!lever.disabled)lever.events.click();};
const dragLever=()=>{const lever=nodes.get('.slot-lever');assert.equal(lever.disabled,false);nodes.get('.slot-machine').clientHeight=320;lever.events.pointerdown({button:0,pointerId:1,clientY:0});lever.events.pointermove({pointerId:1,clientY:80});lever.events.pointerup({pointerId:1,clientY:80});click();};
(async()=>{
 assert.equal(dialog.open,true);assert.equal(visible().length,0);
 click();dialog.events.cancel({preventDefault(){}});await tick();
 assert.equal(sounds.includes('reels'),false,'Cancelled lever must not start reels');
 assert.equal(pulls(),0,'Closing an unfinished spin awards nothing');assert.equal(visible().length,0);
 events['slot:open']();
 for(let n=1;n<=5;n++){
  const prior=pulls(),soundStart=sounds.length;
  assert.equal(nodes.get('.slot-lever').disabled,false,'Lever must accept another pull after a prize');
  if(n===5){nodes.get('#reset-slot').events.click();nodes.get('#reset-slot').events.click();}
  else if(n===3||n===4)dragLever();else click();
  click();click();await tick();
  const cues=sounds.slice(soundStart);
  assert(cues.indexOf('slot')<cues.indexOf('voucher'));
  assert(cues.indexOf('end:reels')<cues.indexOf('voucher'));
  assert(cues.indexOf('voucher')<cues.indexOf('win'));
  assert.equal(cues.filter(x=>x==='reelstop').length,3);
  assert.equal(cues.includes('reels'),process.argv.includes('--animated'));
  assert.equal(pulls()-prior,1,'One ticket animation per pull, even with repeated clicks');
  assert.equal(visible().length,Math.min(n,3),'Earlier tickets remain; first three pulls reveal distinct tickets');
  assert.equal(tickets.filter(t=>t.classes.has('is-latest')).length,1);
  assert.equal(nodes.get('.slot-lever').disabled,false,'Finished spin must unlock the lever');
  assert.equal(nodes.get('#reset-slot').hidden,false);
  assert.equal(nodes.get('#continue-slot').hidden,false);
  assert.equal(nodes.get('.slot-message').textContent,['奶茶一杯','小蛋糕一份','心选大餐一顿'][(n-1)%3],'Rewards follow the requested sequence, including replay');
  random=(random+.23)%1;
 }
 click();document.hidden=true;events.visibilitychange();await tick();
 assert.equal(nodes.get('.slot-lever').disabled,false,'Backgrounding unlocks the lever');
 assert.equal(pulls(),5,'Backgrounding cancels unfinished rewards');
 document.hidden=false;
 assert.equal(dispatches.filter(t=>t==='scene:complete').length,5);
 assert.equal(visible().length,3);nodes.get('#continue-slot').events.click();
 assert.equal(dialog.open,false);assert(dispatches.includes('scene:next'));
 console.log('PASS: repeated lever clicks and drags, lever unlocking, busy/replay guards, one ticket per spin, collection retention, cancel and continuation.');
})().catch(e=>{console.error(e);process.exit(1)});
