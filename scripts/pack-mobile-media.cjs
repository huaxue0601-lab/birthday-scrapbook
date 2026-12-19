/* Run with Node + sharp. Packs small scene media into each static HTML document. */
const fs=require('fs'),path=require('path'),sharp=require('sharp'),zlib=require('zlib');
const root=path.resolve(__dirname,'..'),cache=new Map(),report=[];
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
(async()=>{
 for(const group of ['film','bangkok'])for(const n of ['01','02','03']){
  const input=path.join(root,`asset-personal-memories-${group}-${n}.webp`),out=path.join(root,`asset-photo-${group}-${n}-preview.webp`);
  await sharp(input).resize({width:800,height:800,fit:'inside',withoutEnlargement:true}).webp({quality:68,effort:6}).toFile(out);
 }
 async function packed(file){
  if(cache.has(file))return cache.get(file);
  const input=path.join(root,file),original=fs.readFileSync(input);let data=original,mime=file.endsWith('.svg')?'image/svg+xml':'image/webp';
  if(!file.endsWith('.svg')&&!file.startsWith('asset-photo-')){
   let width=600,height=700;
   if(/heart-|lever|reel-paper|ticket-0/.test(file)){width=360;height=450;}
   if(/crop|thumb/.test(file)){width=440;height=550;}
   if(/hat|dadd633|0061b84/.test(file)){width=220;height=320;}
   if(/19598a5/.test(file)){width=400;height=400;}
   if(/scratch-card/.test(file)){width=530;height=830;}
   data=await sharp(original).resize({width,height,fit:'inside',withoutEnlargement:true}).webp({quality:67,alphaQuality:80,effort:6}).toBuffer();
   if(file.endsWith('.webp')&&original.length<data.length)data=original;
  }
  const url=`data:${mime};base64,${data.toString('base64')}`;cache.set(file,url);return url;
 }
 for(const filename of fs.readdirSync(root).filter(x=>x.endsWith('.html')&&!['index.html','opening-lite.html'].includes(x))){
  const filepath=path.join(root,filename);let html=fs.readFileSync(filepath,'utf8');const before=zlib.gzipSync(html).length;
  const files=new Set([...html.matchAll(/asset-[\w.-]+\.(?:webp|png|svg)/g)].map(m=>m[0]));let savedRequests=0,mediaBytes=0;
  for(const file of files){
   // Full-resolution photographs stay on demand behind the zoom control.
   if(/^asset-personal-memories-(film|bangkok)-0[123]\.webp$/.test(file))continue;
   if(!fs.existsSync(path.join(root,file)))throw Error('Missing asset '+file);
   const data=await packed(file);
   html=html.replace(new RegExp(escape(file)+'(?:\\?v=[a-zA-Z0-9-]+)?','g'),()=>data);savedRequests++;mediaBytes+=Math.round(data.split(',')[1].length*.75);
  }
  // Two font files otherwise compete with music and visible images (145 KB).
  html=html.replace(/@font-face\s*\{[^}]*\}/g,'');
  html=html.replace(/<img\b[^>]*>/g,tag=>tag.replace(/loading="lazy"/g,'loading="eager"'));
  html=html.replace(/<style id="fast-mobile-style">[\s\S]*?<\/style>/g,'');
  html=html.replace('</head>',`<style id="fast-mobile-style">${fs.readFileSync(path.join(root,'fast-mobile.css'),'utf8')}</style></head>`);
  fs.writeFileSync(filepath,html);report.push({page:filename,beforeGzip:before,afterGzip:zlib.gzipSync(html).length,eliminatedImageRequests:savedRequests,packedMediaBytes:mediaBytes});
 }
 fs.writeFileSync(path.join(root,'..','packed-media-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
})();
