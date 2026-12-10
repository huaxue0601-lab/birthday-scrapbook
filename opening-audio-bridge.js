/* The embedded opening shares its parent's audio engine, synchronously in the gesture. */
(()=>{
 const visible=()=>!document.hidden&&!window.frameElement?.hidden;
 const engine=()=>parent.BirthdaySound;
 window.BirthdaySound={play:name=>{if(visible())engine()?.play(name)}};
 for(const type of ['pointerdown','touchend','click','keydown'])document.addEventListener(type,event=>{
  if(event.isTrusted&&visible())engine()?.unlock(true);
 },true);
})();
