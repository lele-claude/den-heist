const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:320,height:200}});p.on('console',m=>/GL Driver|Failed to load|sigma/.test(m.text())||console.log(m.text().slice(0,900)));p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));await p.goto('http://localhost:8123/game/index.html?lite');await p.waitForSelector('#boot.ready',{timeout:60000});await p.click('#goPC');
await p.evaluate(async()=>{const g=__g;g.renderer.setAnimationLoop(null);const run=(s,f)=>{for(let i=0;i<s*30;i++){g.step(1/30);if(f&&f())return i/30}return -1};const {Nav}=await import('./js/ai.js');
 // geometry: everything reachable
 for(const h of g.houses){const n=new Nav(h),bad=[];const near=(p,m,l)=>{const c=n.near(p.x,p.z);if(c<0){bad.push(l+' none');return}const q=n.pt(c),d=Math.hypot(q[0]-p.x,q[1]-p.z);if(d>m)bad.push(l+' '+d.toFixed(2))};h.loots.forEach((l,i)=>near(l.pos,.95,'loot'+i+l.kinds));h.hides.forEach((x,i)=>near(x.out,.35,'hide'+i+x.type));for(const k in h.anchors)near(h.anchors[k].pos,k==='bed'?1:.75,'anchor '+k);h.doors.forEach((d,i)=>near(d.pos,.2,'door'+i));for(const r of h.rooms)if(!n.path(h.porch.x,h.porch.z,(r.x0+r.x1)/2,(r.z0+r.z1)/2).length)bad.push('room '+r.type);console.log(h.who.id,'nav',n.open,bad.length?'BAD '+bad.join(', '):'ok')}
 // drive and stop
 g.van().cruise=0;const z0=g.van().z;g.keys.KeyW=true;run(3);g.keys.KeyW=false;run(3);console.log('drove',(z0-g.van().z).toFixed(1),'v',g.van().v);
 g.van().cruise=0;let loops=0;g.keys.KeyW=true;let pz=g.van().z;for(let i=0;i<30*40;i++){g.step(1/30);if(g.van().z>pz+50)loops++;pz=g.van().z}g.keys.KeyW=false;console.log('loops',loops,'x',g.van().x.toFixed(2));
 run(4);g.focus().act();console.log('left seat',g.P.st,g.P.pos.y.toFixed(2));
 // walk out of the back of the van
 g.P.yaw=Math.PI;g.keys.KeyW=true;run(2.6);g.keys.KeyW=false;console.log('walked out of van', (g.P.pos.z-g.van().z).toFixed(2),'y',g.P.pos.y.toFixed(2));g.P.yaw=0;g.keys.KeyW=true;run(3);g.keys.KeyW=false;console.log('walked back in: y',g.P.pos.y.toFixed(2));
 // full job at each house
 for(let i=0;i<8;i++){const h=g.houses[i];const fd=h.doors.findIndex(d=>d.kind==='front');g.send('open',i,fd);if(g.W.job!==i){console.log('could not start',i,g.W.job);continue}const q=g.W.q;const v0=g.W.m;g.tp(g.van().x,.35,g.van().z+1);for(let k=0;k<h.loots.length;k++)g.send('take',k);run(1.5);console.log(h.who.id,'quota',q,'house total',g.W.m-v0,'done',g.W.done,'jobs',g.W.jobs)}
 console.log('all cleaned, wallet',g.W.m,'cl',g.W.cl.length);
 for(let i=0;i<3;i++){g.send('buy');run(.2)}console.log('den tier',g.W.den,'wallet',g.W.m);
 // restart street, catch in each house: stand in front of the fox
 for(const i of [1,2,3,5]){g.W.done=1;g.send('open',i,0);const h=g.houses[i],b=g.brain();b.quiet=0;const f=b.pos.clone();g.P.st='free';g.tp(f.x+Math.sin(b.yaw)*1.4,.05,f.z+Math.cos(b.yaw)*1.4);let tied=run(20,()=>g.P.st==='tied');let jail=run(6,()=>g.P.st==='jail');let out=run(14,()=>g.P.st==='van'||g.P.st==='free');console.log(h.who.id,'tied after',tied,'jail after',jail,'released after',out,g.P.st,'van v',g.van().v)}
});await b.close()})()
