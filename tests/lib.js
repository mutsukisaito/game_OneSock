const http=require('http'),fs=require('fs'),p=require('path');
const SITE=process.env.SITE||__dirname+'/../site',SP=__dirname+'/none';
const T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png'};
const srv=http.createServer((q,r)=>{let u=decodeURI(q.url.split('?')[0]);if(u=='/')u='/index.html';for(const d of [SITE,SP]){const f=p.join(d,u);if(fs.existsSync(f)){r.writeHead(200,{'content-type':T[p.extname(f)]||'text/plain'});return r.end(fs.readFileSync(f))}}r.writeHead(404);r.end()}).listen(+process.env.PORT||8123);
exports.open=async(o={})=>{const {chromium}=require('playwright');const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:1100,height:680},ignoreHTTPSErrors:false,...o});if(!o.fresh)await c.addInitScript(()=>{if(!localStorage.getItem('katappo-save'))localStorage.setItem('katappo-save','{"last":0,"clear":[0,1,2,3,4]}')});const g=await c.newPage();
await g.route('**/cdn.jsdelivr.net/**',r=>{const f=r.request().url().replace(/.*three@[\d.]+/,require('path').join(__dirname,'../node_modules/three'));r.fulfill({path:f,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})});
g.on('pageerror',e=>console.log('PAGEERR',e.message));g.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver/.test(m.text()))console.log(m.type(),m.text().slice(0,400))});
return {b,g}};
