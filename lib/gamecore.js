/* Генерация колод (та же, что в исходной игре). Данные вопросов приходят в расшифрованном виде. */
module.exports=function(data){const {D,SIT,QUO,CH,REL,FQ}=JSON.parse(JSON.stringify(data));
const MAP={"КПГ":"ОРПП/КПГ","ОРПП":"ОРПП/КПГ","БДМ":"ОКП/БДМ","ОКП":"ОКП/БДМ"},mp=x=>MAP[x]||x,uq=a=>[...new Set(a.map(mp))];
SIT.forEach(q=>{q.a=uq(q.a)});QUO.forEach(q=>{q.a=mp(q.a)});
for(const k of Object.keys(REL)){const r=REL[k],K=mp(k);delete REL[k];REL[K]={g:uq(r.g).filter(x=>x!==K),p:uq(r.p).filter(x=>x!==K),w:uq(r.w).filter(x=>x!==K)}}
for(const k of Object.keys(FQ))if(MAP[k]){FQ[MAP[k]]=FQ[k];delete FQ[k]}
const FD=Object.keys(FQ);
const BARS={
timer:{t:"Внезапное испытание",d:"Ведущий объявил внезапное испытание: следующую комнату нужно пройти за 2 минуты 30 секунд, иначе команда выбывает из раунда как за ошибку.",b:"Принять испытание"},
choice:{t:"Потерян пропуск",d:"Без пропуска на следующий раунд не попасть. Можно заплатить 60 баллов за новый пропуск или пройти испытание: один вопрос без права на ошибку (ошибка — минус 100).",b:"Испытание"},
wait:{t:"Перерыв между раундами",d:"Игроки отдыхают 4 минуты. Используйте время: распределите роли и обсудите стратегию на следующую игру.",b:"Отдыхаем"},
nohint:{t:"Правила изменились",d:"Организаторы поменяли правила: в следующих двух комнатах подсказки недоступны.",b:"Принято, играем дальше"},
extra:{t:"Дополнительный раунд",d:"Ответьте на дополнительный вопрос без ошибки — только тогда маршрут откроется. Ошибка закрывает раунд на 3 минуты.",b:""},
team:{t:"Найди союзников",d:"Соберите на листе подписи трёх союзников из трёх разных отделов, не из вашей команды. Каждый должен одной фразой сказать, чем занимается его отдел. Покажите лист ведущему — он введёт код ведущего. Награда +50 баллов.",b:""}
};
const BT=["timer","choice","team","wait","nohint","extra"],BROOMS=[2,4,7,10];
const PAT=["chain","multi","sit","field","odd","quote","sit","field","multi","quote","sit","field"];
const TL={chain:"Цепочка",multi:"Сеть связей",sit:"Ситуация",quote:"Чьи слова?",odd:"Кто лишний",field:"Полевое задание",bridge:"Стеклянный мост"};
const GN=["","Красный свет, зелёный свет","Соты","Перетягивание каната","Шарики","Стеклянный мост"],RL=90,BETS=[0,50,100,200],TUG=60,BSTEPS=8;
const PTS={chain:150,multi:120,sit:80,quote:100,odd:80,field:150,bridge:300},MULT=[1,.6,.3,.1],LOCK=[3,6,10];

/* ---------- Генерация колод ---------- */
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuf(arr,seed){const a=arr.slice(),R=rng(seed);for(let i=a.length-1;i>0;i--){const j=(R()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const ALL=Object.keys(D);
function related(x){const s=new Set([x,"ДЧР","РУК","ОАРП"]);const r=REL[x];if(r)for(const k of ["g","p","w"])r[k].forEach(v=>s.add(v));for(const [y,ry] of Object.entries(REL))if(ry.g.includes(x)||ry.p.includes(x)||ry.w.includes(x))s.add(y);return s}
const MULTI=[],ODD=[];
Object.entries(REL).forEach(([x,r],n)=>{const far=ALL.filter(v=>!related(x).has(v));
 [["g","От каких отделов %X получает задачи?"],["p","Кому %X передаёт задачи или результаты работы?"],["w","С кем %X взаимодействует в работе?"]].forEach(([k,q],m)=>{
  const ok=shuf(r[k],n*7+m).slice(0,3);if(ok.length<2)return;const bad=shuf(far,n*11+m).slice(0,6-ok.length);if(bad.length<6-ok.length)return;
  MULTI.push({s:q.replace("%X",x+" ("+D[x][0]+")"),ok,opts:shuf([...ok,...bad],n*13+m)})});
 if(r.w.length>=3)for(let v=0;v<Math.min(3,r.w.length-2);v++){const three=shuf(r.w,n*17+v).slice(0,3),odd=shuf(far,n*19+v)[0];if(odd)ODD.push({s:`Три из этих подразделений ${x} (${D[x][0]}) называет своими партнёрами по работе. Кто лишний?`,a:odd,opts:shuf([...three,odd],n*23+v)})}});
const SITs=shuf(SIT,5),QUOs=shuf(QUO,6),MULs=shuf(MULTI,7),ODDs=shuf(ODD,8);
function deck(i,own){const FDx=FD.filter(d=>d!==own);const c={sit:0,quote:0,multi:0,field:0,odd:0,chain:0},need={sit:3,quote:2,multi:2,field:3,odd:1,chain:1};
 const rooms=PAT.map(t=>{const j=c[t]++,idx=i*need[t]+j;
  if(t==="sit")return{t,q:SITs[idx%SITs.length]};if(t==="quote")return{t,q:QUOs[idx%QUOs.length]};if(t==="multi")return{t,q:MULs[idx%MULs.length]};
  if(t==="odd")return{t,q:ODDs[idx%ODDs.length]};if(t==="chain"){const ch=CH[i%CH.length];return{t,q:{s:ch.t,i:ch.i,sh:shuf(ch.i,i*29+3)}}}
  const dep=FDx[(i*3+j*4)%FDx.length];return{t,q:{d:dep,s:FQ[dep]}}});
 const used=new Set(rooms.filter(r=>r.t==="sit").map(r=>r.q.s)),spare=SITs.filter(q=>!used.has(q.s));
 const steps=shuf(spare,i*41+7).slice(0,BSTEPS).map((q,j)=>{const a=q.a[0],b=shuf(ALL.filter(x=>!q.a.includes(x)&&x!=="РУК"),i*53+j)[0],left=rng(i*61+j)()<0.5;return{s:q.s,a:q.a,L:left?a:b,R:left?b:a}});
 rooms.push({t:"bridge",q:{steps}});
 const bars={};BROOMS.forEach((k,j)=>{bars[k]={t:BT[(i+j)%BT.length],q:spare[(i*2+j)%spare.length]}});
 return{rooms,bars}}


return {D,ALL,FD,FQ,BARS,deck}};
