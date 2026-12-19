const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const code=fs.readFileSync(path.join(__dirname,'..','action-sounds.js'),'utf8');
function fixture(){
 const elements=[],events={},timers=new Map(),requests=[];let serial=0,now=10000,ctx;
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}});
 const node=()=>({gain:param(),frequency:param(),playbackRate:param(),connect(){},disconnect(){},start(){},stop(){}});
 class Context{constructor(){ctx=this;this.state='suspended';this.currentTime=0;this.sampleRate=100;this.destination={}}resume(){this.state='running';return Promise.resolve()}createGain(){return node()}createBufferSource(){return node()}createOscillator(){return node()}createBiquadFilter(){return node()}createBuffer(){return {getChannelData:()=>new Float32Array(100),duration:1}}decodeAudioData(b,resolve){resolve({duration:1})}}
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.style={};this.dataset={};this.attributes={};this.events={};this.paused=true;this.plays=0;this.loads=0;this.error=null;this.reject=false;}
  setAttribute(k,v){this.attributes[k]=v}getAttribute(k){return this.attributes[k]??null}
  addEventListener(t,f){(this.events[t]??=[]).push(f)}fire(t){for(const f of this.events[t]||[])f()}
  play(){this.plays++;if(this.reject)return Promise.reject(Error('blocked'));this.paused=false;return Promise.resolve()}
  pause(){this.paused=true;this.fire('pause')}load(){this.loads++;this.error=null;}
 }
 const doc={hidden:false,readyState:'complete',body:{append:e=>elements.push(e)},createElement:t=>new Element(t),addEventListener(t,f){(events[t]??=[]).push(f)}};
 const context={document:doc,AudioContext:Context,navigator:{},location:{pathname:'/index.html'},localStorage:{getItem:()=>null,setItem(){}},Date:{now:()=>now},addEventListener(){},fetch:url=>{requests.push(url);return Promise.resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})},setTimeout(fn,ms){timers.set(++serial,{fn,ms});return serial},clearTimeout:id=>timers.delete(id),AbortController};
 context.window=context;context.parent=context;vm.runInNewContext(code,context);
 return {sound:context.BirthdaySound,elements,requests,timers,doc,get ctx(){return ctx},get button(){return elements.find(e=>e.id==='sound-toggle')},get music(){return elements.find(e=>e.id==='birthday-background-music')},get primer(){return elements.find(e=>e.id==='birthday-audio-route')},advance(ms){now+=ms},visibility(hidden){doc.hidden=hidden;for(const f of events.visibilitychange||[])f()},touch(type='touchend'){for(const f of this.button.events[type]||[])f({type,pointerType:'touch',cancelable:true,preventDefault(){}})}};
}
const settle=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
(async()=>{
 const a=fixture();assert.equal(a.elements.length,1,'No media element or audio download before a gesture');assert.equal(a.requests.length,0);
 a.sound.prioritizeScene(true);a.touch('pointerup');a.touch();a.button.onclick({detail:1});await settle();
 assert.equal(a.button.dataset.tapCount,'1','Pointer/touch/compatibility click toggle exactly once');
 assert.equal(a.primer.plays,1,'Native playback route starts inside the gesture');assert.equal(a.music.plays,1,'Music starts without waiting for scene image load');
 assert.equal(a.music.preload,'none');assert.equal(a.button.dataset.musicState,'loading');assert(a.button.textContent.includes('加载中'),'Loading is never mislabeled as playing');
 a.music.fire('playing');assert.equal(a.button.dataset.musicState,'playing');assert(a.button.textContent.includes('已开'));
 a.sound.prioritizeScene(true);assert.equal(a.music.paused,false,'Navigation does not interrupt music');
 a.advance(1000);a.touch();assert.equal(a.button.dataset.audioState,'muted');assert(a.music.paused&&a.primer.paused,'Mute stops both media routes');
 a.advance(1000);a.touch();await settle();a.music.fire('playing');assert.equal(a.button.dataset.musicState,'playing');
 a.visibility(true);assert(a.music.paused&&a.primer.paused);a.visibility(false);await settle();a.music.fire('playing');assert.equal(a.button.dataset.musicState,'playing');
 const b=fixture();b.button.onclick({detail:0});await settle();b.music.error={code:2};b.music.fire('error');assert.equal(b.button.dataset.musicState,'blocked');
 b.button.onclick({detail:0});await settle();assert.equal(b.music.loads,1,'Retry reloads failed media instead of toggling sound off');b.music.fire('playing');assert.equal(b.button.dataset.musicState,'playing');
 const c=fixture();c.button.onclick({detail:0});c.visibility(true);c.music.fire('playing');assert(c.music.paused,'Late playback event cannot restart a hidden page');
 const d=fixture();d.sound.prepareMusic();
 assert.equal(d.music.preload,'auto','Opening prepares the soundtrack before interaction');
 assert.equal(d.music.plays,0,'Preparing never autoplays');assert.equal(d.ctx,undefined,'Preparing does not create an audio context');
 assert.equal(d.music.loads,1);d.sound.prepareMusic();assert.equal(d.music.loads,1,'Preparation is idempotent');
 d.touch();await settle();assert.equal(d.music.plays,1,'Gesture reuses the prepared player');
 d.sound.warm('map');await settle();assert.equal(d.requests.length,0,'Recorded foley does not compete with a waiting soundtrack');
 d.music.fire('playing');d.sound.warm('gift');await settle();assert(d.requests.length>0,'Foley resumes after the music starts');
 console.log('PASS: zero startup audio downloads, direct mobile touch, no double-toggle, real media states, navigation continuity, mute/resume, backgrounding, and failed-load retry.');
})().catch(e=>{console.error(e);process.exitCode=1});
