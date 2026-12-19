const main=document.querySelector('main'), dialog=document.querySelector('dialog')
const colors=['Sininen','Oranssi','Violetti','Vihreä','Pinkki'], symbols=['◆','☀','★','♣','✿']
// Pakka numerojärjestyksessä, lähde https://boardgamegeek.com/image/8491290/mind-up
const suits=[
 [3,13,18,21,24,28,33,37,40,43,48,58],
 [1,8,15,16,23,30,31,38,45,46,53,60],
 [7,9,11,20,22,26,35,39,41,50,52,54],
 [4,5,12,14,17,25,36,44,47,49,56,57],
 [2,6,10,19,27,29,32,34,42,51,55,59]]
const color=n=>suits.findIndex(s=>s.includes(n)),sort=(a,b)=>a-b
const mods={
 1:-1,3:1,4:2,5:1,7:-1,9:1,10:2,
 11:1,13:-1,15:1,16:2,17:1,19:-1,
 21:1,22:2,23:1,25:-1,27:1,28:2,29:1,
 32:1,33:2,34:1,36:-1,38:1,39:2,40:1,
 42:-1,44:1,45:2,46:1,48:-1,50:1,
 51:2,52:1,54:-1,56:1,57:2,58:1,60:-1
}
const signed=n=>n>0?'+'+n:String(n)
const objectives=['1 tai 3 oranssia','Oranssi 1 tai 2 pisteen sarakkeessa','2 tai 4 sinistä','Sinisiä omista väreistä eniten','Pelaajista vähiten pinkkejä','Pelaajista eniten pinkkejä','Vihreä viimeinen kerätty väri','Vihreä 4 tai 5 pisteen sarakkeessa','Vähintään yhtä monta violettia kuin oranssia','Pelaajista eniten violetteja','Kaikki 5 väriä','Tasan 3 väriä','Jotakin väriä tasan 3','Jotakin väriä tasan 4']
const reward=i=>[1,4,9,12].includes(i)?-2:2
let bonusCount=0
function shuffle(a){
 for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const order=pile=>[...new Set(pile.map(color))]
const freq=(pile,c)=>pile.filter(n=>color(n)===c).length
function bonus(pile){
 const cols=order(pile),counts=colors.map((_,c)=>freq(pile,c))
 const [blue,orange,purple,green,pink]=counts
 const others=c=>g.p.map(a=>freq(a.pile,c))
 const ok=[[1,3].includes(orange),g.values[cols.indexOf(1)]<=2,[2,4].includes(blue),blue===Math.max(...counts),
 pink===Math.min(...others(4)),pink===Math.max(...others(4)),green&&cols.at(-1)===3,g.values[cols.indexOf(3)]>=4,
 purple>=orange,purple===Math.max(...others(2)),cols.length===5,cols.length===3,counts.includes(3),counts.includes(4)]
 return g.tasks.reduce((s,i)=>s+(ok[i]?reward(i):0),0)
}
function points(pile){
 const cols=order(pile)
 return pile.reduce((s,n)=>s+g.values[cols.indexOf(color(n))]+(mods[n]||0),0)
}
function start(){
 g={round:0,deck:shuffle(Array.from({length:60},(_,i)=>i+1)),used:[],tasks:[],bonusCount,
 p:roster.slice(0,count).map((p,i)=>({...p,name:p.name.trim()||'Pelaaja '+(i+1),total:0,pile:[],scores:[]}))}
 g.table=g.deck.splice(0,count).sort(sort)
 deal()
}
function deal(){
 g.round++;g.turn=1;g.values=shuffle([1,2,3,4,5])
 if(g.round===1||g.bonusCount<3){
 g.tasks=[]
 for(const i of shuffle(objectives.map((_,i)=>i))){
 if(g.tasks.length===g.bonusCount)break
 if(!g.used.includes(i)&&!g.tasks.some(j=>(j>>1)===(i>>1)))g.tasks.push(i)
 }
 g.used.push(...g.tasks)
 }
 for(const p of g.p){p.hand=p.pile.concat(g.deck.splice(0,g.round===1?7:1)).sort(sort);p.pile=[];delete p.last}
 begin()
}
function begin(){
 g.moves=[];g.index=0;g.phase=multi()?'pass':'play';render()
}
let bid
function pick(type,n){bid=n;render()}
function ai(p){
 // Estimate rank from public cards and our own hand only.
 const seen=new Set([...g.table,...p.hand,...g.p.flatMap(a=>a.pile)])
 const unseen=Array.from({length:60},(_,i)=>i+1).filter(n=>!seen.has(n))
 const gains=g.table.map(n=>points([...p.pile,n])-points(p.pile))
 let best=-Infinity,choice
 for(const n of p.hand){
 let score=Math.random()*0.22
 for(let k=0;k<64;k++){
 let rank=0
 for(let j=1;j<count;j++)if(unseen[Math.floor(Math.random()*unseen.length)]<n)rank++
 score+=gains[rank]/64
 }
 if(score>best){best=score;choice=n}
 }
 return choice
}
function submit(){
 if(!bid)return
 g.moves.push({bid,i:g.index});bid=null
 g.index=g.p.findIndex((p,i)=>i>g.index&&!p.ai)
 if(g.index>=0)g.phase='pass'
 else{
 g.p.forEach((p,i)=>{if(p.ai)g.moves.push({bid:ai(p),i})})
 g.moves.sort((a,b)=>a.bid-b.bid).forEach((m,j)=>{
 const p=g.p[m.i]
 p.hand.splice(p.hand.indexOf(m.bid),1)
 m.won=g.table[j];p.pile.push(m.won)
 if(p.hand.length===1){p.last=p.hand.pop();p.pile.push(p.last)}
 })
 g.table=g.moves.map(m=>m.bid);g.phase='reveal'
 }
 render()
}
function next(){
 if(g.turn<5+g.round){g.turn++;begin()}
 else{
 for(const p of g.p){p.lastScore=points(p.pile)+bonus(p.pile);p.total+=p.lastScore;p.scores.push(p.lastScore)}
 g.phase='scores';render()
 }
}
function pile(p){
 const cols=order(p.pile)
 return '<div class="columns">'+g.values.map((v,j)=>{
 const c=cols[j],cards=p.pile.filter(n=>color(n)===c)
 return `<div class="slot c${c}"><b>${v} p</b><div>${cards.map(n=>n+(mods[n]?'('+signed(mods[n])+')':'')).join(' · ')||'—'}</div></div>`
 }).join('')+'</div>'
}
const escapeName=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
let g, count=4, roster=['Sinä','Aino','Otso','Helmi','Leo','Siiri'].map((name,i)=>({name,ai:i>0}))
const key='mindup-v2'
try{g=JSON.parse(localStorage.getItem(key))}catch{}
if(g){bonusCount=g.bonusCount;count=g.p.length;roster.splice(0,count,...g.p.map(({name,ai})=>({name,ai})));if(g.phase==='play'&&multi())g.phase='pass'}
function save(){try{localStorage.setItem(key,JSON.stringify(g))}catch{}}
function multi(){return g.p.filter(p=>!p.ai).length>1}
function card(n,type='',chosen=false){
 const c=color(n),tag=type?'button':'div'
 return `<${tag} class="card c${c} ${chosen?'chosen':''}" aria-label="${colors[c]} ${n}" ${type?`aria-pressed="${chosen}" onclick="pick('${type}',${n})"`:''}>
 <b>${n}</b><span>${symbols[c]}</span>${mods[n]?`<em class="${mods[n]<0?'minus':''}">${signed(mods[n])}</em>`:''}</${tag}>`
}
function setup(){
 main.innerHTML=`<section class="setup"><article><div class="fan">${[37,46,26,12,34].map((n,i)=>'<div style="--i:'+(i-2)+'">'+card(n)+'</div>').join('')}</div>
 <h1>Mind Up!</h1><p>3–6 pelaajaa · 3 kierrosta · noin 20 min</p></article>
 <div class="panel"><h2>Uusi peli</h2><h3>Pelaajia</h3><div class="nums">${[3,4,5,6].map(n=>`<button class="${count===n?'on':''}" onclick="count=${n};setup()">${n}</button>`).join('')}</div>
 <h3>Pelaajat</h3>${roster.slice(0,count).map((p,i)=>`<div class="row"><i class="c${i%5}">${symbols[i%5]}</i><input aria-label="Pelaaja ${i+1}" maxlength="12" value="${escapeName(p.name)}" oninput="roster[${i}].name=this.value"><button ${i?'':'disabled'} onclick="roster[${i}].ai=!roster[${i}].ai;setup()">${p.ai?'Tekoäly ⇄':'Ihminen'+(i?' ⇄':'')}</button></div>`).join('')}
 <label>Bonustavoitteita <select onchange="bonusCount=Number(this.value)">${[0,1,2,3,4,5].map(i=>'<option '+(bonusCount===i?'selected':'')+'>'+i+'</option>').join('')}</select></label>
 <button class="primary" onclick="start()">Aloita peli &nbsp; →</button></div></section>`
}
function inspect(i){
 const p=g.p[i],d=document.createElement('dialog')
 d.innerHTML=`<h2>${escapeName(p.name)}</h2><p>${pile(p)||'Ei vielä kortteja'}</p>Kortit ${points(p.pile)} p · Tavoitteet nyt ${signed(bonus(p.pile))} p<form method="dialog"><button class="primary">Sulje</button></form>`
 document.body.append(d);d.onclose=()=>d.remove();d.showModal()
}
function reset(){g=null;bid=null;render()}
function render(){
 save();document.querySelector('#home').hidden=!g
 if(!g)return setup()
 const {p,phase,turn,round,index}=g,active=p[index],name=a=>escapeName(a.name)
 const action=(label,fn,disabled=false)=>`<button class="primary" onclick="${fn}" ${disabled?'disabled':''}>${label} →</button>`
 const head=`<div class="meta">Kierros ${round} / 3 &nbsp; · &nbsp; Vuoro ${turn} / ${5+round}</div>${g.tasks.map(i=>`<span class="task">${signed(reward(i))} ${objectives[i]}</span>`).join(" ")}`
 let body=''
 if(phase==='pass')body=`<h1>${name(active)}</h1>Anna iPad vuorossa olevalle pelaajalle.<br>${action('Näytä kortit',"g.phase='play';render()")}`
 if(phase==='play')body=`<div class="players">${p.map((a,i)=>`<button onclick="inspect(${i})" class="${i===index?'on':''}">${name(a)} · ${a.total+points(a.pile)} p</button>`).join('')}</div>
 <h3>Pöytä · pienimmästä suurimpaan</h3><div class="cards">${g.table.map(n=>card(n)).join('')}</div>
 <div class="collection">${pile(active)}</div>
 <h3>${name(active)} · Valitse käsikortti</h3><div class="cards hand">${active.hand.map(n=>card(n,'bid',bid===n)).join('')}</div>
 ${action(bid?'Pelaa kortti '+bid:'Pelaa kortti','submit()',!bid)}`
 const end=turn===5+round
 const chip=n=>`<small class="c${color(n)}">${symbols[color(n)]} ${n} ${mods[n]?'('+signed(mods[n])+')':''}</small>`
 if(phase==='reveal')body=`<h2>Vuoron tulos</h2><div class="results"><b>Pelaaja</b><b>Pelasi</b><b>Sai</b><b>${end?'Viimeinen':'Pisteet'}</b>${g.moves.map(m=>`<strong>${name(p[m.i])}</strong><div>${chip(m.bid)}</div><div>${chip(m.won)}</div><div>${end?chip(p[m.i].last):points(p[m.i].pile)+' p'}</div>`).join('')}</div>
 <p>${end?'Viimeinen käsikortti lisättiin omaan kokoelmaan.':'Pelatut kortit jäävät pöytään.'}</p>${action(end?'Pisteet':'Seuraava vuoro','next()')}`
 if(phase==='scores'){
 const ranked=p.slice().sort((a,b)=>b.total-a.total||b.lastScore-a.lastScore)
 body=`<h2>${round===3?'Voitto! '+ranked.filter(a=>a.total===ranked[0].total&&a.lastScore===ranked[0].lastScore).map(name).join(' & '):'Kierroksen pisteet'}</h2>
 ${ranked.map(a=>`<button class="score" onclick="inspect(${p.indexOf(a)})"><strong>${name(a)}</strong><div>${a.scores.join(' + ')}${g.tasks.length?' (tavoitteet nyt '+signed(bonus(a.pile))+')':''}</div><b>${a.total} p</b></button>`).join('')}
 ${round===3?action('Uusi peli','reset()'):action('Seuraava kierros','deal()')}`
 }
 main.innerHTML='<section class="game">'+head+body+'</section>'
}
document.querySelector('#home').onclick=()=>{if(confirm('Lopetetaanko nykyinen peli?'))reset()}
document.querySelector('#help').onclick=()=>{dialog.showModal();dialog.scrollTop=0}
render()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
