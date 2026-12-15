/* HTML-страницы. Значения экранируются: h() для HTML, J() для JSON внутри <script>. */
const h=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const J=v=>JSON.stringify(v).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
exports.loginPage=({err,csrf,login})=>`<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Вход — Экспедиция Evolet</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link href="https://fonts.googleapis.com/css2?family=Russo+One&family=Inter:wght@400;500;600;700&family=Share+Tech+Mono&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;--bg:#0e0f12;--ink:#f4f3ee;--mut:#a8abb3;--co:#61CE70;--on-co:#10291a;--co2:#7fdc8c;--pk:#ff2d78;--pk2:#ff6a9d;--line:#30333b;--red:#ff6a3d;--card:#17191d}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(rgba(6,7,9,.30),rgba(6,7,9,.55)),url(/bg-bridge.svg) center/cover no-repeat fixed,#07080a;color:var(--ink);font:16px/1.5 Inter,system-ui,sans-serif;padding:20px;font-synthesis:none}
.box{width:min(440px,100%);background:rgba(18,19,23,.86);backdrop-filter:blur(8px);border:1.5px solid rgba(255,255,255,.12);border-radius:6px;padding:34px;display:grid;gap:18px;box-shadow:0 30px 80px rgba(0,0,0,.6);position:relative}.box::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:linear-gradient(90deg,var(--co),var(--pk));border-radius:6px 6px 0 0}
.inv{font:13px/1 'Share Tech Mono',monospace;letter-spacing:.32em;text-transform:uppercase;color:var(--pk2)}
.tag{font:13px/1.4 'Share Tech Mono',monospace;letter-spacing:.12em;color:var(--mut);text-align:center}
h1{font:800 30px/1.1 'Russo One',Inter,sans-serif;margin:0}p{margin:0;color:var(--mut);font-size:15px}
label{display:grid;gap:6px;font-size:14px;font-weight:600}
input{font:16px Inter,sans-serif;min-height:48px;padding:10px 14px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink)}
input:focus-visible,button:focus-visible{outline:3px solid var(--co2);outline-offset:2px}
button{min-height:50px;border:0;border-radius:12px;background:var(--co);color:var(--on-co);font:700 17px 'Russo One',Inter,sans-serif;cursor:pointer}
.err{background:#2a120b;border-left:4px solid var(--red);border-radius:10px;padding:12px 14px;font-size:15px}
</style></head><body>
<form class="box" method="post" action="/login" autocomplete="off">
  <div><div class="inv">Приглашение на игру</div><h1 style="margin-top:14px">Экспедиция Evolet</h1><p style="margin-top:14px">Вы получили приглашение. Войдите под логином команды — игра скоро начнётся.</p></div>
  ${err?`<div class="err" role="alert">${h(err)}</div>`:""}
  <input type="hidden" name="csrf" value="${h(csrf)}">
  <label>Логин<input name="login" required autofocus value="${h(login)}" autocapitalize="none" spellcheck="false"></label>
  <label>Пароль<input name="password" type="password" required inputmode="numeric"></label>
  <button type="submit">Войти в игру</button>
  <div class="tag">14 команд · 5 игр · 1 банк призов</div>
</form></body></html>
`;
exports.gamePage=({csrf,D,GN})=>`<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Экспедиция Evolet</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link href="https://fonts.googleapis.com/css2?family=Russo+One&family=Inter:wght@400;500;600;700&family=Share+Tech+Mono&display=swap" rel="stylesheet">
<style>
/* VOICE: игровой, но деловой — экспедиция по собственной компании.
   IDEA: план этажа / чертёж лабиринта с зонами, замками и сейфом.
   PICTURE: лабиринт команды с туманом, комнатами-отделами, барьерами и жетоном-молекулой.
   COLOUR and TYPE: тёмная арена (#0E0F12), зелёный компании #61CE70 + неоновый розовый #FF2D78; Russo One, Inter, Share Tech Mono для таймеров. Фон — соты, на входе — стеклянный мост (оригинальные SVG в public/).
   LAYOUT: полоса статуса, лабиринт слева, карточка комнаты справа, ниже таблица и справочник. */
:root{color-scheme:dark;--bg:#0e0f12;--ink:#f4f3ee;--mut:#a8abb3;--co:#61CE70;--on-co:#10291a;--co2:#7fdc8c;--pk:#ff2d78;--pk2:#ff6a9d;--pale:#1d1f24;--line:#30333b;--red:#ff6a3d;--red2:#ff8a63;--ok:#2fd3a7;--fog:#15171b;--card:#17191d}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:radial-gradient(1100px 520px at 12% -8%,rgba(255,45,120,.13),transparent 62%),radial-gradient(1000px 520px at 92% -6%,rgba(97,206,112,.13),transparent 62%),url(/bg-honeycomb.svg),var(--bg);background-attachment:fixed;color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif;overflow-x:clip;font-synthesis:none}
h1,h2,h3{font-family:'Russo One',Inter,sans-serif;line-height:1.05;text-wrap:balance;margin:0}
.band{padding:clamp(20px,3vw,40px) max(5vw,16px)}.wrap{max-width:1240px;margin:0 auto}
button{font:inherit;cursor:pointer}button:disabled{cursor:not-allowed}
button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid var(--co2);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style>
</head>
<body>

<style>
.top{background:rgba(10,11,13,.82);backdrop-filter:blur(6px);color:#fff;border-bottom:4px solid;border-image:linear-gradient(90deg,var(--co),var(--pk)) 1}
.top .wrap{display:flex;flex-wrap:wrap;gap:12px 32px;align-items:center;justify-content:space-between}
.top h1{font-size:clamp(30px,4.6vw,50px);font-weight:800}
.top p{margin:8px 0 0;color:#dbe3ff;max-width:62ch}
.stat{display:flex;flex-wrap:wrap;gap:8px 22px;font-size:14px;color:#dbe3ff}
.stat b{display:block;color:#fff;font-family:'Russo One',Inter,sans-serif;font-size:22px;font-variant-numeric:tabular-nums;white-space:nowrap}
.wb{min-height:44px;padding:8px 16px;border-radius:10px;border:1.5px solid #ffffff88;background:transparent;color:#fff;font-weight:600}
</style>
<header class="top band"><div class="wrap" id="top"><div><h1>Экспедиция Evolet</h1><p>Загрузка…</p></div></div></header>

<style>
.game{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:clamp(16px,2.5vw,32px);align-items:start}
@media(max-width:900px){.game{grid-template-columns:minmax(0,1fr)}}
.board{background:var(--pale);border-radius:16px;padding:clamp(10px,1.6vw,20px)}
.board svg{display:block;width:100%;height:auto}
.tray{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;align-items:center;font-size:14px;color:var(--mut)}
.tile{width:34px;height:40px;border-radius:8px;display:grid;place-items:center;font-family:'Russo One',Inter,sans-serif;font-weight:800;font-size:20px;background:var(--co);color:var(--on-co)}
.tile.q{background:transparent;border:1.5px dashed var(--line);color:var(--mut)}
.panel{background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:clamp(18px,2.4vw,28px);display:flex;flex-direction:column;gap:16px}
.panel h2{font-size:clamp(24px,2.6vw,32px);font-weight:400}
.panel{box-shadow:0 18px 50px rgba(0,0,0,.35)}
.panel.lockp{border-color:var(--pk);box-shadow:0 0 0 1px var(--pk),0 0 44px rgba(255,45,120,.25)}
.lockp h2{color:var(--pk2)}
.board{box-shadow:inset 0 0 0 1px var(--line)}
.lbl{font-size:13px;font-weight:600;color:var(--co2)}
.sit{font-size:17px;margin:0}.small{font-size:14px;color:var(--mut);margin:0}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{min-height:44px;padding:8px 12px;border-radius:10px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);font-weight:700;font-family:'Russo One',Inter,sans-serif;font-size:15px}
.chip[aria-pressed=true]{background:var(--co);border-color:var(--co);color:var(--on-co)}
.chip.x{opacity:.3;text-decoration:line-through}
.opt{display:flex;gap:12px;align-items:center;width:100%;min-height:52px;padding:10px 14px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);text-align:left}
.opt[aria-pressed=true]{border-color:var(--co2);background:var(--pale)}
.opt .n{flex:none;width:30px;height:30px;border-radius:8px;display:grid;place-items:center;background:var(--pale);color:var(--co2);font-weight:800;font-family:'Russo One',Inter,sans-serif}
.opt.used{opacity:.35}
.list{display:grid;gap:8px}
.msg{border-radius:12px;padding:14px 16px;font-size:15px}
.msg b{display:block;font-family:'Russo One',Inter,sans-serif;font-size:16px;margin-bottom:4px}
.msg.dead{background:light-dark(#fff0eb,#2a120b);border-left:4px solid var(--red)}
.msg.key{background:light-dark(#e9f7f0,#0d2219);border-left:4px solid var(--ok)}
.msg.info{background:var(--pale);border-left:4px solid var(--co2)}
.bar{background:light-dark(#fff3ee,#241109);border:2px solid var(--red);border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px}
.bar h3{font-size:24px;color:var(--red2)}
.go{min-height:48px;padding:10px 20px;border:0;border-radius:12px;background:var(--co);color:var(--on-co);font-weight:700;font-family:'Russo One',Inter,sans-serif;font-size:17px}
.go.ghost{background:transparent;color:var(--co2);border:1.5px solid var(--line)}
.go.warn{background:var(--red)}
.go:disabled{opacity:.45}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.field{display:grid;gap:6px;font-size:14px;font-weight:600}
input,select{font:16px Inter,sans-serif;min-height:46px;padding:9px 12px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);width:100%}
.big{font-family:'Russo One',Inter,sans-serif;font-weight:800;font-size:clamp(40px,6vw,56px);color:var(--co2);line-height:1}
.clock{font-family:'Share Tech Mono',monospace;font-weight:400;font-size:42px;letter-spacing:.04em;text-shadow:0 0 18px rgba(255,106,61,.5);color:var(--red2);font-variant-numeric:tabular-nums}
.teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.tcard{display:flex;flex-direction:column;gap:4px;align-items:flex-start;padding:16px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);text-align:left;min-height:96px}
.tcard b{font-family:'Russo One',Inter,sans-serif;font-size:19px}.tcard span{font-size:14px;color:var(--mut)}
.toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 18px;border-radius:10px;font-size:15px;z-index:9;max-width:90vw}
.rules{margin:0;padding-left:20px;font-size:15px;display:grid;gap:4px}
.help{margin-top:16px;display:grid;gap:10px}.help details{border:1.5px solid var(--line);border-radius:12px;background:var(--fog)}.help summary{cursor:pointer;padding:12px 16px;font:700 16px 'Russo One',Inter,sans-serif;list-style-position:inside}.help summary:hover{color:var(--co2)}.hb{padding:0 18px 16px;font-size:15px;line-height:1.55}.hb h4{margin:16px 0 6px;font:700 15px 'Russo One',Inter,sans-serif;color:var(--co2)}.hb ul,.hb ol{margin:0;padding-left:20px;display:grid;gap:6px}.hb p{margin:0 0 6px}.hb .rt{width:100%;border-collapse:collapse;font-size:14.5px}.hb .rt td,.hb .rt th{padding:6px 8px;border-bottom:1px solid var(--line)}
</style>
<main class="band"><div class="wrap" id="view"><p class="small">Загрузка…</p></div></main>

<style>
.low{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:clamp(20px,3vw,40px)}
@media(max-width:900px){.low{grid-template-columns:minmax(0,1fr)}}
.low h2{font-size:clamp(26px,3vw,34px);font-weight:800;margin-bottom:14px}
table{width:100%;border-collapse:collapse;font-size:15px}
th,td{text-align:left;padding:9px 8px;border-bottom:1px solid var(--line)}
th{font-size:13px;color:var(--mut);font-weight:600}
td.n,th.n{font-variant-numeric:tabular-nums;white-space:nowrap}
.deps{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.dep{background:var(--card);border-radius:12px;padding:12px 14px}
.dep b{font-family:'Russo One',Inter,sans-serif;font-size:16px;color:var(--co2)}
.dep p{margin:4px 0 0;font-size:14px;color:var(--mut)}
.note{font-size:13px;color:var(--mut);margin-top:10px}
</style>
<section class="band" style="background:var(--pale)">
  <div class="wrap low">
    <div><h2>Банк призов и таблица</h2><div id="lead"></div></div>
    <div><h2>Справочник: кто за что отвечает</h2><div class="deps" id="deps"></div><p class="note">Составлено по ответам отделов о своей работе.</p></div>
  </div>
</section>


<script>
{
const CSRF=${J(csrf)},D=${J(D)},ALLD=Object.keys(D),GN=${J(GN)};
const RULES="<h4>Как устроена игра</h4><ul><li>У каждой команды свой лабиринт: <b>12 комнат и финал</b>. Комнаты проходятся по порядку, следующая открывается только после верного ответа.</li><li>Лабиринт разделён на <b>5 игр</b>. Админ открывает их по расписанию, обычно одну игру в день. Если игра ещё закрыта, вы увидите это на экране.</li><li>Вся команда может играть одновременно с разных компьютеров под одним логином. Прогресс общий: ответил один — комната засчитана всем.</li><li>Правильный ответ после ошибки не показывается. Обсуждайте ответ вместе, прежде чем нажать «Ответить».</li></ul><h4>5 игр</h4><ol><li><b>Красный свет, зелёный свет</b> (комнаты 1–3). На каждую комнату — <b>90 секунд</b>, таймер начинается сразу при открытии комнаты. В последние 5 секунд звучат сигналы. Не успели — это считается ошибкой.</li><li><b>Соты</b> (комнаты 4–6). Подсказка «ломает соты»: комнату засчитают, но она принесёт <b>0 баллов</b>.</li><li><b>Перетягивание каната</b> (комнаты 7–9). У команды есть соперник (его название показано в комнате). Прошли комнату раньше соперника — <b>+60 баллов</b>.</li><li><b>Шарики</b> (комнаты 10–12). Перед ответом можно поставить <b>50, 100 или 200</b> баллов (не больше, чем у вас есть). Верно — ставка удваивается: к баллам комнаты добавляется ещё столько же (ставка 100 → +100). Неверно — ставка сгорает (−100). Выбранная ставка сохраняется до следующей попытки.</li><li><b>Стеклянный мост</b> (финал). <b>8 шагов</b>, на каждом — ситуация и две плиты-отдела. Выберите отдел, который за неё отвечает. Неверная плита — мост рушится: пауза 2 минуты, и мост начинается сначала, причём шаги и плиты каждый раз перемешиваются.</li></ol><h4>Типы комнат</h4><ul><li><b>Ситуация</b> — выберите отдел, который решает эту задачу.</li><li><b>Чьи слова?</b> — определите отдел по фразе, которую он говорит о себе.</li><li><b>Сеть связей</b> — отметьте <b>все</b> отделы, связанные с задачей. Засчитывается только полное совпадение.</li><li><b>Кто лишний</b> — найдите отдел, который не участвует в процессе.</li><li><b>Цепочка</b> — нажимайте этапы процесса в правильном порядке. Нажатие на этап в списке убирает его.</li><li><b>Полевое задание</b> — идите всей командой к хранителю указанного отдела, задайте вопрос с экрана и получите кодовое слово. Введите его в поле.</li></ul><h4>Испытания на маршруте</h4><p>Перед некоторыми комнатами (3, 5, 8 и 11) стоит испытание. Его нужно пройти, чтобы открыть комнату:</p><ul><li><b>Внезапное испытание</b> — следующую комнату нужно пройти за 2:30, иначе это ошибка.</li><li><b>Потерян пропуск</b> — заплатите 60 баллов или ответьте на вопрос (ошибка — минус 100).</li><li><b>Перерыв между раундами</b> — пауза 4 минуты.</li><li><b>Правила изменились</b> — в следующих 2 комнатах подсказки отключены.</li><li><b>Дополнительный раунд</b> — вопрос без права на ошибку; ошибка закрывает испытание на 3 минуты.</li><li><b>Найди союзников</b> — соберите подписи 3 человек из 3 разных отделов (не из вашей команды), покажите лист админу, он введёт код. Награда +50.</li></ul>",SCORE="<h4>Баллы за верный ответ</h4><table class=\\"rt\\"><thead><tr><th>Комната</th><th>Баллы</th></tr></thead><tbody><tr><td>Цепочка</td><td>150</td></tr><tr><td>Полевое задание</td><td>150</td></tr><tr><td>Сеть связей</td><td>120</td></tr><tr><td>Чьи слова?</td><td>100</td></tr><tr><td>Ситуация</td><td>80</td></tr><tr><td>Кто лишний</td><td>80</td></tr><tr><td>Стеклянный мост (финал)</td><td>300</td></tr></tbody></table><h4>Чем больше попыток, тем меньше баллов</h4><table class=\\"rt\\"><thead><tr><th>Ответ</th><th>Доля баллов</th><th>Пример для 150</th></tr></thead><tbody><tr><td>с 1-й попытки</td><td>100%</td><td>150</td></tr><tr><td>со 2-й попытки</td><td>60%</td><td>90</td></tr><tr><td>с 3-й попытки</td><td>30%</td><td>45</td></tr><tr><td>с 4-й и дальше</td><td>10%</td><td>15</td></tr></tbody></table><h4>Бонусы</h4><table class=\\"rt\\"><tbody><tr><td>Канат: комната пройдена раньше соперника</td><td>+60</td></tr><tr><td>Шарики: верный ответ со ставкой</td><td>ставка удваивается: +ставка</td></tr><tr><td>Испытание «Найди союзников»</td><td>+50</td></tr></tbody></table><h4>Штрафы</h4><table class=\\"rt\\"><tbody><tr><td>Подсказка</td><td>−30 баллов за комнату (минимум 10)</td></tr><tr><td>Подсказка в игре «Соты»</td><td>комната даёт 0 баллов</td></tr><tr><td>1-я ошибка в комнате</td><td>команда выбывает из раунда на 3 мин</td></tr><tr><td>2-я ошибка в комнате</td><td>на 6 мин</td></tr><tr><td>3-я и следующие</td><td>на 10 мин</td></tr><tr><td>Неверное кодовое слово</td><td>пауза 2 мин</td></tr><tr><td>Красный свет: не успели за 90 сек</td><td>как ошибка (пауза 3/6/10 мин)</td></tr><tr><td>Шарики: неверный ответ со ставкой</td><td>−ставка</td></tr><tr><td>Неверная плита моста</td><td>мост с начала в новом порядке, пауза 2 мин</td></tr><tr><td>Потерян пропуск</td><td>−60 или −100 за ошибку в вопросе</td></tr></tbody></table><h4>Таблица и банк призов</h4><ul><li>Места: сначала команды, прошедшие мост (кто раньше), затем по числу пройденных комнат, затем по баллам.</li><li>Банк призов растёт на 100 жетонов за каждую комнату, пройденную любой командой. Победитель забирает банк.</li></ul>";
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuf(arr,seed){const a=arr.slice(),R=rng(seed);for(let i=a.length-1;i>0;i--){const j=(R()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const S=40,N=1,E=2,So=4,W=8,MC=17,MR=10;
function gen(c,r,seed){const R=rng(seed),w=new Array(c*r).fill(15),v=new Array(c*r).fill(0),st=[0];v[0]=1;const dirs=[[0,-1,N,So],[1,0,E,W],[0,1,So,N],[-1,0,W,E]];
 while(st.length){const i=st[st.length-1],x=i%c,y=(i/c)|0;const o=dirs.filter(([dx,dy])=>{const nx=x+dx,ny=y+dy;return nx>=0&&ny>=0&&nx<c&&ny<r&&!v[ny*c+nx]});
  if(!o.length){st.pop();continue}const [dx,dy,b,ob]=o[(R()*o.length)|0],j=(y+dy)*c+x+dx;w[i]&=~b;w[j]&=~ob;v[j]=1;st.push(j)}return w}
function nb(m,i){const {c,w}=m,o=[];if(!(w[i]&N))o.push(i-c);if(!(w[i]&E))o.push(i+1);if(!(w[i]&So))o.push(i+c);if(!(w[i]&W))o.push(i-1);return o}
function solve(m){const end=m.c*m.r-1,p=new Array(m.c*m.r).fill(-1),q=[0];p[0]=0;while(q.length){const i=q.shift();if(i===end)break;for(const j of nb(m,i))if(p[j]<0){p[j]=i;q.push(j)}}const path=[end];while(path[0]!==0)path.unshift(p[path[0]]);return path}
function maze(i){const m={c:MC,r:MR};m.w=gen(MC,MR,101+i*37);m.path=solve(m);const P=m.path.length;m.rooms=[...Array(13).keys()].map(k=>Math.round((k+1)*(P-1)/13));return m}

function drawMaze(m,s){const {c,r,w}=m,svg=$("maze");svg.setAttribute("viewBox",\`-4 -4 \${c*S+8} \${r*S+8}\`);
 const cx=k=>(k%c)*S+S/2,cy=k=>((k/c)|0)*S+S/2;const upto=s.pos>0?m.rooms[s.pos-1]:0,seen=new Set();
 for(let j=0;j<=upto;j++){const k=m.path[j];seen.add(k);nb(m,k).forEach(x=>seen.add(x))}
 if(s.pos<13){const nx=m.path[m.rooms[s.pos]];seen.add(nx)}
 let d="";for(let k=0;k<c*r;k++){const x=(k%c)*S,y=((k/c)|0)*S;if(w[k]&N)d+=\`M\${x} \${y}h\${S}\`;if(w[k]&W)d+=\`M\${x} \${y}v\${S}\`;if(k%c===c-1&&w[k]&E)d+=\`M\${x+S} \${y}v\${S}\`;if(((k/c)|0)===r-1&&w[k]&So)d+=\`M\${x} \${y+S}h\${S}\`}
 let h=\`<rect width="\${c*S}" height="\${r*S}" rx="6" fill="var(--card)"/><polyline points="\${m.path.slice(0,upto+1).map(k=>cx(k)+","+cy(k)).join(" ")}" fill="none" stroke="var(--co2)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/>\`;
 h+=\`<path d="\${d}" stroke="var(--ink)" stroke-width="4" stroke-linecap="round" fill="none"/>\`;
 for(let k=0;k<c*r;k++)if(!seen.has(k))h+=\`<rect x="\${(k%c)*S-.5}" y="\${((k/c)|0)*S-.5}" width="\${S+1}" height="\${S+1}" fill="var(--fog)"/>\`;
 h+=\`<g font-family="'Russo One',Inter,sans-serif" font-weight="800" text-anchor="middle">\`;
 m.rooms.forEach((pi,k)=>{const cell=m.path[pi],x=cx(cell),y=cy(cell);
  if(k<s.pos)h+=\`<circle cx="\${x}" cy="\${y}" r="15" fill="var(--co)"/><text x="\${x}" y="\${y+4}" font-size="11" fill="#fff">✓</text>\`;
  else if(k===s.pos){const lockedZ=(CFG.zones|0)<zoneOf(k);h+=\`<circle cx="\${x}" cy="\${y}" r="16" fill="none" stroke="\${lockedZ?"var(--red)":"var(--co2)"}" stroke-width="3"><animate attributeName="r" values="13;17;13" dur="1.6s" repeatCount="indefinite"/></circle><text x="\${x}" y="\${y+5}" font-size="13" fill="\${lockedZ?"var(--red)":"var(--co2)"}">\${k===12?"★":k+1}</text>\`}
  else if(seen.has(cell))h+=\`<circle cx="\${x}" cy="\${y}" r="12" fill="var(--card)" stroke="var(--mut)" stroke-width="2"/>\`});
 h+=\`</g>\`;const tk=m.path[upto],tx=cx(tk),ty=cy(tk);let p="";for(let k=0;k<6;k++){const a=Math.PI/3*k+Math.PI/6;p+=\`\${tx+11*Math.cos(a)},\${ty+11*Math.sin(a)} \`}
 h+=\`<polygon points="\${p}" fill="var(--red)" stroke="var(--card)" stroke-width="3"/>\`;svg.innerHTML=h}

/* ---------- Клиент: только отображение. Ответы и баллы проверяет сервер ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=s=>{s=Math.max(0,Math.round(s));const h=(s/3600)|0,m=((s%3600)/60)|0,x=s%60;return(h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0")};
const zoneOf=k=>k>=12?5:Math.floor(k/3)+1;
const BETS=[0,50,100,200],RL=90,TUG=60;
function toast(t){const el=document.createElement("div");el.className="toast";el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),3800)}
let CFG={zones:0},ST=null,sel={},lastSig="",busy=false,result=null,skew=0;
const now=()=>Date.now()+skew;

/* звуки (создаются браузером, без файлов) */
let AC=null;document.addEventListener("pointerdown",()=>{try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C()}if(AC&&AC.state==="suspended")AC.resume()}catch(e){}},{passive:true});
function tone(f,d,type="sine",vol=0.18,at=0){if(!AC)return;try{const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+0.05)}catch(e){}}
function sndOk(){tone(523,0.18,"triangle",0.2,0);tone(659,0.18,"triangle",0.2,0.12);tone(784,0.35,"triangle",0.22,0.24)}
function sndBad(){if(!AC)return;try{const n=AC.sampleRate*0.4,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);const s=AC.createBufferSource(),g=AC.createGain();g.gain.value=0.35;s.buffer=b;s.connect(g);g.connect(AC.destination);s.start()}catch(e){}tone(110,0.4,"sawtooth",0.12)}
function sndTick(){tone(880,0.08,"square",0.08)}

async function api(a,body){
 try{const r=await fetch("/api/"+a,{method:body?"POST":"GET",credentials:"same-origin",headers:body?{"Content-Type":"application/json","X-CSRF":CSRF}:{},body:body?JSON.stringify(body):undefined});
  if(r.status===401){location.href="/login";return null}
  return await r.json()}catch(e){toast("Нет связи с сервером");return null}}
async function poll(){if(busy)return;const d=await api("state");if(!d||d.error)return;skew=d.now-Date.now();ST=d;CFG.zones=d.room.zones;if(d.msg){sndBad();toast(d.msg)}render()}
async function send(a,body){if(busy)return null;busy=true;const r=await api(a,Object.assign({k:ST.room.k},body));busy=false;
 if(r&&r.ok===false&&r.msg)toast(r.msg);
 if(r&&r.msg&&r.ok!==false&&!r.pts)toast(r.msg);
 if(r&&r.bad)sndBad();else if(r&&r.good)sndOk();
 return r}

function render(){renderTop();lead();
 const sig=JSON.stringify([ST.st,ST.room]);
 if(result)return;
 if(sig!==lastSig){lastSig=sig;renderTeam()}}

function renderTop(){const s=ST.st,z=Math.min(zoneOf(s.pos),5);
 $("top").innerHTML=\`<div><h1>\${esc(ST.me.name)}</h1><p>Игра \${z}: \${esc(GN[z])} · открыто игр: \${CFG.zones} из 5</p></div>
 <div class="stat"><span>Комнаты<b>\${s.pos} / 13</b></span><span>Баллы<b>\${s.score}</b></span><span>Ошибки<b>\${s.err}</b></span><span>В пути<b id="elapsed">\${s.start?fmt(((s.fin||now())-s.start)/1000):"0:00"}</b></span>
 <form method="post" action="/logout" style="margin:0"><input type="hidden" name="csrf" value="\${esc(CSRF)}"><button class="wb">Выйти</button></form></div>\`}

function renderTeam(){const s=ST.st,m=maze(ST.me.slot),v=$("view"),cz=Math.min(zoneOf(s.pos),5);
 v.innerHTML=\`<div class="game"><section class="board"><svg id="maze" role="img" aria-label="Лабиринт команды"></svg>
 <div class="tray">\${[1,2,3,4,5].map(z=>\`<span class="tile \${z<=cz||s.fin?"":"q"}" style="width:auto;padding:0 10px;font-size:13px;\${z===cz&&!s.fin?"outline:2px solid #fff":""}">\${z<cz||s.fin?"✓ ":""}\${esc(GN[z])}</span>\`).join("")}</div>
 <div class="help"><details><summary>📖 Правила игр</summary><div class="hb">\${RULES}</div></details><details><summary>🏅 Баллы и штрафы</summary><div class="hb">\${SCORE}</div></details></div></section>
 <section class="panel" id="panel" aria-live="polite"></section></div>\`;
 drawMaze(m,s);roomPanel()}

function head(R){return\`<div class="lbl">Игра \${R.zone}: \${esc(GN[R.zone])} · \${R.k===12?"Финал":"Комната "+(R.k+1)+" из 12"}\${R.tl?\` · \${esc(R.tl)} · \${R.pts} баллов\`:""}</div>\`}

function roomPanel(){const P=$("panel"),R=ST.room,s=ST.st,t=now();P.classList.toggle("lockp",R.kind==="room"&&!!R.lock);
 if(R.kind==="fin"){P.innerHTML=\`<div class="lbl">Все 5 игр пройдены</div><h2>Вы дошли до конца!</h2><p class="sit">Стеклянный мост позади — команда в финале.</p><div class="big">\${s.score}</div><p class="sit">Время в пути \${fmt((s.fin-s.start)/1000)} · ошибок \${s.err}. Ждите награждения.</p>\`;return}
 if(R.kind==="closed"){P.innerHTML=\`\${head(R)}<h2>Игра «\${esc(GN[R.zone])}» ещё не началась</h2><p class="sit">Ждите сигнала: админ откроет игру по расписанию. А пока изучите правила и справочник отделов ниже — тот, кто готовится, проходит дальше.</p>\`;return}
 if(R.kind==="bar")return barrier(P,R);
 if(R.lock){P.innerHTML=\`\${head(R)}<h2>Команда выбыла из раунда</h2><p class="small">Но игра ещё не окончена. Возвращение через</p><div class="clock" data-until="\${R.lock}">\${fmt((R.lock-t)/1000)}</div><p class="small">Ошибка стоит времени. Обсудите следующий ответ всей командой.</p>\`;return}
 const k=R.k;sel[k]=sel[k]||{};const se=sel[k];let body="";
 if(R.t==="sit"||R.t==="quote")body=\`<p class="sit">\${esc(R.s)}</p><div class="chips">\${R.opts.map(x=>\`<button class="chip" data-v="\${esc(x)}" aria-pressed="\${se.v===x}" title="\${esc((D[x]||[""])[0])}">\${esc(x)}</button>\`).join("")}</div>\`;
 else if(R.t==="multi")body=\`<p class="sit">\${esc(R.s)}</p><p class="small">Отметьте все верные варианты\${R.count?\` — их ровно \${R.count}\`:""}. Засчитывается только полное совпадение.</p><div class="list">\${R.opts.map(x=>\`<button class="opt" data-v="\${esc(x)}" aria-pressed="\${!!(se.m&&se.m.includes(x))}"><span class="n">\${esc(x.slice(0,2))}</span><span><b>\${esc(x)}</b> · \${esc((D[x]||[""])[0])}</span></button>\`).join("")}</div>\`;
 else if(R.t==="odd")body=\`<p class="sit">\${esc(R.s)}</p><div class="list">\${R.opts.map(x=>\`<button class="opt" data-v="\${esc(x)}" aria-pressed="\${se.v===x}"><span class="n">\${esc(x.slice(0,2))}</span><span><b>\${esc(x)}</b> · \${esc((D[x]||[""])[0])}</span></button>\`).join("")}</div>\`;
 else if(R.t==="chain"){se.o=se.o||[];if(R.first&&!se.o.length)se.o=[R.first];body=\`<p class="sit">Расставьте этапы по порядку: <b>\${esc(R.s)}</b></p><p class="small">Нажимайте этапы в правильной последовательности. Нажатие на этап в списке убирает его.</p>\${R.last?\`<p class="small">Подсказка: последний этап — «\${esc(R.last)}».</p>\`:""}
  <div class="list">\${se.o.map((x,j)=>\`<button class="opt" data-r="\${j}"><span class="n">\${j+1}</span><span>\${esc(x)}</span></button>\`).join("")||'<p class="small">Порядок пока пуст.</p>'}</div><div class="chips">\${R.sh.map(x=>\`<button class="chip" data-c="\${esc(x)}" \${se.o.includes(x)?"disabled style='opacity:.3'":""}>\${esc(x)}</button>\`).join("")}</div>\`}
 else if(R.t==="field")body=\`<p class="sit">Идите всей командой к хранителю отдела <b>\${esc(R.dep)} — \${esc(R.depName)}</b> и задайте вопрос:</p><p class="sit" style="font-size:19px"><b>«\${esc(R.s)}»</b></p><p class="small">Внимательно выслушайте ответ. <b>Кодовое слово — это ответ хранителя одним словом.</b> Регистр и буква «ё» не важны.</p><label class="field">Кодовое слово<input id="code" autocomplete="off" autocapitalize="none" spellcheck="false"></label>\`;
 else if(R.t==="bridge")body=\`<p class="sit">Перейдите мост из \${R.n} плит. На каждом шаге выберите плиту отдела, который отвечает за ситуацию. Неверная плита — мост рушится, и вы начинаете сначала.</p><p class="sit"><b>Шаг \${R.b+1} из \${R.n}:</b> \${esc(R.s)}</p>
  <div style="display:grid;gap:6px">\${[...Array(R.n).keys()].map(j=>\`<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;opacity:\${j<R.b?.45:j===R.b?1:.25}">\${j===R.b?\`<button class="chip" data-tile="L" style="min-height:52px">◀ \${esc(R.L)}</button><button class="chip" data-tile="R" style="min-height:52px">\${esc(R.R)} ▶</button>\`:\`<div class="chip" style="display:grid;place-items:center">\${j<R.b?"✓":"?"}</div><div class="chip" style="display:grid;place-items:center">\${j<R.b?"✓":"?"}</div>\`}</div>\`).join("")}</div>\`;
 let zx="";
 if(R.rival)zx=\`<div class="msg info"><b>Канат: ваш соперник — \${esc(R.rival.name)}</b>\${R.rival.ahead?"Соперник уже прошёл эту комнату. Тяните сильнее!":\`Пройдите комнату раньше соперника — и перетяните канат: +\${TUG} баллов.\`}</div>\`;
 if(R.zone===4&&R.t!=="bridge"){se.bet=se.bet||0;if(se.bet>Math.max(0,s.score))se.bet=0;zx=\`<div class="msg info"><b>Шарики: ваша ставка</b><div class="row" style="margin-top:6px">\${BETS.map(v=>\`<button class="chip" data-bet="\${v}" aria-pressed="\${se.bet===v}" \${v>Math.max(0,s.score)?"disabled style='opacity:.3'":""}>\${v?v+" баллов":"Без ставки"}</button>\`).join("")}</div><span class="small">Ставка сохраняется до следующей попытки. Верно — ставка удваивается: +ставка к баллам. Неверно — ставка сгорает: −ставка.</span></div>\`}
 const z2=R.zone===2;
 P.innerHTML=\`\${head(R)}\${zx}\${R.dl?\`<div class="msg dead"><b>\${R.zone===1?"Красный свет через":"Внезапное испытание"}</b>Осталось <span class="clock" style="font-size:22px" data-until="\${R.dl}" data-dl="1">\${fmt((R.dl-t)/1000)}</span></div>\`:""}\${body}
 <div class="row">\${R.t==="bridge"?"":\`<button class="go" id="ans">Ответить\${R.zone===4&&se.bet?" · ставка "+se.bet:""}</button>\`}\${R.t!=="field"&&R.t!=="bridge"?\`<button class="go ghost" id="hint" \${R.nohint||R.hint?"disabled":""}>\${R.nohint?"Подсказки отключены":R.hint?(z2?"Соты треснули":"Подсказка взята"):(z2?"Подсказка · соты треснут (0 баллов)":"Подсказка · −30")}</button>\`:""}</div>\`;
 P.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{const x=b.dataset.v;if(R.t==="multi"){se.m=se.m||[];se.m=se.m.includes(x)?se.m.filter(y=>y!==x):[...se.m,x];b.setAttribute("aria-pressed",se.m.includes(x))}else{se.v=x;P.querySelectorAll("[data-v]").forEach(y=>y.setAttribute("aria-pressed",y.dataset.v===x))}});
 P.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{se.o.push(b.dataset.c);roomPanel()});
 P.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{se.o.splice(+b.dataset.r,1);roomPanel()});
 P.querySelectorAll("[data-bet]").forEach(b=>b.onclick=()=>{se.bet=+b.dataset.bet;P.querySelectorAll("[data-bet]").forEach(y=>y.setAttribute("aria-pressed",+y.dataset.bet===se.bet));const ab2=\$("ans");if(ab2)ab2.textContent="Ответить"+(se.bet?" · ставка "+se.bet:"")});
 P.querySelectorAll("[data-tile]").forEach(b=>b.onclick=async()=>{const r=await send("tile",{side:b.dataset.tile});lastSig="";poll()});
 const inp=$("code");if(inp)inp.onkeydown=e=>{if(e.key==="Enter")$("ans").click()};
 const hb=$("hint");if(hb)hb.onclick=async()=>{await send("hint",{});lastSig="";poll()};
 const ab=$("ans");if(ab)ab.onclick=()=>answer(R,se)}

async function answer(R,se){const b={};
 if(["sit","quote","odd"].includes(R.t)){if(!se.v){toast("Выберите вариант");return}b.v=se.v}
 else if(R.t==="multi"){if(!se.m||!se.m.length){toast("Отметьте варианты");return}b.m=se.m}
 else if(R.t==="chain"){if((se.o||[]).length<R.sh.length){toast("Расставьте все этапы");return}b.o=se.o}
 else if(R.t==="field"){const v=$("code").value;if(!v.trim())return;b.code=v}
 if(R.zone===4)b.bet=se.bet||0;
 const r=await send("answer",b);if(!r)return;
 if(r.pts!==undefined&&r.good){delete sel[R.k];result=r;
  $("panel").innerHTML=\`<div class="msg key"><b>Верно! +\${r.pts}</b>\${esc(r.key)}</div><button class="go" id="nx">\${esc(r.next)}</button>\`;
  $("nx").onclick=()=>{result=null;lastSig="";poll()};$("nx").focus()}
 else{sel[R.k]=R.zone===4?{bet:se.bet||0}:{};lastSig="";poll()}}

function barrier(P,R){const t=now();
 if(R.lock>t){P.innerHTML=\`<div class="bar"><div class="lbl" style="color:var(--red2)">Испытание</div><h3>\${esc(R.title)}</h3><div class="clock" data-until="\${R.lock}">\${fmt((R.lock-t)/1000)}</div><p class="small">Испытание снова откроется, когда закончится время.</p></div>\`;return}
 let extra="";
 if(R.q)extra=\`<p class="sit">\${esc(R.q)}</p><div class="chips">\${ALLD.map(x=>\`<button class="chip" data-v="\${esc(x)}" title="\${esc(D[x][0])}">\${esc(x)}</button>\`).join("")}</div><button class="go warn" id="bq">Ответить на испытание</button>\`;
 if(R.t==="team")extra=\`<label class="field">Код админа<input id="hc" autocomplete="off"></label><button class="go warn" id="bh">Проверить</button>\`;
 P.innerHTML=\`<div class="bar"><div class="lbl" style="color:var(--red2)">Испытание на маршруте · перед комнатой \${R.k+1}</div><h3>\${esc(R.title)}</h3><p class="sit">\${esc(R.desc)}</p>\${extra}
 <div class="row">\${R.t==="choice"&&R.mode!=="q"?\`<button class="go warn" id="pay">Заплатить 60 баллов</button><button class="go ghost" id="tq">Пройти испытание</button>\`:""}\${R.btn&&R.t!=="choice"?\`<button class="go warn" id="acc">\${esc(R.btn)}</button>\`:""}</div></div>\`;
 const go=async(o)=>{await send("bar",o);lastSig="";poll()};
 const acc=$("acc");if(acc)acc.onclick=()=>go({do:"accept"});
 const pay=$("pay");if(pay)pay.onclick=()=>go({do:"pay"});
 const tq=$("tq");if(tq)tq.onclick=()=>go({do:"quiz"});
 let pick=null;P.querySelectorAll("[data-v]").forEach(x=>x.onclick=()=>{pick=x.dataset.v;P.querySelectorAll("[data-v]").forEach(y=>y.setAttribute("aria-pressed",y===x))});
 const bq=$("bq");if(bq)bq.onclick=()=>{if(!pick){toast("Выберите отдел");return}go({do:"answer",v:pick})};
 const bh=$("bh");if(bh)bh.onclick=()=>{const v=$("hc").value;if(v.trim())go({do:"code",code:v})}}

function lead(){const L=ST.lead,el=$("lead");
 const jar=\`<div style="display:flex;gap:18px;align-items:center;margin-bottom:16px"><svg width="90" height="120" viewBox="0 0 90 120" aria-hidden="true"><rect x="22" y="4" width="46" height="12" rx="3" fill="#55585a"/><rect x="8" y="16" width="74" height="100" rx="14" fill="#ffffff10" stroke="#ffffff40" stroke-width="3"/><clipPath id="jc"><rect x="11" y="19" width="68" height="94" rx="11"/></clipPath><rect clip-path="url(#jc)" x="11" y="\${19+94*(1-L.pc)}" width="68" height="\${94*L.pc}" fill="#ffb347"/></svg><div><div class="small">Банк призов</div><div class="big" style="font-size:44px">\${L.bank.toLocaleString("ru-RU")}</div><div class="small">жетонов · растёт с каждым верным ответом всех команд</div></div></div>\`;
 el.innerHTML=jar+\`<table><thead><tr><th>#</th><th>Команда</th><th class="n">Комнаты</th><th class="n">Баллы</th><th class="n">Ошибки</th></tr></thead><tbody>\${L.rows.map((r,j)=>\`<tr><td>\${j+1}</td><td>\${esc(r.name)}\${r.fin?" · мост пройден":""}</td><td class="n">\${r.pos}/13</td><td class="n">\${r.score}</td><td class="n">\${r.err}</td></tr>\`).join("")}</tbody></table>\`}

/* таймеры */
setInterval(()=>{const t=now();let refetch=false;
 document.querySelectorAll("[data-until]").forEach(el=>{const left=(+el.dataset.until-t)/1000;el.textContent=fmt(left);if(el.dataset.dl&&left>0&&left<=5.5)sndTick();if(left<=0&&!el.dataset.done){el.dataset.done="1";refetch=true}});
 const e=$("elapsed");if(e&&ST&&ST.st.start)e.textContent=fmt(((ST.st.fin||t)-ST.st.start)/1000);
 if(refetch&&!result){lastSig="";setTimeout(poll,400)}},1000);
setInterval(poll,3000);
$("deps").innerHTML=Object.entries(D).map(([k,v])=>\`<div class="dep"><b>\${esc(k)}</b> <span style="font-size:14px">\${esc(v[0])}</span><p>\${esc(v[1])}</p></div>\`).join("");
poll();

}
</script>
</body>
</html>
`;
exports.adminPage=({csrf,name,id})=>`<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Админ — Экспедиция Evolet</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link href="https://fonts.googleapis.com/css2?family=Russo+One&family=Inter:wght@400;500;600;700&family=Share+Tech+Mono&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;--bg:#0e0f12;--ink:#f4f3ee;--mut:#a8abb3;--co:#61CE70;--on-co:#10291a;--co2:#7fdc8c;--pk:#ff2d78;--pk2:#ff6a9d;--pale:#1d1f24;--line:#30333b;--red:#ff6a3d;--ok:#2fd3a7;--card:#17191d}
*{box-sizing:border-box;min-width:0}body{margin:0;background:radial-gradient(1100px 520px at 12% -8%,rgba(255,45,120,.13),transparent 62%),radial-gradient(1000px 520px at 92% -6%,rgba(97,206,112,.13),transparent 62%),url(/bg-honeycomb.svg),var(--bg);background-attachment:fixed;color:var(--ink);font:15px/1.5 Inter,system-ui,sans-serif;font-synthesis:none}
h1,h2{font-family:'Russo One',Inter,sans-serif;margin:0;line-height:1.1}
.top{background:rgba(10,11,13,.82);backdrop-filter:blur(6px);border-bottom:4px solid;border-image:linear-gradient(90deg,var(--co),var(--pk)) 1;padding:22px max(4vw,16px);display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center}
.top h1{font-size:clamp(26px,3.5vw,38px)}.top p{margin:4px 0 0;color:var(--mut)}
main{padding:24px max(4vw,16px);display:grid;gap:22px;max-width:1300px;margin:0 auto}
.card{background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:22px;display:grid;gap:14px}
.card h2{font-size:24px}.small{font-size:13.5px;color:var(--mut);margin:0}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
button{font:600 15px Inter,sans-serif;cursor:pointer;min-height:42px;padding:8px 14px;border-radius:10px;border:0;background:var(--co);color:var(--on-co)}
button.ghost{background:transparent;border:1.5px solid var(--line);color:var(--co2)}button.warn{background:#ad4242; color: #e1e1e1}button.sel{outline:2px solid #fff}
button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid var(--co2);outline-offset:2px}
input,select{font:15px Inter,sans-serif;min-height:42px;padding:8px 10px;border-radius:10px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink)}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:middle}
th{font-size:12.5px;color:var(--mut);font-weight:600}td.n{font-variant-numeric:tabular-nums;white-space:nowrap}
.tw{overflow-x:auto}.pw{font:400 24px 'Share Tech Mono',monospace;color:var(--ok);letter-spacing:.08em}
.grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
label{display:grid;gap:5px;font-size:13.5px;font-weight:600}
.toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 18px;border-radius:10px;z-index:9;max-width:90vw}
.kcard{background:var(--pale);border:1.5px solid var(--line);border-radius:12px;padding:14px;display:grid;gap:6px}.kans{font-style:italic;line-height:1.5;white-space:pre-line}.kw{font:400 22px 'Share Tech Mono',monospace;color:var(--co2);letter-spacing:.06em;text-transform:uppercase}
.big{font:800 40px 'Russo One';color:var(--co2)}
</style></head><body>
<header class="top"><div><h1>Комната управления</h1><p>Панель админа · Экспедиция Evolet · вы вошли как ${h(name)}</p></div>
<form method="post" action="/logout" style="margin:0"><input type="hidden" name="csrf" value="${h(csrf)}"><button class="ghost">Выйти</button></form></header>
<main>
 <section class="card"><h2>Игры (зоны)</h2><p class="small">Откройте игры по расписанию: одна игра в день. «Закрыть всё» останавливает игру для всех команд.</p><div class="row" id="zones"></div></section>
 <section class="card"><h2>Банк призов и таблица</h2><div id="lead"></div></section>
 <section class="card"><h2>Команды</h2><p class="small">Каждая команда входит под своим логином и паролем. Все участники команды могут войти одновременно с разных компьютеров. Новый пароль показывается один раз — запишите его.</p>
  <div class="tw"><table><thead><tr><th>Логин</th><th>Название</th><th>Отдел</th><th class="n">Комнаты</th><th class="n">Баллы</th><th class="n">Ошибки</th><th>Действия</th></tr></thead><tbody id="teams"></tbody></table></div>
  <div id="pwbox"></div>
  <h2 style="font-size:19px;margin-top:6px">Добавить команду</h2>
  <div class="row"><input id="nl" placeholder="Логин (латиницей)" style="flex:1 1 150px"><input id="nn" placeholder="Название команды" style="flex:2 1 200px"><select id="nd" style="flex:1 1 140px"></select><input id="np" placeholder="Пароль (пусто — создать 6 цифр)" style="flex:1 1 220px"><button id="add">Добавить</button></div>
  <div class="row" style="margin-top:6px"><button class="warn" id="resetall">Сбросить прогресс всех команд</button></div>
 </section>
 <section class="card"><h2>Хранители и кодовые слова</h2><p class="small">У каждого отдела есть вопрос, готовый ответ хранителя и кодовое слово — это ответ одним словом. Распечатайте или перешлите хранителю его карточку. Своё слово можно задать вместо стандартного; оно хранится в зашифрованном виде.</p><div class="row"><button class="ghost" id="resetcodes">Вернуть все стандартные слова</button></div><div class="grid2" id="codes"></div>
  <label style="max-width:420px">Код для испытания «Найди союзников» <span id="chs" class="small"></span><input id="ch" placeholder="Новый код" autocomplete="off"></label>
  <div class="row"><button id="savecodes">Сохранить слова и код</button></div></section>
 <section class="card"><h2>Мой пароль</h2><div class="row"><input id="mypw" type="password" placeholder="Новый пароль админа (не короче 6 символов)" style="flex:1 1 300px" autocomplete="new-password"><button id="savemy">Сменить пароль</button></div></section>
</main>
<script>
{
const CSRF=${J(csrf)},ME=${+id};
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(t){const el=document.createElement("div");el.className="toast";el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),3500)}
async function api(a,body){try{const r=await fetch("/api/"+a,{method:body?"POST":"GET",credentials:"same-origin",headers:body?{"Content-Type":"application/json","X-CSRF":CSRF}:{},body:body?JSON.stringify(body):undefined});
 if(r.status===401){location.href="/login";return null}const d=await r.json();if(d&&d.ok===false&&d.msg)toast(d.msg);return d}catch(e){toast("Нет связи с сервером");return null}}
let A=null;
const sure=(b,fn)=>{if(b.dataset.sure){fn();delete b.dataset.sure}else{b.dataset.sure="1";const t=b.textContent;b.textContent="Точно?";setTimeout(()=>{if(b.dataset.sure){delete b.dataset.sure;b.textContent=t}},4000)}};
function showPw(login,pw){$("pwbox").innerHTML=\`<div class="card" style="background:var(--pale)"><div class="small">Новый пароль для <b>\${esc(login)}</b> — запишите, больше он не покажется:</div><div class="pw">\${esc(pw)}</div></div>\`}
async function load(full){const d=await api("admin_state");if(!d||d.error)return;A=d;renderLead();renderZones();if(full){renderTeams();renderCodes()}else updateProgress()}
function renderZones(){$("zones").innerHTML=[0,1,2,3,4,5].map(x=>\`<button class="\${x===A.zones?"sel":"ghost"}" data-z="\${x}">\${x===0?"Закрыть всё":"Открыть до "+x+" · "+esc(A.gn[x])}</button>\`).join("");
 $("zones").querySelectorAll("[data-z]").forEach(b=>b.onclick=async()=>{const r=await api("admin_zones",{z:+b.dataset.z});if(r&&r.ok){toast("Открыто игр: "+b.dataset.z);load()}})}
const depSel=(v,attr)=>\`<select \${attr}><option value="">Смешанная</option>\${A.deps.map(d=>\`<option \${d===v?"selected":""}>\${esc(d)}</option>\`).join("")}</select>\`;
function renderTeams(){$("teams").innerHTML=A.teams.map(t=>\`<tr data-id="\${t.id}"><td>\${esc(t.login)}</td><td><input data-f="name" value="\${esc(t.name)}" maxlength="40" style="width:100%;min-width:150px"></td><td>\${depSel(t.dep,'data-f="dep"')}</td>
 <td class="n" data-p="pos">\${t.pos}/13</td><td class="n" data-p="score">\${t.score}</td><td class="n" data-p="err">\${t.err}</td>
 <td><div class="row" style="flex-wrap:nowrap"><button class="ghost" data-a="save">Сохранить</button><button class="ghost" data-a="pw">Новый пароль</button><input data-f="delta" type="number" step="1" placeholder="±" aria-label="Баллы для начисления" style="width:76px;min-height:38px"><button class="ghost" data-a="score">Начислить</button><button class="ghost" data-a="reset">Сбросить прогресс</button><button class="warn" data-a="del">Удалить</button></div></td></tr>\`).join("")||'<tr><td colspan="7" class="small">Команд нет</td></tr>';
 $("nd").innerHTML=\`<option value="">Смешанная</option>\`+A.deps.map(d=>\`<option>\${esc(d)}</option>\`).join("");
 $("teams").querySelectorAll("tr[data-id]").forEach(tr=>{const id=+tr.dataset.id,t=A.teams.find(x=>+x.id===id);
  tr.querySelector('[data-a=save]').onclick=async()=>{const r=await api("admin_update_team",{id,name:tr.querySelector('[data-f=name]').value,dep:tr.querySelector('[data-f=dep]').value});if(r&&r.ok){toast("Сохранено");load(true)}};
  tr.querySelector('[data-a=pw]').onclick=e=>sure(e.target,async()=>{const r=await api("admin_password",{id});if(r&&r.ok){showPw(t.login,r.password);e.target.textContent="Новый пароль"}});
  tr.querySelector('[data-a=score]').onclick=async()=>{const inp=tr.querySelector('[data-f=delta]'),d=+inp.value;if(!d){toast("Введите число баллов, например 55 или -10");return}const r=await api("admin_score",{id,delta:d});if(r&&r.ok){inp.value="";toast((d>0?"Начислено +":"Списано ")+d+" · теперь "+r.score);load(true)}else if(r)toast(r.msg||"Ошибка")};
  tr.querySelector('[data-a=reset]').onclick=e=>sure(e.target,async()=>{const r=await api("admin_reset_team",{id});if(r&&r.ok){toast("Прогресс сброшен");load(true)}});
  tr.querySelector('[data-a=del]').onclick=e=>sure(e.target,async()=>{const r=await api("admin_delete_team",{id});if(r&&r.ok){toast("Команда удалена");load(true)}})})}
function updateProgress(){A.teams.forEach(t=>{const tr=$("teams").querySelector(\`tr[data-id="\${t.id}"]\`);if(!tr)return;tr.querySelector('[data-p=pos]').textContent=t.pos+"/13";tr.querySelector('[data-p=score]').textContent=t.score;tr.querySelector('[data-p=err]').textContent=t.err})}
function renderCodes(){$("codes").innerHTML=A.fields.map(f=>\`<div class="kcard"><div class="row" style="justify-content:space-between"><b>\${esc(f.dep)} — \${esc(f.depName)}</b><span class="small">Придут: \${esc(f.teams.join(", "))}</span></div><div class="small">Вопрос команды</div><div>«\${esc(f.q)}»</div><div class="small">Ответ хранителя</div><div class="kans">\${esc(f.a)}</div><div class="row"><span class="small">Кодовое слово:</span>\${f.custom?\`<span class="kw" style="opacity:.45;text-decoration:line-through">\${esc(f.w)}</span><span class="small">действует ваше слово</span><button class="ghost" data-rc="\${esc(f.dep)}">Вернуть «\${esc(f.w)}»</button>\`:\`<span class="kw">\${esc(f.w)}</span>\`}</div><input data-cd="\${esc(f.dep)}" placeholder="Своё слово вместо стандартного (необязательно)" autocomplete="off"></div>\`).join("");document.querySelectorAll("[data-rc]").forEach(b=>b.onclick=async()=>{const r=await api("admin_reset_codes",{dep:b.dataset.rc});if(r&&r.ok){toast("Возвращено стандартное слово");load(true)}});
 $("chs").textContent=A.challenge?"✓ задан":"· не задан"}
function renderLead(){const L=A.lead;$("lead").innerHTML=\`<div class="row" style="gap:18px"><div><div class="small">Банк призов</div><div class="big">\${L.bank.toLocaleString("ru-RU")}</div></div></div>
 <div class="tw"><table><thead><tr><th>#</th><th>Команда</th><th class="n">Комнаты</th><th class="n">Баллы</th><th class="n">Ошибки</th></tr></thead><tbody>\${L.rows.map((r,j)=>\`<tr><td>\${j+1}</td><td>\${esc(r.name)}\${r.fin?" · мост пройден":""}</td><td class="n">\${r.pos}/13</td><td class="n">\${r.score}</td><td class="n">\${r.err}</td></tr>\`).join("")}</tbody></table></div>\`}
$("add").onclick=async()=>{const r=await api("admin_add_team",{login:$("nl").value,name:$("nn").value,dep:$("nd").value,password:$("np").value});if(r&&r.ok){showPw(r.login,r.password);["nl","nn","np"].forEach(x=>$(x).value="");load(true)}};
$("resetall").onclick=e=>sure(e.target,async()=>{const r=await api("admin_reset_all",{});if(r&&r.ok){toast("Прогресс всех команд сброшен");e.target.textContent="Сбросить прогресс всех команд";load(true)}});
$("resetcodes").onclick=e=>sure(e.target,async()=>{const r=await api("admin_reset_codes",{});if(r&&r.ok){toast("Все стандартные слова возвращены");e.target.textContent="Вернуть все стандартные слова";load(true)}});
$("savecodes").onclick=async()=>{const codes={};document.querySelectorAll("[data-cd]").forEach(x=>{if(x.value.trim())codes[x.dataset.cd]=x.value});const r=await api("admin_codes",{codes,challenge:$("ch").value});if(r&&r.ok){toast("Сохранено");$("ch").value="";load(true)}};
$("savemy").onclick=async()=>{const p=$("mypw").value;if(p.length<6){toast("Пароль — не короче 6 символов");return}const r=await api("admin_password",{id:ME,password:p});if(r&&r.ok){$("mypw").value="";toast("Пароль админа изменён")}};
load(true);setInterval(()=>load(false),5000);
}
</script></body></html>
`;
