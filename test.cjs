const fs=require('fs'),assert=require('node:assert')
const src=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('const $=')[0]
eval(src+`
for(let k=0;k<5;k++){
 let s=start(k)
 for(let l=0;l<10;l++){
 assert.equal(s.l,l)
 assert(model(k,false,l).length>100&&model(k,true,l).length>100)
 for(let j=0;j<100&&s.h&&s.e;j++){
 let {d,armor}=intent(s)
 let i=s.e<=s.atk-armor?0:s.f>=2&&s.e<=s.ult-armor?2:s.h<=s.max-36&&s.p&&d<9?3:s.k===3&&s.f>=2&&d>=14?2:d>=19?1:s.f>=2?2:0
 assert(play(s,i))
 }
 assert(s.h&&s.e===0,classes[k][0]+' '+l)
 if(l<9)advance(s,s.h<35?2:l%3===1?1:0)
 }
 console.log(classes[k][0],s.total,s.h)
 s=start(k);assert(!play(s,2));assert(!play(s,3));s.def=0;while(s.h)play(s,1);assert(!s.h)
}`)
