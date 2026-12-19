(() => {
 if(parent===window)return;
 document.documentElement.classList.add('in-journey');
 const trustedOrigin=location.protocol==='about:'?parent.location.origin:location.origin;
 const send=(type,extra={})=>parent.postMessage({channel:'birthday-journey',type,...extra},trustedOrigin);
 const modal=()=>send('modal',{open:Boolean(document.querySelector('dialog[open]'))});
 document.addEventListener('scene:complete',()=>send('complete'));
 document.addEventListener('scene:next',()=>{modal();send('next');});
 addEventListener('message',event=>{
  if(event.origin!==trustedOrigin||event.source!==parent||event.data?.type!=='journey:activate')return;
  modal();
  const root=document.querySelector('dialog[open]')||document.body;
  root.tabIndex=-1;root.focus({preventScroll:true});
 });
 modal();
 async function ready(){
  if(document.body)new MutationObserver(modal).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  // Give the cake a brief chance to decode, but a stalled request must never
  // trap the visitor behind the full-screen loading overlay.
  const critical=[...document.querySelectorAll('img[data-scene-critical]')];
  if(critical.length){
   let timer;
   await Promise.race([
    Promise.all(critical.map(img=>img.decode?img.decode().catch(()=>{}):Promise.resolve())),
    new Promise(resolve=>{timer=setTimeout(resolve,600);})
   ]);
   clearTimeout(timer);
  }
  send('loaded');
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
