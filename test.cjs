const fs=require('fs'),assert=require('node:assert')
const src=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('const $=')[0]
const {classes,levels,start,intent,guard,play,advance,restore,model}=new Function(src+';return {classes,levels,start,intent,guard,play,advance,restore,model}')()

let failed=0
function test(name,fn){
 try{fn();console.log('ok  ',name)}catch(e){failed++;console.error('FALLA',name,'\n',e.message)}
}
const CORTE=0,GUARDIA=1,ESPECIAL=2,FRASCO=3
const [ERRANTE,ORACULO,VERDUGO,SOMBRA,CUSTODIA]=[0,1,2,3,4]
// Estado de la clase k en el nivel l (desde 0), con los cambios indicados
const at=(k,l,over={})=>({...start(k),l,e:levels[l][2],...over})
// Juega una acción y devuelve el resultado junto con el estado final
const turn=(s,i)=>{let r=play(s,i);assert(r,'la acción debería ser válida');return {...r,s}}

// Recorridos completos
for(let k=0;k<5;k++)test('Victoria completa · '+classes[k][0],()=>{
 let s=start(k)
 for(let l=0;l<10;l++){
  assert.equal(s.l,l)
  assert(model(k,false,l).length>100&&model(k,true,l).length>100)
  for(let j=0;j<100&&s.h&&s.e;j++){
   let {d,armor}=intent(s)
   let i=s.e<=s.atk-armor?0:s.f>=2&&s.e<=s.ult-armor?2:s.h<=s.max-36&&s.p&&d<9?3:s.k===3&&s.f>=2&&d>=14?2:d>=19?1:s.f>=2?2:0
   assert(play(s,i))
  }
  assert(s.h&&s.e===0,'cae en el nivel '+(l+1))
  if(l<9)advance(s,s.h<35?2:l%3===1?1:0)
 }
})
test('Derrota',()=>{
 let s=start(ERRANTE);s.def=0
 for(let j=0;j<100&&s.h;j++)play(s,GUARDIA)
 assert.equal(s.h,0);assert(!play(s,CORTE))
})

test('Modelos · 15 figuras distintas, sin coordenadas rotas y dentro de la escena',()=>{
 let seen=new Set()
 for(let i=0;i<15;i++){
  let faces=i<5?model(i,false,0):model(0,true,i-5),name=i<5?classes[i][0]:levels[i-5][1]
  assert(faces.length<900,name+': demasiadas caras')
  for(let [color,points] of faces){
   assert.match(color,/^[0-9a-f]{6}$/,name);assert(points.length>2,name)
   for(let [x,y,z] of points)assert(Math.abs(x)<1.6&&y>-.15&&y<3.2&&Math.abs(z)<2.2,name+': '+[x,y,z])
  }
  seen.add(JSON.stringify(faces))
 }
 assert.equal(seen.size,15)
})

// Acciones comunes
test('Corte daña y da 1 de furia',()=>{
 let r=turn(at(ERRANTE,0),CORTE)
 assert.equal(r.hit,13);assert.equal(r.loss,8);assert.equal(r.s.f,1)
})
test('Guardia bloquea, no daña y la furia llega hasta 3',()=>{
 let r=turn(at(ERRANTE,0,{t:1,def:15,f:3}),GUARDIA)
 assert.equal(r.hit,0);assert.equal(r.loss,6);assert.equal(r.s.f,3)
})
test('Especial cuesta 2 de furia y no sale con menos',()=>{
 assert(!play(at(ERRANTE,0,{f:1}),ESPECIAL))
 assert.equal(turn(at(ERRANTE,0,{f:3}),ESPECIAL).s.f,1)
})
test('Frasco cura 36, se gasta y exige estar herido',()=>{
 let r=turn(at(ERRANTE,0,{h:20,t:2}),FRASCO)
 assert.equal(r.cure,36);assert.equal(r.s.h,56);assert.equal(r.s.p,2)
 assert.equal(turn(at(ERRANTE,0,{h:90,t:2}),FRASCO).s.h,100)
 assert(!play(at(ERRANTE,0),FRASCO));assert(!play(at(ERRANTE,0,{h:20,p:0}),FRASCO))
})
test('Matar al rival cancela su ataque',()=>{
 let r=turn(at(ERRANTE,0,{t:1,e:13}),CORTE)
 assert.equal(r.s.e,0);assert.equal(r.loss,0)
})

// Clases
test('Errante · Estocada bloquea 10',()=>{
 let r=turn(at(ERRANTE,0,{f:2,t:1}),ESPECIAL)
 assert.equal(r.hit,31);assert.equal(r.loss,11)
})
test('Oráculo · Nova ignora la armadura, su Corte no',()=>{
 assert.equal(turn(at(ORACULO,6,{f:2}),ESPECIAL).hit,41)
 assert.equal(turn(at(ORACULO,6),CORTE).hit,5)
})
test('Verdugo · Ejecución suma 14 desde media vida',()=>{
 assert.equal(turn(at(VERDUGO,3,{f:2,e:40}),ESPECIAL).hit,33)
 assert.equal(turn(at(VERDUGO,3,{f:2,e:39}),ESPECIAL).hit,47)
})
test('Sombra · Emboscada esquiva todo',()=>{
 let r=turn(at(SOMBRA,7,{f:2,t:1}),ESPECIAL)
 assert.equal(r.hit,28);assert.equal(r.loss,0)
})
test('Custodia · Consagrar cura 14 sin pasar el máximo',()=>{
 assert.equal(turn(at(CUSTODIA,0,{f:2,h:50}),ESPECIAL).cure,14)
 assert.equal(turn(at(CUSTODIA,0,{f:2,h:90}),ESPECIAL).cure,4)
})

// Guardianes
test('Ciervo de luto · repite su patrón de cuatro turnos',()=>{
 assert.deepEqual([0,1,2,3,4].map(t=>intent(at(ERRANTE,0,{t})).d),[8,21,0,10,8])
})
test('Centinela · armadura de 3 siempre',()=>{
 for(let t=0;t<4;t++)assert.equal(intent(at(ERRANTE,1,{t})).armor,3)
 assert.equal(turn(at(ERRANTE,1),CORTE).hit,10)
})
test('Vigía rojo · +2 por ronda, salvo en reposo',()=>{
 assert.deepEqual([1,5,9,4].map(t=>intent(at(ERRANTE,2,{t})).d),[26,28,30,0])
})
test('Obispo ciego · recupera 8 solo al descansar',()=>{
 assert.equal(turn(at(ERRANTE,3,{t:1,e:40}),GUARDIA).s.e,48)
 assert.equal(turn(at(ERRANTE,3,{t:1,e:75}),GUARDIA).regen,3)
 assert.equal(turn(at(ERRANTE,3,{t:0,e:40}),GUARDIA).regen,0)
})
test('Devorador · roba hasta 5, según el daño recibido',()=>{
 assert.equal(turn(at(ERRANTE,4,{e:40,def:0}),GUARDIA).regen,5)
 assert.equal(turn(at(ERRANTE,4,{e:40,def:16}),GUARDIA).regen,2)
 assert.equal(turn(at(ERRANTE,4,{e:40,def:18}),GUARDIA).regen,0)
})
test('Astado negro · +5 desde media vida, salvo en reposo',()=>{
 assert.equal(intent(at(ERRANTE,5,{e:48})).d,10)
 assert.equal(intent(at(ERRANTE,5,{e:47})).d,15)
 assert.equal(intent(at(ERRANTE,5,{e:47,t:3})).d,0)
})
test('Caballero de cal · armadura de 6 en turnos impares',()=>{
 assert.deepEqual([0,1,2,3].map(t=>intent(at(ERRANTE,6,{t})).armor),[6,0,6,0])
})
test('Martillo hueco · todo golpe brutal atraviesa 6 de guardia',()=>{
 assert.equal(turn(at(ERRANTE,7,{t:1}),GUARDIA).loss,18)
 assert.equal(turn(at(ERRANTE,7,{t:3}),GUARDIA).loss,6)
 assert.equal(turn(at(ERRANTE,7,{t:2,def:10}),GUARDIA).loss,4)
 assert.equal(guard(at(ERRANTE,7),19),21);assert.equal(guard(at(ERRANTE,7),20),15)
 assert.equal(guard(at(ERRANTE,8),32),21)
})
test('Prior del vacío · drena 1 de furia solo al descansar',()=>{
 assert.equal(turn(at(ERRANTE,8,{t:2,f:1}),GUARDIA).s.f,1)
 assert.equal(turn(at(ERRANTE,8,{t:2,f:0,h:50}),FRASCO).s.f,0)
 assert.equal(turn(at(ERRANTE,8,{t:0,f:1}),GUARDIA).s.f,2)
})
test('Reina de sal · +6 desde media vida, incluso en reposo',()=>{
 assert.equal(intent(at(ERRANTE,9,{e:78,t:2})).d,0)
 assert.deepEqual([0,1,2,3].map(t=>intent(at(ERRANTE,9,{e:77,t})).d),[21,36,6,27])
})

// Recompensas
test('Recompensas y paso de nivel',()=>{
 let won=over=>at(ERRANTE,0,{e:0,h:40,t:5,...over}),s
 s=won();advance(s,0);assert.deepEqual([s.atk,s.ult,s.h,s.l,s.e,s.t],[15,35,58,1,62,0])
 s=won();advance(s,1);assert.deepEqual([s.def,s.max,s.h],[24,107,58])
 s=won();advance(s,2);assert.deepEqual([s.p,s.h],[4,82])
 s=won({h:95});advance(s,2);assert.equal(s.h,100)
})
test('No se avanza con el rival vivo, muerto en combate ni tras el final',()=>{
 for(let s of [at(ERRANTE,0),at(ERRANTE,0,{h:0,e:0}),at(ERRANTE,9,{e:0})]){
  let before={...s};advance(s,0);assert.deepEqual(s,before)
 }
})

// Guardado
test('Guardado · conserva una partida a mitad de camino',()=>{
 let s=at(SOMBRA,0,{e:0,h:40});advance(s,1);play(s,CORTE)
 assert.deepEqual(restore(JSON.stringify(s)),s)
})
test('Guardado · descarta datos rotos',()=>{
 for(let text of [null,'','{','null','[]','7'])assert.equal(restore(text),null)
 for(let bad of [{k:9},{l:10},{l:-1},{h:101},{h:-1},{h:'50'},{e:50},{f:4},{p:null},{atk:1.5},{max:0,h:0}])
  assert.equal(restore(JSON.stringify({...start(0),...bad})),null,JSON.stringify(bad))
})

if(failed){console.error(failed+' pruebas fallaron');process.exitCode=1}
else console.log('Todas las pruebas pasaron')
