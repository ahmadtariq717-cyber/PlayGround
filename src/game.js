const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),map=document.getElementById('map'),mctx=map.getContext('2d');
let W,H,DPR=1;function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const keys={},touch={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE') interact()});addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-key]').forEach(b=>{const c=b.dataset.key;for(const ev of ['pointerdown','pointerenter'])b.addEventListener(ev,e=>{if(ev==='pointerenter'&&!e.buttons)return;touch[c]=true;e.prevent;});for(const ev of ['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>touch[c]=false);b.addEventListener('pointerdown',()=>{if(c==='KeyE')interact()})});
const WORLD=4200,road=220,block=520;const rand=(a,b)=>a+Math.random()*(b-a);const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cars=[];for(let i=0;i<35;i++){let vertical=Math.random()<.5,axis=vertical? (Math.floor(rand(1,7))*520+260):(Math.floor(rand(1,7))*520+260);cars.push({x:vertical?axis:rand(0,WORLD),y:vertical?rand(0,WORLD):axis,v:rand(35,75),vertical,dir:Math.random()<.5?-1:1,color:['#d84b42','#e3b64b','#3b89bf','#e4e1d8','#34383d'][i%5],cop:i<3})}
const player={x:2100,y:2100,a:0,v:0,inCar:false,car:null,hp:100,money:12450};
const npc=[];for(let i=0;i<18;i++)npc.push({x:rand(300,3900),y:rand(300,3900),a:rand(0,7),wait:rand(0,3)});
let mission=0,wanted=0,wantedT=0,shake=0,cinema=0,particles=[];
const targets=[{x:950,y:950},{x:3250,y:1250},{x:1300,y:3450},{x:3500,y:3450}];
function held(c){return keys[c]||touch[c]}
function interact(){if(player.inCar){player.inCar=false;player.v=0;player.x+=Math.cos(player.a+1.57)*45;player.y+=Math.sin(player.a+1.57)*45;toast('EXIT VEHICLE')}else{let c=cars.find(x=>Math.hypot(x.x-player.x,x.y-player.y)<75&&!x.cop);if(c){player.inCar=true;player.car=c;toast('VEHICLE ACQUIRED')}}}
function toast(s){let t=document.getElementById('toast');t.textContent=s;t.classList.add('show');clearTimeout(t.timer);t.timer=setTimeout(()=>t.classList.remove('show'),1800)}
function update(dt){
 dt=Math.min(dt,.033);const oldx=player.x,oldy=player.y;
 if(player.inCar){let c=player.car,acc=held('KeyW')?280:held('KeyS')?-170:0;if(wanted>0&&c.cop){};c.v+=acc*dt;c.v*=Math.pow(.985,dt*60);c.v=clamp(c.v,-90,330);if(held('KeyA'))c.v!==0&&(c.dir*=1);c.x+=Math.sin(c.v&&c.v>0?c.v:0)*0; // update handled in traffic loop below
 player.a+=((held('KeyA')?-1:0)+(held('KeyD')?1:0))*dt*(1.7*(clamp(Math.abs(c.v)/160,.25,1)))*(c.v>=0?1:-1);player.v=c.v;if(held('Space') ) player.v*=.94;
 c.x+=Math.cos(player.a)*c.v*dt;c.y+=Math.sin(player.a)*c.v*dt;c.x=clamp(c.x,20,WORLD-20);c.y=clamp(c.y,20,WORLD-20);player.x=c.x;player.y=c.y;if(wanted>0)c.cop=true;
 }else{let dx=(held('KeyD')?1:0)-(held('KeyA')?1:0),dy=(held('KeyS')?1:0)-(held('KeyW')?1:0);let len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;if(dx||dy){player.a=Math.atan2(dy,dx);player.v=150}else player.v*=.9;player.x+=dx*player.v*dt;player.y+=dy*player.v*dt;player.x=clamp(player.x,20,WORLD-20);player.y=clamp(player.y,20,WORLD-20)}
 for(const c of cars){if(player.inCar&&c===player.car)continue;if(!c.vertical){c.x+=c.dir*c.v*dt;if(c.x<-100)c.x=WORLD+100;if(c.x>WORLD+100)c.x=-100}else{c.y+=c.dir*c.v*dt;if(c.y<-100)c.y=WORLD+100;if(c.y>WORLD+100)c.y=-100;if(c.cop&&wanted>0){let dx=player.x-c.x,dy=player.y-c.y,l=Math.hypot(dx,dy)||1;c.x+=dx/l*c.v*.55*dt;c.y+=dy/l*c.v*.55*dt}}}
 for(const n of npc){n.wait-=dt;if(n.wait<0){n.a+=rand(-1,1)*dt;n.x+=Math.cos(n.a)*18*dt;n.y+=Math.sin(n.a)*18*dt;n.wait=rand(.5,2)}}
 if(player.inCar){for(const c of cars){if(c!==player.car&&Math.hypot(c.x-player.x,c.y-player.y)<45){wanted=Math.max(wanted,1);wantedT=12;shake=8;player.car.v*=.45}}}
 if(wanted>0){wantedT-=dt;if(wantedT<=0){wanted--;wantedT=10}} if(wanted===0)wantedT=0;
 const tar=targets[mission];if(tar&&Math.hypot(player.x-tar.x,player.y-tar.y)<90&&mission<targets.length){let arrived=mission===0;if(arrived||mission>0){completeMission()}}
 for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.life<=0)particles.splice(i,i,1)}shake*=.85;
}
function completeMission(){if(cinema)return;mission++;player.money+=4000;cinema=2.8;wanted=0;document.getElementById('cinema').classList.add('show');document.getElementById('cinemaTitle').textContent=['THE FIRST RUN','DOCKSIDE DEAL','HIGHWAY HEAT','THE FINAL SCORE'][mission-1]||'THE FINAL SCORE';document.getElementById('cinemaSub').textContent='$4,000 — Respect +10';document.getElementById('cash').textContent='$ '+player.money.toLocaleString();if(mission>=targets.length){document.getElementById('mTitle').textContent='DISTRICT LEGEND';document.getElementById('mText').textContent='Story complete. Free roam the city.'}else{document.getElementById('mTitle').textContent=['DOCKSIDE DEAL','HIGHWAY HEAT','THE FINAL SCORE'][mission-1];document.getElementById('mText').textContent=['Meet the contact at the east docks.','Lose the police and reach the freeway exit.','Return to the neon penthouse.'][mission-1]}}
function draw(){let camx=clamp(player.x-W/2,0,WORLD-W),camy=clamp(player.y-H/2,0,WORLD-H);if(W>WORLD)camx=-(W-WORLD)/2;if(H>WORLD)camy=-(H-WORLD)/2;ctx.save();if(shake)ctx.translate(rand(-shake,shake),rand(-shake,shake));
 // sky / world
 ctx.fillStyle='#77a98a';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(-camx,-camy);
 ctx.fillStyle='#b09d78';ctx.fillRect(0,0,WORLD,WORLD);
 // district blocks and roads
 for(let x=260;x<WORLD;x+=520){ctx.fillStyle='#20292d';ctx.fillRect(x-110,-20,220,WORLD+40)}for(let y=260;y<WORLD;y+=520){ctx.fillStyle='#20292d';ctx.fillRect(-20,y-110,WORLD+40,220)}
 ctx.strokeStyle='#c7b58d';ctx.lineWidth=3;ctx.setLineDash([22,28]);for(let x=260;x<WORLD;x+=520){ctx.beginPath();ctx.moveTo(x,-20);ctx.lineTo(x,WORLD+20);ctx.stroke()}for(let y=260;y<WORLD;y+=520){ctx.beginPath();ctx.moveTo(-20,y);ctx.lineTo(WORLD+20,y);ctx.stroke()}ctx.setLineDash([]);
 // buildings, palms and details
 for(let bx=0;bx<WORLD;bx+=520)for(let by=0;by<WORLD;by+=520){let x=bx+35,y=by+35;if(Math.abs(bx-260)<1&&Math.abs(by-260)<1)continue;let h=(bx+by)%3===0?105:75;ctx.fillStyle=['#7d8586','#a8a290','#69737c','#d2bfa2'][Math.floor((bx+by)/520)%4];ctx.fillRect(x,y,420-h,420-h);ctx.fillStyle='rgba(255,220,125,.18)';for(let wx=x+20;wx<x+380-h;wx+=55)for(let wy=y+20;wy<y+380-h;wy+=55){if((wx+wy)%3===0)ctx.fillRect(wx,wy,28,18)}ctx.fillStyle='#31443b';ctx.beginPath();ctx.arc(x+390,y+390,18,0,7);ctx.fill();ctx.fillStyle='#b7c38d';ctx.beginPath();ctx.arc(x+390,y+390,9,0,7);ctx.fill()}
 // mission target
 const tar=targets[mission];if(tar&&mission<targets.length){ctx.globalAlpha=.65+Math.sin(performance.now()/180)*.25;ctx.fillStyle='#ffcf40';ctx.beginPath();ctx.arc(tar.x,tar.y,42+Math.sin(performance.now()/200)*8,0,7);ctx.fill();ctx.globalAlpha=1}
 // cars
 for(const c of cars){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.vertical?(c.dir>0?Math.PI/2:-Math.PI/2):0);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-24,-10,50,24);ctx.fillStyle=c.color;ctx.fillRect(-25,-17,50,34);ctx.fillStyle='#17202b';ctx.fillRect(-10,-15,22,30);ctx.fillStyle='#f3c95a';ctx.fillRect(22,-12,5,8);ctx.fillRect(22,4,5,8);ctx.fillStyle='#cf2020';ctx.fillRect(-27,-12,5,8);ctx.fillRect(-27,4,5,8);if(c.cop){ctx.fillStyle='#dbe5ff';ctx.fillRect(-25,-16,50,32);ctx.fillStyle=Math.sin(performance.now()/80)>0?'#ef3d48':'#3d79ef';ctx.fillRect(-5,-18,10,36)}ctx.restore()}
 // npc
 for(const n of npc){ctx.fillStyle='#d0a078';ctx.beginPath();ctx.arc(n.x,n.y,10,0,7);ctx.fill();ctx.fillStyle='#c9cfb7';ctx.fillRect(n.x-9,n.y+7,18,24)}
 // player
 ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.a);if(!player.inCar){ctx.fillStyle='#f1c29d';ctx.beginPath();ctx.arc(0,-5,10,0,7);ctx.fill();ctx.fillStyle='#e9e4c9';ctx.fillRect(-10,5,20,25);ctx.fillStyle='#1d2b38';ctx.fillRect(-9,29,7,18);ctx.fillRect(3,29,7,18)}ctx.restore();ctx.restore();ctx.restore();
 // vignette
 let g=ctx.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.75);g.addColorStop(.55,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.42)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 drawMap();document.getElementById('mph').textContent=player.inCar?Math.round(Math.abs(player.v)*.7):0;document.getElementById('wanted').innerHTML=[1,2,3,4,5].map(i=>`<i class="${i<=wanted?'on':''}">★</i>`).join('');if(cinema>0){cinema-=.016;if(cinema<=0)document.getElementById('cinema').classList.remove('show')}
}
function drawMap(){mctx.clearRect(0,0,210,210);mctx.fillStyle='#78956d';mctx.fillRect(0,0,210,210);let scale=210/WORLD,mx=210/2-myClamp(player.x*scale,210/2,210/2);mctx.save();mctx.translate(105-player.x*scale,105-player.y*scale);mctx.fillStyle='#31383a';for(let x=150;x<WORLD;x+=520)mctx.fillRect(x*scale-11,0,22,210/scale);for(let y=150;y<WORLD;y+=520)mctx.fillRect(0,y*scale-11,210/scale,22);mctx.restore();mctx.save();mctx.translate(105-player.x*scale,105-player.y*scale);const tar=targets[mission];if(tar&&mission<targets.length){mctx.fillStyle='#ffcf40';mctx.beginPath();mctx.arc(tar.x*scale,tar.y*scale,5,0,7);mctx.fill()}mctx.restore();mctx.fillStyle='#fff';mctx.beginPath();mctx.moveTo(105,93);mctx.lineTo(98,108);mctx.lineTo(112,108);mctx.fill();mctx.strokeStyle='#fff';mctx.strokeRect(1,1,208,208)}
function myClamp(v,a,b){return clamp(v,a,b)}
let last=performance.now();function loop(t){let dt=(t-last)/1000;last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop); 
