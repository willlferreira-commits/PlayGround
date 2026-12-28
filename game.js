const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,DPR,field={x:0,y:0,w:0,h:0};
const COLORS={blue:'#54aaff',red:'#ff5961',grass:'#7ccf65',grass2:'#71c55a',river:'#55b1ca',stone:'#8e9a9a'};
const cards=[
 {name:'Knight',cost:3,icon:'🛡️',hp:360,dmg:48,range:24,speed:42,color:'#69aef0',kind:'melee'},
 {name:'Archer',cost:3,icon:'🏹',hp:180,dmg:34,range:155,speed:38,color:'#d99b62',kind:'ranged'},
 {name:'Giant',cost:5,icon:'🗿',hp:750,dmg:70,range:30,speed:24,color:'#d2b66b',kind:'giant'},
 {name:'Wizard',cost:4,icon:'🧙',hp:220,dmg:62,range:145,speed:32,color:'#b87de0',kind:'ranged'}
];
let units=[],projectiles=[],effects=[],elixir=5,selected=null,timeLeft=120,ended=false,last=performance.now(),enemyTick=4;
let blueTowers=[{x:-210,y:-245,hp:900,max:900,side:'blue',alive:true},{x:210,y:-245,hp:900,max:900,side:'blue',alive:true},{x:0,y:-365,hp:1300,max:1300,side:'blue',alive:true}];
let redTowers=[{x:-210,y:245,hp:900,max:900,side:'red',alive:true},{x:210,y:245,hp:900,max:900,side:'red',alive:true},{x:0,y:365,hp:1300,max:1300,side:'red',alive:true}];
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);field.w=Math.min(W*.72,520);field.h=Math.min(H*.72,760);field.x=W/2-field.w/2;field.y=H/2-field.h/2-Math.min(35,H*.03)}
addEventListener('resize',resize);resize();
function sx(x){return W/2+x*(field.w/650)} function sy(y){return H/2+y*(field.h/820)}
function worldFromScreen(px,py){return {x:(px-W/2)/(field.w/650),y:(py-H/2)/(field.h/820)}}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function makeUnitsUI(){const hand=document.getElementById('hand');hand.innerHTML='';cards.forEach((c,i)=>{const d=document.createElement('div');d.className='card';d.dataset.i=i;d.innerHTML=`<div class="cost">${c.cost}</div><div class="portrait">${c.icon}</div><div class="name">${c.name}</div>`;d.onclick=()=>{if(!ended&&c.cost<=elixir){selected=i;document.querySelectorAll('.card').forEach(x=>x.classList.remove('selected'));d.classList.add('selected')}};hand.appendChild(d)})}
makeUnitsUI();
function spawn(card,side,x,y){units.push({card,side,x,y,hp:card.hp,max:card.hp,radius:14,attack:0,target:null,flash:0,uid:Math.random()});effects.push({x,y,t:0,type:'spawn'})}
function nearest(list,x,y,side,giant){let best=null,bestD=1e9;for(const u of list){if(u.side===side||u.alive===false)continue;if(giant&&u.side===side)continue;const d=Math.hypot(u.x-x,u.y-y);if(d<bestD){best=u;bestD=d}}return best}
function targetFor(u){let towers=u.side==='blue'?redTowers:blueTowers;let best=null,bestD=1e9;if(u.card.kind==='giant'){for(const t of towers){if(t.alive){const d=dist(u,t);if(d<bestD){best=t;bestD=d}}}return best}for(const v of units){if(v.side!==u.side&&v.hp>0){const d=dist(u,v);if(d<bestD){best=v;bestD=d}}}if(!best||bestD>220){for(const t of towers){if(t.alive){const d=dist(u,t);if(d<bestD){best=t;bestD=d}}}}return best}
function hitTarget(a,t){if(t.hp!==undefined){t.hp-=a.card.dmg;if(t.hp<=0){t.hp=0;t.alive=false;effects.push({x:t.x,y:t.y,t:0,type:'boom'})}}}
function update(dt){if(ended)return;timeLeft-=dt;elixir=Math.min(10,elixir+dt*(timeLeft<30?0.13:0.09));enemyTick-=dt;if(enemyTick<=0){enemyTick=1.8+Math.random()*2;const sideCards=[cards[0],cards[1],cards[2],cards[3]],c=sideCards[Math.floor(Math.random()*sideCards.length)];if(elixir>=0){const x=(Math.random()-.55)*300,y=-180-Math.random()*100;spawn(c,'red',x,y)}}
 for(const u of units){if(u.hp<=0)continue;u.attack-=dt;u.flash=Math.max(0,u.flash-dt);const target=targetFor(u);if(!target)continue;let d=dist(u,target);if(d>u.card.range){let ang=Math.atan2(target.y-u.y,target.x-u.x);let step=u.card.speed*dt;u.x+=Math.cos(ang)*step;u.y+=Math.sin(ang)*step}else if(u.attack<=0){u.attack= u.card.kind==='ranged'?1.05:.85;if(u.card.kind==='ranged'){projectiles.push({x:u.x,y:u.y,target,side:u.side,life:.5,color:u.side==='blue'?'#74bfff':'#ff817b'})}else hitTarget(u,target);u.flash=.12}}
 for(const p of projectiles){p.life-=dt;const d=dist(p,p.target);let a=Math.atan2(p.target.y-p.y,p.target.x-p.x);p.x+=Math.cos(a)*210*dt;p.y+=Math.sin(a)*210*dt;if(d<20||p.life<=0){if(p.target.hp!==undefined&&p.target.hp>0)hitTarget(p,{x:p.target.x,y:p.target.y,hp:p.target.hp,max:p.target.max,alive:p.target.alive},true);else if(p.target.hp!==undefined)p.target.hp-=34;if(p.target.alive!==undefined&&p.target.hp<=0)p.target.alive=false;p.dead=true}}
 projectiles=projectiles.filter(p=>!p.dead);for(const e of effects)e.t+=dt;effects=effects.filter(e=>e.t<.7);units=units.filter(u=>u.hp>0);
 if(timeLeft<=0||blueTowers.every(t=>!t.alive)||redTowers.every(t=>!t.alive)){ended=true;showEnd()}
}
// separate hit helper override for projectiles
const oldHit=hitTarget; function hitProjectile(u,target){oldHit(u,target)}
function showEnd(){const blueAlive=blueTowers.filter(t=>t.alive).length,redAlive=redTowers.filter(t=>t.alive).length;let win=blueAlive>=redAlive;if(blueAlive===0)win=false;if(redAlive===0)win=true;document.getElementById('resultTitle').textContent=win?'Victory!':'Defeat';document.getElementById('resultTitle').style.color=win?'#3aa4dd':'#e85757';document.getElementById('resultText').textContent=win?'Enemy towers defeated!':'The enemy held the arena.';document.getElementById('overlay').classList.add('show')}
function draw(){ctx.clearRect(0,0,W,H);const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#74c6df');bg.addColorStop(1,'#4a9dba');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 // soft arena shadow
 ctx.save();ctx.translate(W/2,H/2);ctx.scale(field.w/650,field.h/820);ctx.fillStyle='rgba(31,73,77,.25)';roundRect(-320,-414,640,828,25);ctx.fill();
 // land
 ctx.fillStyle=COLORS.grass;roundRect(-310,-404,620,808,18);ctx.fill();
 // grass stripes
 ctx.save();ctx.beginPath();roundRect(-310,-404,620,808,18);ctx.clip();for(let y=-400;y<410;y+=54){ctx.fillStyle=(Math.floor((y+400)/54)%2)?COLORS.grass:COLORS.grass2;ctx.fillRect(-310,y,620,54)}ctx.restore();
 // river
 ctx.fillStyle='#4a9ab3';ctx.fillRect(-310,-28,620,56);ctx.fillStyle=COLORS.river;ctx.fillRect(-310,-20,620,40);ctx.fillStyle='rgba(255,255,255,.22)';for(let x=-280;x<300;x+=70){ctx.beginPath();ctx.ellipse(x,0,24,5,0,0,Math.PI*2);ctx.fill()}
 // bridges
 ctx.fillStyle='#a96e3c';ctx.fillRect(-212,-38,110,76);ctx.fillRect(102,-38,110,76);ctx.fillStyle='#d69a58';ctx.fillRect(-205,-31,96,62);ctx.fillRect(109,-31,96,62);ctx.fillStyle='#8a542e';for(let x=-204;x<-115;x+=14)ctx.fillRect(x,-31,5,62);for(let x=110;x<199;x+=14)ctx.fillRect(x,-31,5,62);
 // side bases
 ctx.fillStyle='rgba(255,255,255,.09)';ctx.fillRect(-310,-404,620,180);ctx.fillRect(-310,224,620,180);
 // center divider lines
 ctx.strokeStyle='rgba(255,255,255,.15)';ctx.lineWidth=3;ctx.setLineDash([12,12]);ctx.beginPath();ctx.moveTo(-310,-404);ctx.lineTo(310,-404);ctx.moveTo(-310,404);ctx.lineTo(310,404);ctx.stroke();ctx.setLineDash([]);
 drawTowers(redTowers);drawTowers(blueTowers);for(const u of units)drawUnit(u);for(const p of projectiles){ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,6,0,Math.PI*2);ctx.fill()}for(const e of effects)drawEffect(e);ctx.restore();
 if(selected!==null){ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=3;ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(field.x,sy(70));ctx.lineTo(field.x+field.w,sy(70));ctx.stroke();ctx.setLineDash([])}
 updateHUD();
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function drawTowers(arr){for(const t of arr){if(!t.alive){ctx.globalAlpha=.25}const red=t.side==='red';ctx.save();ctx.translate(t.x,t.y);ctx.fillStyle='rgba(42,62,65,.25)';ctx.beginPath();ctx.ellipse(0,24,42,14,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=red?'#f68a83':'#72b8ef';ctx.fillRect(-30,-25,60,50);ctx.fillStyle=red?'#d94e58':'#458ed0';ctx.beginPath();ctx.moveTo(-38,-22);ctx.lineTo(-38,-38);ctx.lineTo(-24,-38);ctx.lineTo(-24,-48);ctx.lineTo(-10,-48);ctx.lineTo(-10,-38);ctx.lineTo(10,-38);ctx.lineTo(10,-48);ctx.lineTo(24,-48);ctx.lineTo(24,-38);ctx.lineTo(38,-38);ctx.lineTo(38,-22);ctx.closePath();ctx.fill();ctx.fillStyle='#d9c56a';ctx.beginPath();ctx.arc(0,-10,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#5c4b37';ctx.fillRect(-7,-5,14,20);ctx.restore();ctx.globalAlpha=1;if(t.alive){ctx.fillStyle='#26384d';ctx.fillRect(sx(t.x)-25,sy(t.y)-67,50,7);ctx.fillStyle=t.side==='blue'?'#58b8ff':'#ff6666';ctx.fillRect(sx(t.x)-25,sy(t.y)-67,50*(t.hp/t.max),7)}}}
function drawUnit(u){ctx.save();ctx.translate(u.x,u.y);ctx.fillStyle='rgba(48,69,69,.28)';ctx.beginPath();ctx.ellipse(0,12,18,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=u.card.color;ctx.beginPath();ctx.arc(0,0,u.radius,0,Math.PI*2);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=u.side==='blue'?'#256dab':'#a7353e';ctx.stroke();ctx.fillStyle=u.flash?'#fff':'#fff';ctx.font='22px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(u.card.icon,0,0);ctx.fillStyle='#26384d';ctx.fillRect(-19,-27,38,5);ctx.fillStyle=u.side==='blue'?'#62baff':'#ff6666';ctx.fillRect(-19,-27,38*(u.hp/u.max),5);ctx.restore()}
function drawEffect(e){ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha=1-e.t/.7;ctx.fillStyle=e.type==='boom'?'#ff8a55':'#fff';ctx.beginPath();ctx.arc(0,0,10+e.t*35,0,Math.PI*2);ctx.fill();ctx.restore()}
function updateHUD(){document.getElementById('elixirFill').style.width=(elixir*10)+'%';document.getElementById('elixirValue').textContent=Math.floor(elixir);const m=Math.max(0,Math.ceil(timeLeft));document.getElementById('timer').textContent=`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;document.getElementById('blueScore').textContent=blueTowers.filter(t=>t.alive).length;document.getElementById('redScore').textContent=redTowers.filter(t=>t.alive).length;document.querySelectorAll('.card').forEach((d,i)=>d.classList.toggle('disabled',cards[i].cost>elixir))}
canvas.addEventListener('pointerdown',e=>{if(ended||selected===null)return;const r=canvas.getBoundingRect?canvas.getBoundingClientRect():canvas.getBoundingClientRect();const p={x:e.clientX-r.left,y:e.clientY-r.top},w=worldFromScreen(p.x,p.y);if(w.y>60){showStatus('Deploy on your side of the river');return}if(w.y<-185){showStatus('Stay below the bridge');return}const c=cards[selected];if(c.cost<=elixir){spawn(c,'blue',Math.max(-260,Math.min(260,w.x)),w.y);elixir-=c.cost;selected=null;document.querySelectorAll('.card').forEach(x=>x.classList.remove('selected'))}});
function showStatus(text){const s=document.getElementById('status');s.textContent=text;s.classList.add('show');clearTimeout(showStatus.t);showStatus.t=setTimeout(()=>s.classList.remove('show'),1800)}
document.getElementById('restart').onclick=()=>location.reload();document.getElementById('sound').onclick=e=>{e.currentTarget.textContent=e.currentTarget.textContent==='♪'?'×':'♪'};
function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
