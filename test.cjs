const fs=require('fs'),assert=require('node:assert')
const src=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('const $=')[0]
const {classes,skills,levels,fallen,start,foe,intent,guard,usable,power,play,advance,trail,options,fight,travel,places,affordable,choose,leave,loot,objects,SLOTS,slotOf,worn,gear,soak,wear,find,take,offers,GIFT,SCRAP,restore,heroes,bosses,SHEET,figure}=new Function(src+';return {classes,skills,levels,fallen,start,foe,intent,guard,usable,power,play,advance,trail,options,fight,travel,places,affordable,choose,leave,loot,objects,SLOTS,slotOf,worn,gear,soak,wear,find,take,offers,GIFT,SCRAP,restore,heroes,bosses,SHEET,figure}')()

let failed=0
function test(name,fn){
 try{fn();console.log('ok  ',name)}catch(e){failed++;console.error('FALLA',name,'\n',e.message)}
}
const GOLPE=0,DEFENSA=1,TECNICA=2,ESPECIAL=3,FRASCO=4
const [ERRANTE,ORACULO,VERDUGO,SOMBRA,CUSTODIA]=[0,1,2,3,4]
// Pelea de la clase k contra el guardián del nivel l (desde 0), con los cambios indicados
const at=(k,l,over={})=>({...start(k),m:0,y:2,l,e:levels[l][2],...over})
// Lugar abierto; el azar arranca en r
const visit=(id,over={})=>({...start(ERRANTE),m:2,y:1,v:places.findIndex(p=>p.id===id),...over})
// Juega una acción y devuelve el resultado junto con el estado final
const turn=(s,i)=>{let r=play(s,i);assert(r,'la acción debería ser válida');return {...r,s}}
// Mira tres turnos adelante y elige lo mejor
function best(s){
 let value=(q,n)=>{
  if(!q.h)return -900+n
  if(!q.e)return 400+q.h*2+q.p*25+q.f*3+n*30
  if(!n)return q.h*2-q.e*1.4+q.p*25+q.f*7+q.poison*6
  return Math.max(...[0,1,2,3,4].map(i=>{let c={...q};return play(c,i)?value(c,n-1):-1e9}))
 }
 return [0,1,2,3,4].map(i=>{let c={...s};return [play(c,i)?value(c,2):-1e9,i]}).sort((a,b)=>b[0]-a[0])[0][1]
}

// Partidas enteras: mapa, lugares, caídos y guardianes, con varias semillas
for(let k=0;k<5;k++)test('Partida completa · '+classes[k][0],()=>{
 let won=0,found=0,visited=new Set()
 for(let seed=1;seed<=6;seed++){
  let s=start(k,seed*7919),steps=0
  while(s.h&&!(s.l===9&&!s.z&&!s.m&&!s.e)){
   assert(++steps<2000,'la partida no termina');assert.deepEqual(restore(JSON.stringify(s)),s,'no se puede guardar')
   if(s.n){found++;assert(take(s,steps%3>0))}
   else if(s.m===1){let o=options(s);assert(o.length);assert(travel(s,o[steps%o.length]))}
   else if(s.m===2){visited.add(places[s.v].id);if(!choose(s,steps%offers(s).length))leave(s)}
   else if(s.e)assert(play(s,best(s)))
   else if(s.z)assert(loot(s))
   else advance(s,s.h<s.max/2?2:s.l%2)
  }
  if(s.h)won++
 }
 assert(won>=5,'solo gana '+won+' de 6');assert(visited.size>=8,'visita pocos lugares');assert(found>30,'aparecen pocos objetos: '+found)
})
test('Derrota',()=>{
 let s=at(ERRANTE,1,{def:0})
 for(let j=0;j<100&&s.h;j++)play(s,DEFENSA)
 assert.equal(s.h,0);assert(!play(s,GOLPE))
})

// Canvas simulado: anota cada orden de dibujo y rechaza coordenadas rotas
function recorder(){
 let log=[],check=(name,args)=>{for(let a of args)if(typeof a==='number')assert(Number.isFinite(a),name+' recibió '+a);log.push(name+args.filter(a=>typeof a!=='object').join())}
 let gradient={addColorStop(at,color){check('addColorStop',[at]);assert.match(color,/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i)}}
 let make=()=>new Proxy({},{get:(o,name)=>name in o?o[name]:(...args)=>{check(String(name),args);return gradient},set(o,name,value){assert(typeof value!=='string'||!/undefined|NaN/.test(value),String(name)+': '+value);o[name]=value;return true}})
 global.Path2D=function(){return make()}
 return {log,ctx:make()}
}
test('Figuras · hay una por clase y por guardián, distintas y con pose de ataque',()=>{
 assert.equal(heroes.length,classes.length);assert.equal(bosses.length,levels.length)
 let seen=new Set()
 for(let name of [...heroes,...bosses])for(let pose of [0,1]){
  let {log,ctx}=recorder();figure(name,ctx,pose)
  assert(log.length>500,name+': dibujo incompleto')
  assert.equal(log.filter(x=>x.startsWith('save')).length,log.filter(x=>x.startsWith('restore')).length,name+': save sin restore')
  seen.add(log.join())
 }
 let marks=['rayo','hachazo','tajo','maza','velo','aguante','finta','egida','revancha','sello','tributo','veneno','plegaria']
 let sites=['pelea','duda','guardian',...places.map(p=>p.id)]
 let relics=[...objects.map(o=>'obj-'+o.id),'sal','vendas','piedra','furia']
 for(let name of ['corte','guardia','frasco',...marks,...relics,...relics.map(n=>'escena-'+n),...sites,...sites.map(n=>'escena-'+n),...classes.flatMap((_,i)=>['ult'+i,'ult'+i+'fondo']),'piedras','ojiva','eclipse']){
  let {log,ctx}=recorder();figure(name,ctx,0,'#89aabd')
  assert(log.length>3,name+': dibujo vacío');seen.add(log.join())
 }
 // Los cinco fondos de retrato son el mismo dibujo en otro color
 assert.equal(seen.size,42+marks.length+2*sites.length+2*relics.length)
})

// Acciones comunes
test('El golpe daña y da 1 de furia',()=>{
 let r=turn(at(ERRANTE,0),GOLPE)
 assert.equal(r.hit,13);assert.equal(r.loss,8);assert.equal(r.s.f,1)
})
test('La defensa bloquea y la furia llega hasta 3',()=>{
 let r=turn(at(SOMBRA,0,{t:1,def:15,f:3}),DEFENSA)
 assert.equal(r.hit,0);assert.equal(r.loss,6);assert.equal(r.s.f,3)
})
test('La técnica cuesta 1 de furia y el especial 2',()=>{
 for(let k of [ERRANTE,ORACULO,SOMBRA,CUSTODIA]){
  assert(!play(at(k,0),TECNICA));assert.equal(turn(at(k,0,{f:1}),TECNICA).s.f,0)
 }
 assert(!play(at(ERRANTE,0,{f:1}),ESPECIAL));assert.equal(turn(at(ERRANTE,0,{f:3}),ESPECIAL).s.f,1)
})
test('Frasco cura 36, se gasta y exige estar herido',()=>{
 let r=turn(at(ERRANTE,0,{h:20,t:2}),FRASCO)
 assert.equal(r.cure,36);assert.equal(r.s.h,56);assert.equal(r.s.p,2)
 assert.equal(turn(at(ERRANTE,0,{h:90,t:2}),FRASCO).s.h,100)
 assert(!play(at(ERRANTE,0),FRASCO));assert(!play(at(ERRANTE,0,{h:20,p:0}),FRASCO))
})
test('Matar al rival cancela su ataque',()=>{
 let r=turn(at(ERRANTE,0,{t:1,e:13}),GOLPE)
 assert.equal(r.s.e,0);assert.equal(r.loss,0)
})
test('No se pelea desde el mapa ni desde un lugar',()=>{
 for(let m of [1,2])assert(!play(at(ERRANTE,0,{m}),GOLPE))
})

// Clases
test('Cada clase tiene cuatro habilidades con nombre propio',()=>{
 assert.equal(skills.length,classes.length);assert.equal(new Set(skills.flat().map(x=>x[0])).size,20)
})
test('Errante · Muro devuelve 4 solo si lo atacan',()=>{
 assert.equal(turn(at(ERRANTE,0),DEFENSA).back,4);assert.equal(turn(at(ERRANTE,0,{t:2}),DEFENSA).back,0)
})
test('Errante · Revancha bloquea 16 y devuelve el golpe',()=>{
 let r=turn(at(ERRANTE,0,{f:1,t:1}),TECNICA)
 assert.equal(r.loss,5);assert.equal(r.hit,21);assert.equal(r.s.e,28)
 // Si cae por el golpe, no devuelve nada
 r=turn(at(ERRANTE,0,{f:1,t:1,h:5,e:10}),TECNICA);assert.equal(r.s.h,0);assert.equal(r.s.e,10)
})
test('Errante · Estocada bloquea 10',()=>{
 let r=turn(at(ERRANTE,0,{f:2,t:1}),ESPECIAL)
 assert.equal(r.hit,31);assert.equal(r.loss,11)
})
test('Oráculo · su magia ignora la armadura',()=>{
 assert.equal(turn(at(ORACULO,6),GOLPE).hit,11);assert.equal(turn(at(ORACULO,6,{f:2}),ESPECIAL).hit,41)
 assert.equal(turn(at(CUSTODIA,6),GOLPE).hit,5)
})
test('Oráculo · Sello parte al medio este golpe y el próximo',()=>{
 let s=at(ORACULO,0,{f:1}),r=turn(s,TECNICA)
 assert.equal(r.hit,10);assert.equal(r.loss,4)
 assert.equal(intent(s).d,11);turn(s,GOLPE);s.t=1;assert.equal(intent(s).d,21)
})
test('Verdugo · Aguante da furia extra si lo lastiman',()=>{
 assert.equal(turn(at(VERDUGO,0,{t:1}),DEFENSA).s.f,2);assert.equal(turn(at(VERDUGO,0),DEFENSA).s.f,1)
})
test('Verdugo · Tributo cambia 6 de vida por furia y un golpe más fuerte',()=>{
 let s=at(VERDUGO,0,{t:2}),r=turn(s,TECNICA)
 assert.equal(r.paid,6);assert.deepEqual([s.h,s.f,s.extra],[99,2,12])
 assert.equal(turn(s,GOLPE).hit,28);assert.equal(s.extra,0)
 assert(!play(at(VERDUGO,0,{h:6}),TECNICA))
})
test('Verdugo · Ejecución suma 14 desde media vida',()=>{
 let half=Math.floor(levels[3][2]/2)
 assert.equal(turn(at(VERDUGO,3,{f:2,e:half+1}),ESPECIAL).hit,33)
 assert.equal(turn(at(VERDUGO,3,{f:2,e:half}),ESPECIAL).hit,Math.min(47,47))
})
test('Sombra · Tajo suma 6 si el rival descansa',()=>{
 assert.equal(turn(at(SOMBRA,0,{t:2}),GOLPE).hit,20);assert.equal(turn(at(SOMBRA,0),GOLPE).hit,14)
})
test('Sombra · Veneno quita 6 por turno durante cuatro turnos',()=>{
 let s=at(SOMBRA,9,{f:1,h:82,def:99});turn(s,TECNICA)
 let lost=[levels[9][2]-s.e]
 for(let i=0;i<4;i++){let e=s.e;turn(s,DEFENSA);lost.push(e-s.e)}
 assert.deepEqual(lost,[14,6,6,6,0])
})
test('Sombra · Emboscada esquiva todo',()=>{
 let r=turn(at(SOMBRA,7,{f:2,t:1}),ESPECIAL)
 assert.equal(r.hit,28);assert.equal(r.loss,0)
})
test('Custodia · Égida cura 3 y Plegaria cura 16 y bloquea 14',()=>{
 assert.equal(turn(at(CUSTODIA,0,{h:50}),DEFENSA).cure,3)
 let r=turn(at(CUSTODIA,0,{h:50,f:1,t:1}),TECNICA);assert.equal(r.cure,16);assert.equal(r.loss,7)
})
test('Custodia · Consagrar cura 14 sin pasar el máximo',()=>{
 assert.equal(turn(at(CUSTODIA,0,{f:2,h:50}),ESPECIAL).cure,14)
 assert.equal(turn(at(CUSTODIA,0,{f:2,h:90}),ESPECIAL).cure,4)
})

// Guardianes: v(l,t) es el golpe del patrón, sin rasgos
const v=(l,t)=>levels[l][3][t]
test('Ciervo de luto · repite su patrón de cuatro turnos',()=>{
 assert.deepEqual([0,1,2,3,4].map(t=>intent(at(ERRANTE,0,{t})).d),[8,21,0,10,8])
})
test('Centinela · armadura de 3 siempre',()=>{
 for(let t=0;t<4;t++)assert.equal(intent(at(ERRANTE,1,{t})).armor,3)
 assert.equal(turn(at(ERRANTE,1),GOLPE).hit,10)
})
test('Vigía rojo · +2 por ronda, salvo en reposo',()=>{
 assert.deepEqual([1,5,9,4].map(t=>intent(at(ERRANTE,2,{t})).d),[v(2,1),v(2,1)+2,v(2,1)+4,0])
})
test('Obispo ciego · recupera 8 solo al descansar',()=>{
 let max=levels[3][2]
 assert.equal(turn(at(SOMBRA,3,{t:1,e:40}),DEFENSA).s.e,48)
 assert.equal(turn(at(SOMBRA,3,{t:1,e:max-3}),DEFENSA).regen,3)
 assert.equal(turn(at(SOMBRA,3,{t:0,e:40}),DEFENSA).regen,0)
})
test('Devorador · roba hasta 5, según el daño recibido',()=>{
 for(let [def,steal] of [[0,5],[v(4,0)-2,2],[v(4,0),0]])assert.equal(turn(at(SOMBRA,4,{e:40,def}),DEFENSA).regen,steal)
})
test('Astado negro · +5 desde media vida, salvo en reposo',()=>{
 let half=Math.floor(levels[5][2]/2)
 assert.equal(intent(at(ERRANTE,5,{e:half+1})).d,v(5,0));assert.equal(intent(at(ERRANTE,5,{e:half})).d,v(5,0)+5)
 assert.equal(intent(at(ERRANTE,5,{e:half,t:3})).d,0)
})
test('Caballero de cal · armadura de 6 en turnos impares',()=>{
 assert.deepEqual([0,1,2,3].map(t=>intent(at(ERRANTE,6,{t})).armor),[6,0,6,0])
})
test('Martillo hueco · todo golpe brutal atraviesa 6 de guardia',()=>{
 assert.equal(turn(at(ERRANTE,7,{t:1}),DEFENSA).loss,v(7,1)-15)
 assert.equal(turn(at(ERRANTE,7,{t:2,def:10}),DEFENSA).loss,v(7,2)-10)
 assert.equal(guard(at(ERRANTE,7),19),21);assert.equal(guard(at(ERRANTE,7),20),15)
 assert.equal(guard(at(ERRANTE,8),32),21);assert.equal(guard(at(ERRANTE,7,{z:1}),32),21)
})
test('Prior del vacío · drena 1 de furia solo al descansar',()=>{
 assert.equal(turn(at(ERRANTE,8,{t:2,f:1}),DEFENSA).s.f,1)
 assert.equal(turn(at(ERRANTE,8,{t:2,f:0,h:50}),FRASCO).s.f,0)
 assert.equal(turn(at(ERRANTE,8,{t:0,f:1}),DEFENSA).s.f,2)
})
test('Reina de sal · +6 desde media vida, incluso en reposo',()=>{
 let half=levels[9][2]/2
 assert.equal(intent(at(ERRANTE,9,{e:half+1,t:2})).d,0)
 assert.deepEqual([0,1,2,3].map(t=>intent(at(ERRANTE,9,{e:half,t})).d),[0,1,2,3].map(t=>v(9,t)+6))
})

// Recompensas
test('Recompensas y paso de nivel',()=>{
 let won=over=>at(ERRANTE,0,{e:0,h:40,t:5,...over}),s
 s=won();advance(s,0);assert.deepEqual([s.atk,s.ult,s.h,s.l,s.e,s.t,s.o,s.m,s.y],[15,35,58,1,levels[1][2],0,20,1,0])
 s=won();advance(s,1);assert.deepEqual([s.def,s.max,s.h],[24,107,58])
 s=won();advance(s,2);assert.deepEqual([s.p,s.h],[4,82])
 s=won({h:95});advance(s,2);assert.equal(s.h,100)
})
test('No se avanza con el rival vivo, muerto en combate, ante un caído ni tras el final',()=>{
 for(let s of [at(ERRANTE,0),at(ERRANTE,0,{h:0,e:0}),at(ERRANTE,0,{z:1,e:0}),at(ERRANTE,9,{e:0})]){
  let before={...s};advance(s,0);assert.deepEqual(s,before)
 }
})

// Mapa
test('Mapa · se genera igual con la misma semilla y siempre tiene salida',()=>{
 let count={},foes=new Set()
 for(let g of [1,2,3,1e5,2147483646,...Array.from({length:400},(_,i)=>i*5368709+17)])for(let l=0;l<10;l++){
  let s={...start(0),g,l},{rows,ways,foes:who}=trail(s)
  assert.deepEqual(trail(s),trail({...s}))
  assert(rows.flat().filter(x=>x==='mercader').length<=1)
  for(let row of rows){assert.equal(row.length,3);assert(new Set(row).size>1,'una fila sin nada para elegir');for(let x of row)count[x]=(count[x]??0)+1}
  ways.forEach((to,c)=>{assert.equal(new Set(to).size,2);for(let n of to)assert(n>=0&&n<3&&Math.abs(n-c)<2)})
  if(!l)assert(!rows.flat().some(x=>x==='hoguera'||x==='mercader'))
  who.flat().forEach(z=>{assert(z>=1&&z<=fallen.length);foes.add(z)})
 }
 assert.equal(foes.size,fallen.length)
 let all=Object.values(count).reduce((a,b)=>a+b)
 for(let [kind,min,max] of [['pelea',.22,.38],['duda',.22,.4],['hoguera',.08,.17],['cofre',.08,.17],['mercader',.06,.17]])
  assert(count[kind]/all>min&&count[kind]/all<max,kind+': '+count[kind]/all)
})
test('Mapa · solo se va a paradas unidas y después espera el guardián',()=>{
 let s=start(0,5);assert(!travel(s,3));assert.deepEqual(options(s),[0,1,2])
 Object.assign(s,{y:1,c:0});let open=trail(s).ways[0]
 for(let c of [0,1,2])if(!open.includes(c))assert(!travel(s,c))
 Object.assign(s,{y:2});assert.deepEqual(options(s),[1]);assert(travel(s,1));assert.deepEqual([s.m,s.z,s.e],[0,0,levels[0][2]])
})
test('Mapa · cerca de 1 de cada 5 eventos es una emboscada y no se repiten enseguida',()=>{
 let events=0,ambush=0
 for(let g=1;g<3000;g++){
  let s=start(0,g*715827),c=trail(s).rows[0].indexOf('duda');if(c<0)continue
  travel(s,c);events++;if(s.m===0){ambush++;assert(s.z)}else assert(places[s.v].event)
 }
 assert(events>1000&&Math.abs(ambush/events-.2)<.04,ambush/events)
 let s=start(0,99),seen=[]
 for(let i=0;i<400&&seen.length<7;i++){
  Object.assign(s,{m:1,y:0,g:i+1,z:0});let c=trail(s).rows[0].indexOf('duda');if(c<0)continue
  travel(s,c);if(s.m===2)seen.push(s.v)
 }
 assert.equal(new Set(seen).size,7)
})

// Lugares
test('Lugares · las probabilidades suman 100 y se cumplen',()=>{
 for(let place of places)place.options.forEach(([title,,outs],i)=>{
  assert.equal(outs.reduce((a,[w])=>a+w,0),100,title)
  let got={},n=2000
  for(let j=1;j<=n;j++){let s=visit(place.id,{r:j*1073741,h:50,o:99}),out=choose(s,i);got[out.label]=(got[out.label]??0)+1}
  for(let [w,label] of outs)assert(Math.abs((got[label]??0)/n-w/100)<.05,title+' · '+label+': '+got[label]/n)
 })
})
test('Lugares · lo que dice cada desenlace es lo que pasa',()=>{
 let keys={'daño':'atk','especial':'ult','guardia':'def','sal':'o','frasco':'p','furia':'f','vida máxima':'max'}
 for(let place of places)for(let [,,outs] of place.options)for(let [,label,gain] of outs){
  let said={}
  for(let part of label.split(', ')){let m=part.match(/^([+−])(\d+) (.+)$/),c=part.match(/^cura (\d+)$/i);if(c)said.h=+c[1];else if(m)said[m[3]==='vida'?'h':keys[m[3]]]=(m[1]==='−'?-1:1)*m[2]}
  let real={...gain};delete real.fight;delete real.item
  if('item' in gain)assert.equal(label,gain.item<0?'Un objeto':'Un '+SLOTS[gain.item])
  if(real.max)delete real.h
  assert.deepEqual(said,real,label);assert.equal(!!gain.fight,label==='Emboscada')
 }
})
test('Lugares · hay que poder pagar, y fuera de combate la vida no baja de 1',()=>{
 assert(!choose(visit('mercader',{o:27}),0));let s=visit('mercader',{o:60});assert(choose(s,0));assert.deepEqual([s.o,s.p,s.m],[32,4,2])
 leave(s);assert.equal(s.m,1);assert(!choose(s,0))
 assert(!choose(visit('santuario',{h:12}),0));assert(!choose(visit('peregrino',{p:0}),0))
 for(let r=1;r<60;r++){let t=visit('fuente',{h:3,r:r*7654321});choose(t,0);assert(t.h>=1)}
})
test('Caídos · menos vida que el guardián, sueltan sal y se vuelve al mapa',()=>{
 for(let l=0;l<10;l++)for(let z=1;z<=5;z++){
  let s=at(ERRANTE,l);fight(s,z);assert(s.e<levels[l][2]*.6);assert(foe(s).hits.some(d=>d)&&foe(s).hits.every(Number.isInteger))
 }
 assert.equal(intent(at(ERRANTE,1,{z:5})).armor,2);assert.equal(intent(at(ERRANTE,1,{z:1})).armor,0)
 let s=at(ERRANTE,2,{z:3,y:1,e:0,r:77}),got=loot(s)
 assert(got.salt>=16&&got.salt<=28);assert.deepEqual([s.o,s.m,s.z,s.l],[got.salt,1,0,2]);assert(!loot(s))
})

// Objetos
const num=id=>objects.findIndex(o=>o.id===id)+1
const wearing=(s,...ids)=>{for(let id of ids)wear(s,num(id),1);return s}
test('Objetos · cinco por espacio, con nombre, dibujo y efecto propios',()=>{
 assert.equal(objects.length,15);assert.equal(new Set(objects.map(o=>o.name)).size,15)
 for(let i=0;i<3;i++)assert.equal(objects.filter((_,n)=>slotOf(n+1)===i).length,5)
 let words={atk:'golpe',ult:'especial',def:'guardia',max:'vida máxima'}
 for(let {gain,note} of objects)for(let key in gain)assert(note.includes(words[key]?'+'+gain[key]+' '+words[key]:String(gain[key])),note)
})
test('Objetos · precio de venta y guardianes que los dejan',()=>{assert.equal(SCRAP,12);assert.deepEqual(GIFT,[0,3,6])})
test('Objetos · equipar, cambiar y vender',()=>{
 let s=start(ERRANTE);s.n=num('espada');assert(take(s,true));assert.deepEqual([s.atk,s.w,s.n,s.o],[16,num('espada'),0,0])
 s.n=num('guadana');assert.equal(take(s,true).sold,num('espada'));assert.deepEqual([s.atk,s.ult,s.w,s.o],[14,38,num('guadana'),SCRAP])
 s.n=num('daga');take(s,false);assert.deepEqual([s.w,s.o],[num('guadana'),2*SCRAP]);assert(!take(s,true))
 // Sacarse el yelmo no deja más vida que el máximo
 s.n=num('yelmo');take(s,true);assert.deepEqual([s.max,s.h],[114,114]);s.n=num('cota');take(s,true);assert.deepEqual([s.max,s.h,s.def],[100,100,25])
})
test('Objetos · con uno en la mano hay que decidir antes de seguir',()=>{
 let s=start(ERRANTE);s.n=1;assert(!travel(s,0));assert(!play(at(ERRANTE,0,{n:1}),GOLPE));s=visit('mercader',{o:99,n:1});assert(!choose(s,0));leave(s);assert.equal(s.m,2)
})
test('Objetos · armas',()=>{
 assert.equal(turn(wearing(at(ERRANTE,0,{h:50,t:2}),'daga'),GOLPE).cure,2);assert.equal(turn(wearing(at(ERRANTE,0,{h:50,t:2}),'daga'),DEFENSA).cure,0)
 assert.equal(turn(wearing(at(ERRANTE,1),'maza'),GOLPE).hit,15)
 let half=Math.floor(levels[3][2]/2)
 assert.equal(turn(wearing(at(ERRANTE,3,{e:half}),'cuchilla'),GOLPE).hit,18);assert.equal(turn(wearing(at(ERRANTE,3,{e:half+1}),'cuchilla'),GOLPE).hit,13)
 // El Tributo no pega, tampoco con la cuchilla
 assert.equal(turn(wearing(at(VERDUGO,0,{e:9}),'cuchilla'),TECNICA).hit,0)
})
test('Objetos · armaduras',()=>{
 assert.equal(turn(wearing(at(SOMBRA,0),'peto'),DEFENSA).back,2);assert.equal(turn(wearing(at(SOMBRA,0,{t:2}),'peto'),DEFENSA).back,0)
 assert.equal(turn(wearing(at(ERRANTE,0),'capa'),GOLPE).loss,7);assert.equal(soak(wearing(at(ERRANTE,0),'capa'),0),0)
 assert.equal(turn(wearing(at(ERRANTE,0,{t:1}),'escudo'),GOLPE).loss,17);assert.equal(turn(wearing(at(ERRANTE,0),'escudo'),GOLPE).loss,8)
})
test('Objetos · amuletos',()=>{
 let s=wearing(at(ERRANTE,0),'brasa');fight(s,1);assert.equal(s.f,1);s.f=3;fight(s,0);assert.equal(s.f,3)
 assert.equal(turn(wearing(at(ERRANTE,0,{h:20,t:2}),'caliz'),FRASCO).cure,48)
 let r=turn(wearing(at(ERRANTE,0,{h:50,e:5}),'rosario'),GOLPE);assert.deepEqual([r.cure,r.s.h],[6,56])
 s=wearing(at(ERRANTE,1,{e:0}),'moneda');advance(s,0);assert.equal(s.o,29)
 r=turn(wearing(at(ERRANTE,0,{t:1,h:5}),'vela'),GOLPE);assert.deepEqual([r.saved,r.s.h,r.s.j],[true,20,0])
 r.s.t=1;r.s.h=5;assert.equal(turn(r.s,GOLPE).s.h,0)
 // La moneda también suma con los caídos y el rosario no revive
 let coin=wearing(at(ERRANTE,2,{z:3,y:1,e:0,r:77}),'moneda'),bare=at(ERRANTE,2,{z:3,y:1,e:0,r:77});assert.equal(loot(coin).salt,loot(bare).salt+9)
 assert.equal(turn(wearing(at(ERRANTE,0,{t:1,h:5}),'rosario'),GOLPE).s.h,0)
})
test('Objetos · no se repiten hasta verlos todos y nunca sale el que llevás',()=>{
 let s=start(ERRANTE,77),seen=[]
 for(let i=0;i<15;i++){find(s);seen.push(s.n);take(s,i%2)}
 assert.equal(new Set(seen).size,15)
 for(let i=0;i<200;i++){let before=worn(s);find(s);assert(objects[s.n-1]&&!before.includes(s.n));take(s,i%3)}
 for(let i=0;i<60;i++){find(s,0);assert.equal(slotOf(s.n),0);take(s,true)}
})
test('Objetos · los dejan algunos guardianes y cerca del 30% de los caídos',()=>{
 for(let l=0;l<9;l++){let s=at(ERRANTE,l,{e:0});advance(s,0);assert.equal(!!s.n,GIFT.includes(l));assert.deepEqual(restore(JSON.stringify(s)),s)}
 let n=0;for(let r=1;r<=2000;r++)if(loot(at(ERRANTE,2,{z:3,y:1,e:0,r:r*1073741})).found)n++
 assert(Math.abs(n/2000-.3)<.04,n/2000)
})
test('Objetos · el mercader trae dos distintos y cada uno se compra una vez',()=>{
 let shops=0
 for(let g=1;g<400;g++){
  let s={...start(0,g*715827),l:3,o:200},c=trail(s).rows[0].indexOf('mercader');if(c<0)continue
  travel(s,c);shops++;let list=offers(s);assert.equal(list.length,4);assert.notEqual(list[2][0],list[3][0])
  let [name,{o:price}]=list[g%2+2];assert(choose(s,g%2+2));assert.equal(objects[s.n-1].name,name);assert.equal(s.o,200-price);assert.equal(s.m,2);assert(s.x>>s.n&1)
  assert(!choose(s,0));take(s,true);assert(!offers(s).some(o=>o[0]===name));assert.equal(offers(s).length,3);assert.deepEqual(restore(JSON.stringify(s)),s)
 }
 assert(shops>50)
 // Con uno solo sin ver igual trae dos
 for(let g=1,n=0;n<20;g++){
  let s={...start(0,g*715827),l:3,x:65534&~(1<<7)},c=trail(s).rows[0].indexOf('mercader');if(c<0)continue
  n++;travel(s,c);let two=[s.q>>4,s.q&15];assert(two.includes(7)&&two.every(n=>n)&&two[0]!==two[1])
 }
})

// Guardado
test('Guardado · conserva una partida a mitad de camino',()=>{
 let s=at(SOMBRA,0,{e:0,h:40});advance(s,1);travel(s,0)
 assert.deepEqual(restore(JSON.stringify(s)),s)
})
test('Guardado · descarta datos rotos',()=>{
 for(let text of [null,'','{','null','[]','7'])assert.equal(restore(text),null)
 for(let bad of [{k:9},{l:10},{l:-1},{h:101},{h:-1},{h:'50'},{e:50},{f:4},{p:null},{atk:1.5},{max:0,h:0},{m:3},{z:6},{y:3},{c:3},{v:99},{g:0},{r:0},{r:2147483647},{o:-1},{w:6},{b:1},{j:16},{n:16},{m:0,n:1},{q:999},{x:-1},{x:65536},{w:1,atk:2}])
  assert.equal(restore(JSON.stringify({...start(0),...bad})),null,JSON.stringify(bad))
})

test('Guardado · una partida anterior al mapa sigue en su pelea',()=>{
 let old={k:3,max:89,h:40,atk:16,def:20,ult:32,f:2,p:1,l:4,t:3,e:60,total:31},s=restore(JSON.stringify(old))
 for(let key in old)assert.equal(s[key],old[key],key)
 assert.deepEqual([s.m,s.z],[0,0]);assert(play(s,GOLPE))
 s.e=0;advance(s,0);assert.equal(s.m,1);assert(travel(s,0));assert.deepEqual(restore(JSON.stringify(s)),s)
})

test('Guardado · una partida anterior a los objetos empieza sin ninguno',()=>{
 let old={...start(2,9),l:3,m:1};for(let key of ['w','b','j','n','x','q'])delete old[key]
 let s=restore(JSON.stringify(old));assert(s);assert.deepEqual(worn(s),[0,0,0]);assert.equal(s.l,3);assert(travel(s,0))
})

if(failed){console.error(failed+' pruebas fallaron');process.exitCode=1}
else console.log('Todas las pruebas pasaron')
