const {chromium}=require('playwright');const o='/tmp/';(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:960,height:600}});p.on('console',m=>/GL Driver|Failed to load/.test(m.text())||console.log(m.text().slice(0,600)));p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));await p.goto('http://localhost:8123/game/index.html');const t=Date.now();await p.waitForSelector('#boot.ready',{timeout:90000});console.log('boot',Date.now()-t);await p.waitForTimeout(1500);await p.screenshot({path:o+'g0.png'});await p.click('#goPC');await p.evaluate('__g.renderer.setAnimationLoop(null)');
const S=async(n,name)=>{await p.evaluate(`(()=>{for(let i=0;i<${n};i++)__g.step(1/30);__g.renderer.render(__g.scene,__g.camera)})()`);if(name)await p.screenshot({path:o+name})};
await S(60,'g1.png');
await p.evaluate(`__g.van().cruise=0;__g.van().v=0;__g.P.st='free';__g.tp(__g.van().x,.35,__g.van().z-.2,Math.PI);__g.P.pitch=-.1`);await S(5,'g2.png');
await p.evaluate(`__g.P.st='pc'`);await S(30,'g3.png');
await p.evaluate(`__g.P.st='free';__g.van().z=-9;__g.van().sync();__g.tp(-5.2,.05,-9,1.2)`);await S(10,'g4.png');
console.log(await p.evaluate(`JSON.stringify([__g.renderer.info.render.triangles,__g.renderer.info.render.calls])`));await b.close()})()
