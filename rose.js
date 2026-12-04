const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const audio=document.querySelector('audio'),button=document.querySelector('button');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mask=document.createElement('canvas'),paint=mask.getContext('2d');
const letters=document.createElement('canvas'),letterPaint=letters.getContext('2d');
const rays=document.createElement('canvas'),rayPaint=rays.getContext('2d');
let width,height,startedAt=null,lastFrame=0,cells=[],font;
const greeting=document.createElement('canvas'),greetingPaint=greeting.getContext('2d',{willReadFrequently:true});
let sparks=[];
const sparkLayer=document.createElement('canvas'),sparkPaint=sparkLayer.getContext('2d');
const sparkGlow=document.createElement('canvas');
sparkGlow.width=sparkGlow.height=48;
const glowPaint=sparkGlow.getContext('2d');
const sparkGradient=glowPaint.createRadialGradient(24,24,0,24,24,24);
sparkGradient.addColorStop(0,'rgba(255,255,255,1)');
sparkGradient.addColorStop(.30,'rgba(255,255,255,.95)');
sparkGradient.addColorStop(.55,'rgba(220,239,255,.28)');
sparkGradient.addColorStop(1,'rgba(220,239,255,0)');
glowPaint.fillStyle=sparkGradient;glowPaint.fillRect(0,0,48,48);

const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
function resize(){
 const bounds=canvas.parentElement.getBoundingClientRect();
 width=Math.round(bounds.width);height=Math.round(bounds.height);
 const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(1400000/(width*height)));
 canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 mask.width=Math.ceil(width/2);mask.height=Math.ceil(height/2);
 font=Math.max(2.6,Math.min(4,width/140));cells=[];
 letters.width=canvas.width;letters.height=canvas.height;letterPaint.setTransform(dpr,0,0,dpr,0,0);letterPaint.font=font+'px monospace';letterPaint.fillStyle='#fff';
 const phrase='FOR YOU ';
 for(let row=0,y=font;y<height;y+=font*1.23,row++)
  for(let col=0,x=0;x<width;x+=font*.62,col++)
   letterPaint.fillText(phrase[col%phrase.length],x,y);
 greeting.width=width;greeting.height=height;
 greetingPaint.fillStyle='#fff';greetingPaint.textAlign='center';greetingPaint.textBaseline='middle';
 greetingPaint.font=Math.min(width*.13,112)+'px Greeting, cursive';
 greetingPaint.fillText('Рада,',width/2,height*.36);
 greetingPaint.fillText('с наступающим!',width/2,height*.47);
 const pixels=greetingPaint.getImageData(0,0,width,height).data;
 sparks=[];
 for(let y=0;y<height;y+=5)for(let x=0;x<width;x+=5)
  if(pixels[(y*width+x)*4+3]>150){
   const i=sparks.length,angle=i*2.39996;
   sparks.push({x,y,dx:Math.cos(angle)*(70+(i*37)%200),dy:Math.sin(angle)*(70+(i*53)%200)});
  }
 flower(2.3);
 const targetPixels=paint.getImageData(0,0,mask.width,mask.height).data,targets=[];
 for(let y=0;y<mask.height;y+=2)for(let x=0;x<mask.width;x+=2){
  const k=(y*mask.width+x)*4;
  if(y*2<height*.57 && targetPixels[k+3]>200 && targetPixels[k]+targetPixels[k+1]>120)targets.push({x:x*2,y:y*2});
 }
 sparks.forEach((spark,i)=>{const target=targets[(i*97)%targets.length]||{x:width/2,y:height/2};spark.tx=target.x;spark.ty=target.y;});


}
let resizeFrame=0;
function scheduleResize(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(resize);}
addEventListener('resize',scheduleResize);
addEventListener('pageshow',scheduleResize);
if(window.visualViewport)visualViewport.addEventListener('resize',scheduleResize);
const greetingFont=new FontFace('Greeting','url(greeting.ttf)');
greetingFont.load().then(face=>{document.fonts.add(face);resize();}).catch(()=>{});resize();
// Sample curved petal surfaces in three dimensions, then shade and depth-sort
// them. The visible canvas always paints the same letters at the same positions.
function flower(time){
 paint.clearRect(0,0,mask.width,mask.height);
 const scale=1.38*Math.min(width/255,height/300)*(.24+.76*smooth((time-1.3)/3.4))/2;
 const cx=width/4,cy=height*.56/2;
 const opening=smooth((time-2.3)/2.3);
 const rotation=.48;
 const sway=reduced?0:Math.sin(time*1.15)*.025;
 const tilt=.16+.67*opening;
 const faces=[];
 function project(p,green=false){
  const x=p[0]*Math.cos(rotation)-p[1]*Math.sin(rotation);
  const y=p[0]*Math.sin(rotation)+p[1]*Math.cos(rotation);
  const vertical=y*Math.sin(tilt)-p[2]*Math.cos(tilt); const movement=green?sway:sway*.74;
  return [cx+(x*Math.cos(movement)-vertical*Math.sin(movement))*scale,cy+(x*Math.sin(movement)+vertical*Math.cos(movement))*scale,y*Math.cos(tilt)+p[2]*Math.sin(tilt)];
 }

 function surface(n,u,v){
  const f=(n+.7)/18;
  const asym=Math.sin(n*7.13);
  const base=n*2.39996 + .16*Math.sin(n*3.7);
  // Broad shoulders flatten into a softly squared rim, with one corner
  // turned higher than the other. Outer lips curl back as the bloom opens.
  const shoulder=Math.pow(Math.max(0,1-Math.abs(u)**(f>.60?4.5:3.7)),.48);
  const breadth=(1.12+.50*f+.12*asym)*(f>.60?.80:1)*(.36+.64*Math.sin(v*Math.PI/2));
  const a=base+u*breadth+v*(.62-.26*f+.12*asym);
  const cup=Math.sin(v*Math.PI*.86);
  const breath=reduced?0:Math.sin(time*1.7+n*.83)*.42*smooth((time-3)/2);
  const outer=f>.60;
  const roll=smooth((v-(.76-.10*f))/(.24+.10*f))*opening*f*(outer?1:1+.09*breath);
  const lipWave=f>.60 ? .48*Math.sin(u*3.4+asym)+.12*Math.sin(u*6.5+n) : (.65*Math.sin(u*4.2+asym)+.25*Math.sin(u*9+n));
  const rim=(1-.13*Math.cos(u*3.1+asym))*shoulder;
  const radius=(5+31*f)*(.08+.92*cup)
    +((65+12*asym)*f**1.18*opening)*(f>.60?.76:1)*v**1.5*(.45+.55*shoulder)
    +roll*(f>.60?10+3*Math.abs(u):21+7*Math.abs(u)+5*lipWave)+(outer?0:breath*2.6*f*v*v);
  const z=(112-42*f*opening+10*asym*f)*v
    +15*cup + 9*(1-f)
    -v**4*(25*(1-shoulder)+7*u*asym)
    -roll*((f>.60?19:30)*rim+11*u*asym)+5*f*lipWave*v**7+breath*2*v*v;
  const attachment=smooth(v/.20);
  return [(radius*Math.cos(a)*(1+.08*asym*f)+7*f)*attachment, (radius*Math.sin(a)*(1-.08*asym*f)-5*f)*attachment, z*attachment-2*(1-attachment)];
 }
 function addFace(points,green=false,edge=0,core=0,vein=0){
  const a=points[0],b=points[1],d=points[3];
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  const l=Math.hypot(nx,ny,nz)||1;
  const light=Math.abs((nx*-.5+ny*.25+nz*.83)/l);
  const tone=green?55+light*95+vein*95:Math.min(255,32+core*85+(205-core*50)*light**1.1+edge*72);
  const projected=points.map(p=>project(p,green));
  faces.push({p:projected,z:projected.reduce((s,p)=>s+p[2],0)/4,color:green?'rgb('+tone*.22+','+tone+','+tone*.4+')':'rgb('+tone+','+tone+','+tone+')'});
 }

 // Reuse surface vertices between adjacent faces instead of evaluating each
 // shared vertex four times. Keep the existing mesh and silhouette intact.
 for(let n=0;n<18;n++){
  let previous=[];
  for(let j=0;j<=22;j++){
   const row=[];
   for(let i=0;i<=32;i++)row.push(surface(n,i/16-1,j/22));
   if(j>0){
    const v=(j-1)/22;
    for(let i=0;i<32;i++)
     addFace([previous[i],previous[i+1],row[i+1],row[i]],false,(v+.04)**9,1-n/18);
   }
   previous=row;
  }
 }
 const grow=smooth((time-1.6)/1.2);
 for(let j=0;j<40*grow;j++){
  const z=-j*8; const bend=7*Math.sin(j*.065);
  for(let side=0;side<6;side++){const a=side*Math.PI/3,b=a+Math.PI/3;addFace([[bend+3*Math.cos(a),3*Math.sin(a),z],[bend+3*Math.cos(b),3*Math.sin(b),z],[bend+3*Math.cos(b),3*Math.sin(b),z-8],[bend+3*Math.cos(a),3*Math.sin(a),z-8]],true);}
 }
 for(const [side,zbase,length] of [[-1,-77,78],[1,-108,84]]){
  for(let j=0;j<48;j++)for(let i=0;i<20;i++){
   function leaf(t,w){
    const a=side<0?Math.PI+.3:-.2;
    const serration=1-.10*(.5+.5*Math.cos(t*Math.PI*24));
    const wide=Math.sin(t*Math.PI)**.8*27*w*serration;
    return [Math.cos(a)*length*t-Math.sin(a)*wide,Math.sin(a)*length*t+Math.cos(a)*wide,zbase+22*Math.sin(t*Math.PI)+t*12+7*Math.abs(w)**1.5*Math.sin(t*Math.PI)];
   }
   const t=j/48,w=i/10-1;
   const rib=Math.abs(w)<.07?1:Math.exp(-Math.pow(Math.sin((t-Math.abs(w)*.18)*Math.PI*8)*5,2))*.65;
   if(grow>t)addFace([leaf(t,w),leaf(t,w+.1),leaf(t+1/48,w+.1),leaf(t+1/48,w)],true,0,0,rib);
  }
 }
 faces.sort((a,b)=>a.z-b.z);
 paint.globalAlpha=smooth((time-1.3)/.65);
 for(const face of faces){
  paint.fillStyle=face.color;paint.beginPath();paint.moveTo(...face.p[0].slice(0,2));
  for(let i=1;i<4;i++)paint.lineTo(...face.p[i].slice(0,2));
  paint.closePath();paint.fill();
 }
 paint.globalAlpha=1;

}

function introduction(t){
 if(t<0){
  ctx.drawImage(greeting,0,0,width,height);
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(letters,0,0,width,height);
  ctx.globalCompositeOperation='source-over';
  return;
 }

 if(sparkLayer.width!==canvas.width||sparkLayer.height!==canvas.height){sparkLayer.width=canvas.width;sparkLayer.height=canvas.height;}
 const dpr=canvas.width/width;sparkPaint.setTransform(dpr,0,0,dpr,0,0);sparkPaint.clearRect(0,0,width,height);
 const burst=smooth(t/1.8),gather=smooth((t-1.25)/4.5);
 sparkPaint.shadowBlur=0;
 const alpha=smooth(t/1.2)*(1-smooth((t-5.5)/1.5));
 const settle=smooth((t-3.5)/2.2);
 sparkPaint.globalAlpha=alpha;
 for(let i=0;i<sparks.length;i++){
  const spark=sparks[i],phase=i*2.39996;
  const originX=spark.x+spark.dx*burst*1.4;
  const originY=spark.y+spark.dy*burst*1.4;
  const spin=(t-1.25)*1.45+phase;
  const radius=(12+(i*31)%110)*(1-smooth((t-4.0)/1.9));
  const orbitX=width*.5+Math.cos(spin)*radius;
  const orbitY=height*.48+Math.sin(spin)*radius*.63;
  const x=(originX*(1-gather)+orbitX*gather)*(1-settle)+spark.tx*settle;
  const y=(originY*(1-gather)+orbitY*gather)*(1-settle)+spark.ty*settle;
  const r=(1.5+((i*17)%11)/10)*(1-.45*settle);
  sparkPaint.globalAlpha=alpha*(.55+.45*Math.sin(t*3+phase)**2);


  sparkPaint.drawImage(sparkGlow,x-r*5,y-r*5,r*10,r*10);
  if(gather>.3 && settle<.98){
   sparkPaint.globalAlpha*=.25;
   sparkPaint.drawImage(sparkGlow,x+Math.sin(spin)*r*4*gather-r*4,y-Math.cos(spin)*r*3*gather-r*4,r*8,r*8);
  }
 }

 sparkPaint.globalAlpha=1;sparkPaint.shadowBlur=0;
 
 ctx.drawImage(sparkLayer,0,0,width,height);
}
function render(now){
 requestAnimationFrame(render);
 if(document.hidden)return;
 const frameInterval=1000/80;
 if(now-lastFrame<frameInterval-.2)return;
 lastFrame=now-(now-lastFrame)%frameInterval;
 const t=startedAt===null?-1:(now-startedAt)/1000;
 ctx.clearRect(0,0,width,height);ctx.font=font+'px monospace';
 if(t<0){introduction(t);return;}
 if(t>=4.8)flower(2.3+Math.max(0,t-6.8));
 ctx.globalAlpha=smooth((t-4.8)/2.2);
 ctx.drawImage(mask,0,0,width,height);
 ctx.globalAlpha=1-smooth(t/1.5);
 ctx.drawImage(greeting,0,0,width,height);
 ctx.globalAlpha=1;
 ctx.globalCompositeOperation='screen';
 if(t<7)introduction(t);
 ctx.globalCompositeOperation='destination-in';
 ctx.drawImage(letters,0,0,width,height);
 ctx.globalCompositeOperation='source-over';
 ctx.globalAlpha=1;
 if(t>=4.8){
 ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.25;ctx.filter='blur(5px)';ctx.drawImage(canvas,0,0,width,height);ctx.restore();
 ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.16;ctx.filter='blur(22px)';ctx.drawImage(canvas,0,0,width,height);ctx.restore();
 }


 const glow=smooth((t-9.3)/2.4);
 if(glow>0){
  if(rays.width!==Math.ceil(width)||rays.height!==Math.ceil(height)){rays.width=Math.ceil(width);rays.height=Math.ceil(height);}
  rayPaint.clearRect(0,0,width,height);
  const radius=Math.min(width*.85,height*.57);
  const x=width*.5,y=height*.56-Math.min(width/255,height/300)*1.38*43;
  rayPaint.save();rayPaint.translate(x,y);
  for(let i=0;i<18;i++){
   const angle=i*Math.PI*2/18+.07*Math.sin(i*2.3);
   const length=radius*(.73+.27*Math.sin(i*1.7)**2);
   const spread=.025+.032*Math.sin(i*3.1)**2;
   const beam=rayPaint.createRadialGradient(0,0,length*.17,0,0,length);
   beam.addColorStop(0,'rgba(245,12,40,0)');
   beam.addColorStop(.42,'rgba(245,12,40,'+glow*(.22+.1*Math.sin(t*.6+i)**2)+')');
   beam.addColorStop(1,'rgba(180,0,22,0)');
   rayPaint.fillStyle=beam;rayPaint.beginPath();rayPaint.moveTo(0,0);
   rayPaint.arc(0,0,length,angle-spread,angle+spread);rayPaint.closePath();rayPaint.fill();
  }
  rayPaint.restore();
  // Remove the entire solid flower silhouette, including gaps between glyphs,
  // so light stays behind the petals and leaves.
  rayPaint.globalCompositeOperation='destination-out';
  rayPaint.drawImage(mask,0,0,width,height);
  rayPaint.globalCompositeOperation='source-over';
  ctx.save();ctx.globalCompositeOperation='destination-over';
  ctx.drawImage(rays,0,0,width,height);ctx.restore();
 }

}

let starting=false,hiddenAt=null,resumeMusic=false;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  hiddenAt=performance.now();resumeMusic=!audio.paused;audio.pause();
 }else{
  if(hiddenAt!==null&&startedAt!==null)startedAt+=performance.now()-hiddenAt;
  hiddenAt=null;
  if(resumeMusic)audio.play().catch(()=>{button.hidden=false;button.textContent='Продолжить';});
 }
});
button.onclick=async()=>{
 if(starting)return;
 starting=true;button.disabled=true;
 try{
  // Invoke play directly in the tap handler for Safari's user-activation rule.
  await audio.play();
  if(startedAt===null)startedAt=performance.now();
  button.hidden=true;
 }catch{button.hidden=false;button.textContent='Нажми ещё раз';}
 finally{starting=false;button.disabled=false;}
};
audio.onended=()=>button.textContent='Нажми';
requestAnimationFrame(render);








