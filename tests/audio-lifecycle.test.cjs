const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const nodes=[],events={},requests=[];let clock=0;
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}});
function node(){const n={gain:param(),frequency:param(),playbackRate:param(),connect(){},disconnect(){},start(){this.started=true},stop(){this.stopped=true}};nodes.push(n);return n;}
class AudioContext {
 constructor(){this.state='running';this.sampleRate=100;this.destination={};}
 get currentTime(){return clock;}
 createGain(){return node()};createBufferSource(){return node()};createOscillator(){return node()};createBiquadFilter(){return node()};
 createBuffer(){return {duration:1,getChannelData:()=>new Float32Array(100)}};
 decodeAudioData(bytes,resolve){resolve({duration:.5})};
}
const document={hidden:false,readyState:'loading',addEventListener:(t,f)=>{(events[t]??=[]).push(f)}};
const context={document,AudioContext,navigator:{},location:{pathname:'/slot-preview.html'},localStorage:{getItem:()=>null},addEventListener(){},fetch:url=>new Promise(resolve=>requests.push({url,resolve})),setTimeout:()=>1,clearTimeout(){},AbortController,Date,console};
context.window=context;context.parent=context;vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'..','action-sounds.js'),'utf8'),context);
const sound=context.BirthdaySound,tick=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
(async()=>{
 sound.unlock();sound.play('slot');assert(!nodes.some(n=>n.loop&&n.started&&!n.stopped),'Lever does not start the reel loop');
 clock++;sound.play('reels');assert(nodes.some(n=>n.loop&&n.started&&!n.stopped),'Uncached reels have immediate fallback');
 sound.end('reels');assert(!nodes.some(n=>n.loop&&n.started&&!n.stopped),'Stopping cancels fallback');
 await tick();for(let i=0;i<4;i++){for(const r of requests.splice(0))r.resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});await tick();}
 assert(!nodes.some(n=>n.loop&&n.started&&!n.stopped),'A late recording cannot restart an ended loop');
 clock++;sound.play('reels');assert(nodes.some(n=>n.loop&&n.started&&!n.stopped),'Cached reels start');
 sound.stop();assert(!nodes.some(n=>n.started&&!n.stopped),'All effect sources stop on cancellation');
 clock++;sound.play('reels');document.hidden=true;for(const fn of events.visibilitychange||[])fn();assert(!nodes.some(n=>n.started&&!n.stopped),'Backgrounding stops effects');
 console.log('PASS: lever/reel separation, uncached fallback, late download cancellation, cached replay and background stop.');
})().catch(e=>{console.error(e);process.exitCode=1});
