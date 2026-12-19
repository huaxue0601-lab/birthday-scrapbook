(() => {
 const scenes=[
  {file:'opening-preview.html',title:'拆开礼物'},
  {file:'birthday-preview.html',title:'26 岁生日快乐'},
  {file:'camera-preview.html',title:'留住这一刻'},
  {file:'toast-preview.html',title:'生日快乐'},
  {file:'film-preview.html',title:'我们的胶卷'},
  {file:'map-preview.html',title:'去曼谷见你',nextLabel:'看看小时候的我们 →'},
  {file:'childhood-preview.html',title:'小时候的我们',nextLabel:'拼祝福蛋糕 →'},
  {file:'wish-preview.html',title:'把祝福拼成蛋糕'},
  {file:'gift-preview.html',version:'gifts-20261216',title:'最后的小纸条'}
 ];
 const host=document.getElementById('journey'),previous=document.getElementById('journey-previous'),next=document.getElementById('journey-next'),status=document.getElementById('journey-status'),loading=document.getElementById('journey-loading'),retry=document.getElementById('journey-retry'),loadingCopy=document.getElementById('journey-loading-copy');
 const records=new Map();let current=-1,navigation=0,departing=false,person=null,pendingIndex=null,prepareTimer=0;
 const startupRetry=document.getElementById('startup-retry');if(startupRetry)startupRetry.hidden=true;
 function record(index,attempt=0){
  if(records.has(index))return records.get(index);
  const frame=document.createElement('iframe');frame.className='journey-frame';frame.title=scenes[index].title;frame.hidden=true;frame.inert=true;
  const item={frame,attempt,ready:scenes[index].file==='film-preview.html',modal:false,advanced:false};
  item.resourcesLoaded=new Promise(resolve=>frame.addEventListener('load',()=>{
   resolve(); // A network-error document can also fire load; wait for the scene handshake.
  },{once:true}));
  item.loaded=new Promise(resolve=>{item.resolveLoaded=resolve;});records.set(index,item);const embedded=index===0?document.getElementById('opening-document')?.textContent:null;
  const version=scenes[index].file==='film-preview.html'?'film-20261219c':'media-20261219b';
  const url=scenes[index].file+'?v='+version+(attempt?'&retry='+Date.now():'');
  if(embedded){try{frame.srcdoc=JSON.parse(embedded);}catch{frame.src=url;}}else frame.src=url;host.append(frame);return item;
 }
 // Normally prepare one chapter ahead. The short toast needs a special runway:
 // once it is ready during the camera chapter, prepare the film as well.
 function prepareFilm(){
  if(document.hidden||pendingIndex!==null||current!==2&&current!==3)return;
  const toast=records.get(3);if(!toast)return;
  toast.loaded.then(()=>{
   if(!document.hidden&&pendingIndex===null&&(current===2||current===3))record(4);
  });
 }
 // Hidden pages cannot cascade through the rest of the story.
 function prepareNext(){
  clearTimeout(prepareTimer);
  const index=current,token=navigation;
  prepareFilm();
  if(index<0||index+1>=scenes.length||records.has(index+1))return;
  // An optional slow image must not postpone the next chapter indefinitely.
  records.get(index).loaded.then(()=>{
   if(token!==navigation||index!==current||document.hidden)return;
   prepareTimer=setTimeout(()=>{
   if(token!==navigation||index!==current||pendingIndex!==null||document.hidden)return;
   record(index+1);prepareFilm();
   },350);
  });
 }
 function navigationState(){
  const item=records.get(current);if(!item)return;
  previous.hidden=current<=0||item.modal;next.hidden=!item.ready||current===0||item.modal;
  next.textContent=current===scenes.length-1?'回到开场 ↻':scenes[current].file==='film-preview.html'?'去曼谷见你 →':scenes[current].nextLabel||'继续 →';document.body.classList.toggle('toast-scene',scenes[current].file==='toast-preview.html');
 }
 async function show(index,attempt=0){
  if(index<0||index>=scenes.length)return;
  if(index===0&&records.get(0)?.ready){records.get(0).frame.remove();records.delete(0);}
  clearTimeout(prepareTimer);
  globalThis.BirthdaySound?.prioritizeScene?.(true);
  const token=++navigation,item=record(index,attempt);pendingIndex=index;previous.disabled=current<0;next.disabled=true;
  loading.hidden=false;retry.hidden=true;loadingCopy.textContent='正在翻开下一页……';
  // DOM readiness is enough: hidden dialogs may still be downloading large artwork.
  const delayed=setTimeout(()=>{
   if(token!==navigation)return;
   if(item.attempt===0){
    item.frame.remove();records.delete(index);show(index,1);return;
   }
   loadingCopy.textContent='这一页暂时没连上，点一下重新打开。';retry.hidden=false;previous.disabled=current<0;
  },12000);
  await item.loaded;clearTimeout(delayed);if(token!==navigation)return;
  globalThis.BirthdaySound?.prioritizeScene?.(false);
  globalThis.BirthdaySound?.stop();loading.hidden=true;pendingIndex=null;
  for(const [key,other] of records){other.frame.hidden=key!==index;other.frame.inert=key!==index;}
  current=index;previous.disabled=next.disabled=false;navigationState();status.textContent=scenes[index].title;
  if(index===0)globalThis.BirthdaySound?.prepareMusic?.();
  if(scenes[index].file==='toast-preview.html'&&person)item.frame.contentWindow.postMessage({type:'journey:person',person},location.origin);
  item.frame.contentWindow.postMessage({type:'journey:activate'},location.origin);
  prepareNext();
  if(index>0)document.documentElement?.classList.add('journey-started');
 }
 addEventListener('message',event=>{
  if(event.origin!==location.origin||!event.data||event.data.channel!=='birthday-journey')return;
  const entry=[...records].find(([,item])=>item.frame.contentWindow===event.source);if(!entry)return;
  const [index,item]=entry;
  if(event.data.type==='loaded'){item.resolveLoaded();return;}
  // Begin the next page only after the visitor deliberately tears the gift.
  if(event.data.type==='prepare-next'){
   if(index===0&&current===0&&pendingIndex===null)record(1);
   return;
  }
  if(event.data.type==='next'){if(index===current&&item.ready&&!item.modal&&pendingIndex===null)show(current+1);return;}
  if(event.data.type==='complete'){
   item.ready=true;
   // A developed photo is an intentional milestone. Prepare its cake scene
   // while accessories are chosen, without waiting for hidden accessory images.
   if(index===current&&scenes[index].file==='camera-preview.html'){
    item.loaded.then(()=>{if(current===index){record(index+1);prepareFilm();}});
   }
   if(index===0&&current===0&&!item.advanced){item.advanced=true;show(1);return;}
  }else if(event.data.type==='modal')item.modal=Boolean(event.data.open);
  else if(event.data.type==='departed'&&index===current&&departing){departing=false;person=event.data.person;show(current+1);return;}
  if(index===current)navigationState();
 });
 retry.addEventListener('click',()=>{if(pendingIndex===null)return;const index=pendingIndex;records.get(index)?.frame.remove();records.delete(index);show(index,1);});
 previous.addEventListener('click',()=>show(pendingIndex!==null?current:current-1));
 next.addEventListener('click',()=>{
  if(departing)return;
  if(scenes[current].file==='camera-preview.html'){
   departing=true;previous.disabled=next.disabled=true;
   record(current+1); // Also overlap download with the two-second cutout exit.
   records.get(current).frame.contentWindow.postMessage({type:'journey:depart'},location.origin);return;
  }
  if(current===scenes.length-1){const opening=records.get(0);opening?.frame.remove();records.delete(0);show(0);}
  else show(current+1);
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)prepareNext()});
 show(0);
})();
