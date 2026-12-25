// Dibujo 2D a tinta. Figuras en una caja de 700x900, mirando a la derecha, luz desde la derecha.
let X,seed=1
const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},R=(a,b)=>a+(b-a)*rnd()
const INK='#07070b'
// "x,y x,y! ..." : curva suave por los puntos; ! marca una esquina
function pts(s){return typeof s==='string'?s.trim().split(/\s+/).map(q=>{let c=q.endsWith('!'),[x,y]=q.replace('!','').split(',').map(Number);return {x,y,c}}):s}
function curve(s,closed=true){
 let P=pts(s),n=P.length,d=new Path2D();d.moveTo(P[0].x,P[0].y)
 for(let i=0;i<(closed?n:n-1);i++){
  let g=j=>closed?P[(j+n)%n]:P[Math.max(0,Math.min(n-1,j))],a=g(i-1),b=g(i),c=g(i+1),e=g(i+2),k=.17
  let u=b.c?[b.x+(c.x-b.x)*.33,b.y+(c.y-b.y)*.33]:[b.x+(c.x-a.x)*k,b.y+(c.y-a.y)*k]
  let v=c.c?[c.x+(b.x-c.x)*.33,c.y+(b.y-c.y)*.33]:[c.x-(e.x-b.x)*k,c.y-(e.y-b.y)*k]
  d.bezierCurveTo(...u,...v,c.x,c.y)
 }
 if(closed)d.closePath();return d
}
window.SET=c=>{X=c;X.translate(130,190)}
const box=s=>{let P=pts(s),x=P.map(p=>p.x),y=P.map(p=>p.y);return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]}
// Trazo de pincel: grosor que crece y muere
function brush(s,w=4,c=INK,al=1){
 let P=pts(s),L=[],n=P.length
 for(let i=0;i<n-1;i++){let a=P[Math.max(0,i-1)],b=P[i],d=P[i+1],e=P[Math.min(n-1,i+2)];for(let t=0;t<1;t+=.1){let q=k=>.5*(2*b[k]+(d[k]-a[k])*t+(2*a[k]-5*b[k]+4*d[k]-e[k])*t*t+(3*b[k]-a[k]-3*d[k]+e[k])*t*t*t);L.push([q('x'),q('y')])}}
 L.push([P[n-1].x,P[n-1].y]);X.save();X.globalAlpha=al;X.fillStyle=c;X.beginPath();let l=[],r=[]
 L.forEach(([x,y],i)=>{let a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],h=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=i/(L.length-1),k=w/2*Math.pow(Math.sin(Math.PI*(.06+.9*t)),.8);l.push([x-(b[1]-a[1])/h*k,y+(b[0]-a[0])/h*k]);r.unshift([x+(b[1]-a[1])/h*k,y-(b[0]-a[0])/h*k])})
 l.concat(r).forEach(p=>X.lineTo(...p));X.closePath();X.fill();X.restore()
}
// Pieza: luz de canto + tono medio + sombra + achurado + contorno
function part(s,mid,o={}){
 let {rim=o.rim??'#b9c4cf',dark='#0c0c12',rw=5,sw=.34,hatch=1,ang=-.9,line=4.5,scr=0,light=1,dir=1}=o
 let d=curve(s),[x0,y0,x1,y1]=box(s),w=x1-x0,h=y1-y0
 X.save();X.clip(d)
 X.fillStyle=light?rim:mid;X.fillRect(x0-30,y0-30,w+60,h+60)
 if(light){X.save();X.translate(-rw*dir,rw*.7);X.fillStyle=mid;X.fill(d);X.restore()}
 // sombra propia del lado opuesto a la luz
 let g=X.createLinearGradient(dir>0?x0:x1,y1,dir>0?x1:x0,y0);g.addColorStop(0,dark);g.addColorStop(sw,dark);g.addColorStop(Math.min(1,sw+.32),dark+'00');X.fillStyle=g;X.fillRect(x0-30,y0-30,w+60,h+60)
 if(hatch){
  X.strokeStyle=INK;X.lineCap='round';let gap=6.5/hatch,D=Math.hypot(w,h),cx=(x0+x1)/2,cy=(y0+y1)/2,ca=Math.cos(ang),sa=Math.sin(ang)
  for(let t=-D/2;t<D/2;t+=gap){let q=(t/D+.5),e=D*(.04+R(0,.12)-(.5-sw)*.7)+q*0;X.globalAlpha=.75;X.lineWidth=R(.8,2.1);X.beginPath();let px=cx-sa*t,py=cy+ca*t;X.moveTo(px-ca*D*dir,py-sa*D*dir);X.lineTo(px+ca*e*dir,py+sa*e*dir);X.stroke()}
  X.globalAlpha=1
 }
 for(let i=0;i<scr;i++){let x=R(x0,x1),y=R(y0,y1),l=R(6,26),a=R(-1.3,.2);X.strokeStyle=i%3?rim:INK;X.globalAlpha=.55;X.lineWidth=R(.7,1.8);X.beginPath();X.moveTo(x,y);X.lineTo(x+l*Math.cos(a),y+l*Math.sin(a));X.stroke()}
 X.restore()
 X.strokeStyle=INK;X.lineJoin='round';X.lineWidth=line;X.stroke(d);X.save();X.translate(-1.2*dir,1.4);X.lineWidth=line*.6;X.stroke(d);X.restore()
}
const flat=(s,c,line=0)=>{let d=curve(s);X.fillStyle=c;X.fill(d);if(line){X.strokeStyle=INK;X.lineWidth=line;X.lineJoin='round';X.stroke(d)}}
// Borde de tela rota entre dos puntos
function rag(x0,y0,x1,y1,n,dep){let o='';for(let i=0;i<=n;i++){let t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;o+=` ${x},${y-R(0,dep*.35)}!`;if(i<n)o+=` ${x+(x1-x0)/n*R(.3,.7)},${y+R(.3,1)*dep}!`}return o}
const spikeAt=(x,y,a,l,w,c='#7d8793',o={})=>{let u=Math.cos(a),v=Math.sin(a);part(`${x-v*w},${y+u*w}! ${x+u*l*.5-v*w*.42},${y+v*l*.5+u*w*.42} ${x+u*l},${y+v*l}! ${x+u*l*.5+v*w*.5},${y+v*l*.5-u*w*.5} ${x+v*w},${y-u*w}!`,c,{hatch:0,rw:3,line:3.2,...o})}
function glow(x,y,r,c){let g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c+'cc');g.addColorStop(.3,c+'55');g.addColorStop(1,c+'00');X.save();X.globalCompositeOperation='lighter';X.fillStyle=g;X.fillRect(x-r,y-r,2*r,2*r);X.restore()}
const rivet=(x,y,r=4)=>{X.fillStyle=INK;X.beginPath();X.arc(x,y,r+1.8,0,7);X.fill();X.fillStyle='#a5afba';X.beginPath();X.arc(x+1,y-1,r*.7,0,7);X.fill()}
function chain(a,b,n,sag,c='#8a94a0'){for(let i=0;i<n;i++){let t=(i+.5)/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t+sag*Math.sin(Math.PI*t),an=Math.atan2(b[1]-a[1]+sag*Math.PI*Math.cos(Math.PI*t),b[0]-a[0]),l=Math.hypot(b[0]-a[0],b[1]-a[1])/n*.78;X.save();X.translate(x,y);X.rotate(an);X.lineWidth=6;X.strokeStyle=INK;X.beginPath();X.ellipse(0,0,l,i%2?2.5:5.5,0,0,7);X.stroke();X.lineWidth=2.6;X.strokeStyle=c;X.stroke();X.restore()}}
function splat(x,y,n,s,c){X.fillStyle=c;for(let i=0;i<n;i++){let a=R(0,7),d=s*rnd()**1.6;X.beginPath();X.ellipse(x+Math.cos(a)*d,y+Math.sin(a)*d*.8,R(.8,3.6),R(.8,3),a,0,7);X.fill()}}
const folds=(list,w=5,al=.9)=>list.forEach(s=>brush(s,w,INK,al))
