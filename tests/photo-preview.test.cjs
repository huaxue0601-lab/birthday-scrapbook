const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const elements=new Map(),loads=[];
function element(){const classes=new Set();return {events:{},setAttribute(){},classList:{remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle(k){if(classes.has(k)){classes.delete(k);return false}classes.add(k);return true}},addEventListener(t,fn){this.events[t]=fn},focus(){},showModal(){this.open=true},close(){this.open=false;this.events.close?.()},querySelector(s){return elements.get(s)}};}
for(const name of ['img','.memory-viewer-scroll','.viewer-zoom','.viewer-close'])elements.set(name,element());
const dialog=element(),context={window:{},document:{createElement:()=>dialog,body:{append(){}},activeElement:{focus(){}}},Image:class{constructor(){loads.push(this)}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','photo-viewer.js'),'utf8'),context);
const open=context.window.openMemoryPhoto,img=elements.get('img'),zoom=elements.get('.viewer-zoom');
open('original-1.webp','01','data:image/webp;base64,preview1');
assert.equal(img.src,'data:image/webp;base64,preview1');assert.equal(loads.length,0,'Opening a photo never downloads its large original');
zoom.events.click();assert.equal(loads[0].src,'original-1.webp');assert.equal(img.src,'data:image/webp;base64,preview1','Preview remains while the original stalls');
open('original-2.webp','02','data:image/webp;base64,preview2');loads[0].onload();assert.equal(img.src,'data:image/webp;base64,preview2','Late prior photo cannot overwrite the current one');
zoom.events.click();loads[1].onload();assert.equal(img.src,'original-2.webp');
zoom.events.click();assert.equal(img.src,'data:image/webp;base64,preview2');
zoom.events.click();dialog.close();loads[2].onload();assert.equal(img.src,'data:image/webp;base64,preview2','Closing cancels a pending replacement');
for(const name of ['camera','film','map','gift','slot','scratch']){
 const html=fs.readFileSync(path.join(__dirname,'..',name+'-preview.html'),'utf8');
 assert(!/@font-face/.test(html),name+' uses local fonts');
 assert(!/url\(['"]?asset-/.test(html),name+' CSS cannot trigger an image download');
 assert(!/<img\b[^>]*src="asset-/.test(html),name+' visible images are available with the document');
}
console.log('PASS: instant photo preview, zoom-only originals, delayed-load cancellation, and no secondary image/font requests in key scenes.');
