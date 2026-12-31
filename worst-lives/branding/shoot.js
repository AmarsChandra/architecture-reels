const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:800},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
for (const v of ['a','b','c']) { await p.goto('file://'+__dirname+'/pfp.html?v='+v); await p.waitForFunction(()=>window.READY); await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:__dirname+`/pfp_${v}_1600.png`}); }
await b.close();})();
