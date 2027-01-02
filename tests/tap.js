// Android の Chrome がタップした場所に付ける青い色（タップの目印）が出ないか、すべての部品の設定を調べる
// 使い方：PORT=9000 node tap.js
(async()=>{const {b,g}=await require('./lib').open({viewport:{width:390,height:700},hasTouch:true,isMobile:true});await g.goto('http://localhost:'+process.env.PORT);await g.waitForFunction(()=>window.katappo,null,{timeout:40000});await g.evaluate(()=>katappo.quality(0));
// さわれる部品すべてで、色が透明になっているか
const bad=await g.evaluate(()=>[...document.querySelectorAll('html,body,body *')].filter(e=>!/, 0\)$/.test(getComputedStyle(e).webkitTapHighlightColor)).map(e=>e.tagName+(e.id?'#'+e.id:'')));
console.log(bad.length?`青く光る部品 ${bad.length}こ：`+bad.slice(0,8).join(' '):'よし（光る部品なし）');
await b.close();process.exit(bad.length?1:0)})().catch(e=>{console.log(e);process.exit(1)})
