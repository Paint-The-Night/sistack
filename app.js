const $=s=>document.querySelector(s)
const num=i=>String(i).padStart(2,'0')
let current=1
const state={a:1,b:0,voltage:9,word:11,addr:2,phase:0,weight:1,g:2,s:1,row:1,carry:0,blocked:0}
function model(g,s){
  const q=s+1,alpha=1/(1+Math.exp(-q)),beta=1-alpha
  const mix=s+alpha*(g-s)
  const L=Math.max(0,s-mix),R=Math.max(0,mix-s)
  const c=2*R-L,y=mix+c
  const scores=[s-y,0.5,y-s]
  const move=scores.indexOf(Math.max(...scores))-1
  return {q,alpha,beta,mix,L,R,c,y,scores,move}
}
function switches(name,key,choices,values){
  return `<div class="switch" role="group" aria-label="${name}"><span>${name}</span>${choices.map((v,i)=>{
    let n=values?values[i]:i
    return `<button data-key="${key}" data-n="${n}" aria-pressed="${state[key]===n}">${v}</button>`
  }).join('')}</div>`
}
const actions=items=>'<div class="actions">'+items.map(([act,text])=>`<button data-action="${act}">${text}</button>`).join('')+'</div>'
function inputs(i){
  const bit=key=>switches(key.toUpperCase(),key,[0,1])
  if(i===1)return switches('Gate','a',['Low','High'])
  if(i===2)return switches('Voltage','voltage',['0.1 V','0.5 V','0.9 V'],[1,5,9])
  if(i===3)return bit('a')
  if(i===4)return bit('a')+bit('b')
  if(i===5)return actions([['set','Set'],['clear','Reset']])
  if(i===6||i===7)return switches('Address','addr',['00','01','10','11'])
  if(i<=10)return '<div class="actions"><span>Flip bit</span>'+[3,2,1,0].map(n=>`<button data-action="bit${n}">b${'₀₁₂₃'[n]}</button>`).join('')+'</div>'
  if(i===11)return bit('a')+bit('b')+switches('Carry in','carry',[0,1])
  if(i===12)return switches('Multiplier','addr',[0,1,2,3])
  if(i===13)return actions([['clock','Clock pulse →']])
  if(i===16)return switches('Weight','weight',[0,1,2,3,4])
  if(i===24)return switches('Output row','row',['Target','Sensor'])
  if(i===35)return actions([['step','Take a step'],['block',state.blocked?'Unblock':'Block'],['reset','Reset']])
  if(i===36)return actions([['step','Step'],['finish','Run to goal'],['reset','Reset']])
  return switches(i<17?'a':'Target','g',[0,1,2])+switches(i<17?'b':'Position','s',[0,1,2])
}
function caption(i,m){
  const {a,b,voltage,addr,phase,word,g,s,blocked}=state
  const move=['Left','Stay','Right'][m.move+1]
  const examples={
    1:a?'On · Current flows':'Off · Leakage only',
    2:voltage===5?'Undefined logic level':voltage<5?'Logic 0':'Logic 1',
    3:'Output = '+(1-a),4:'Y = '+(1-a*b),5:'Holding Q = '+a,
    6:'Enabled row '+addr,7:'Word = '+['1001','0110','0001','1110'][addr],
    8:'Unsigned · 4 bits',9:'Signed · 4 bits',10:'Scale × ¼',
    12:'Product = '+5*addr,13:['Read inputs','Form product','Add to running sum','Select next pair'][phase],
    16:'x = 2 · Target = 6',
    17:'Sequence '+vec(g,s),19:'Sensor '+vec(s,0),20:'q = '+m.q,21:'Keys [1, 0]',22:'Payloads',23:'d = 1',
    24:state.row?'Both inputs visible':'Sensor hidden',25:'Scores '+vec(m.q,0),26:'m = '+round(m.mix),
    27:'m = '+round(m.mix),30:'c = '+round(m.c),31:'y = '+round(m.y),32:'y = '+round(m.y),33:move,34:move,
    35:g===s?'At target':blocked?'Blocked · '+move:'Proposed · '+move,36:g===s?'Halted · Goal reached':'Distance · '+Math.abs(g-s)
  }
  return examples[i]||''
}
function draw(){
  const m=model(state.g,state.s)
  const note=caption(current,m)
  $('#drawing').innerHTML=`<svg viewBox="0 0 620 244" role="img" aria-label="${layers[current-1][1]} diagram. ${note}">
    <defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#8e968c" stroke-width="1"/></pattern></defs>
    ${graphic(current,state,m)}</svg>`
  $('#controls').innerHTML=inputs(current)+(note?'<span class="status">'+note+'</span>':'')
}
$('#controls').onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const {key,n,action}=btn.dataset
  const idx=[...$('#controls').querySelectorAll('button')].indexOf(btn)
  if(key)state[key]=Number(n)
  else if(action.startsWith('bit'))state.word^=1<<action.slice(-1)
  else if(action==='clock')state.phase=(state.phase+1)%4
  else if(action==='set'||action==='clear')state.a=Number(action==='set')
  else if(action==='block')state.blocked=1-state.blocked
  else if(action==='reset')Object.assign(state,{blocked:0,g:2,s:0})
  else if(action==='step'&&!(current===35&&state.blocked))state.s+=model(state.g,state.s).move
  else if(action==='finish'){
    for(let i=0;i<2&&state.s!==state.g;i++)state.s+=model(state.g,state.s).move
  }
  draw()
  $('#controls').querySelectorAll('button')[idx]?.focus({preventScroll:true})
}
function list(){
  const search=$('#filter').value.trim().toLowerCase()
  $('#layers').innerHTML=layers.map(([slug,title],i)=>{
    if(search&&!(num(i+1)+' '+title+' '+slug).toLowerCase().includes(search))return ''
    return `<a href="#${slug}" ${i+1===current?'aria-current="page"':''}><span>${num(i+1)}</span>${title}</a>`
  }).join('')||'<p>No matching layers.</p>'
}
function reveal(){
  const link=$('#layers [aria-current]')
  if(link){
    const box=link.getBoundingClientRect(),nav=$('#layers').getBoundingClientRect()
    if(box.top<nav.top||box.bottom>nav.bottom)$('#layers').scrollTop+=box.top-nav.top-nav.height/2
  }
}
function closeIndex(){
  document.body.classList.remove('open')
  $('#filter').value=''
  list()
}
function render(){
  const aliases={hardware:'transistor',model:'weights',harness:'action',lab:'transistor',runtime:'control','inference-engine':'selection','compute-libraries':'dot-product','system-software':'control'}
  const key=location.hash.slice(1).replace(/-steps$/,'')
  current=Math.max(1,1+layers.findIndex(([k])=>k===(aliases[key]||key)))
  const [id,title,lead,question,answer,formula,consequence]=layers[current-1]
  document.title=title+' · SI Stack'
  $('h1').textContent=title
  $('#lead').textContent=lead
  $('#number').textContent='Layer '+num(current)+' / '+layers.length
  $('#detail').innerHTML=`<h2>${question}</h2><p>${answer}</p><div class="formula">${formula}</div><p>${consequence}</p>${questions[current-1]?`<a class="bridge" href="#${layers[current][0]}">${questions[current-1]} →</a>`:""}`
  const prev=layers[current-2],next=layers[current]
  if(prev)$('#back').href='#'+prev[0]
  else $('#back').removeAttribute('href')
  if(next)$('#forward').href='#'+next[0]
  else $('#forward').removeAttribute('href')
  $('footer').innerHTML=(prev?`<a href="#${prev[0]}"><small>← Previous</small>${prev[1]}</a>`:'<span></span>')+(next?`<a href="#${next[0]}"><small>Next →</small>${next[1]}</a>`:'<a href="#transistor"><small>Return ↑</small>Transistor</a>')
  closeIndex()
  draw()
  reveal()
  $('main').scrollTop=0
  window.scrollTo(0,0)
}
function openIndex(focus){
  document.body.classList.add('open')
  reveal()
  if(focus)$('#filter').focus()
}
$('#filter').oninput=list
$('#filter').onkeydown=e=>{
  if(e.key==='Enter'){
    const target=$('#layers a')
    if(target){target.click();$('#filter').blur()}
  }
}
$('#layers').onclick=e=>{
  const a=e.target.closest('a')
  if(a&&a.hash===location.hash)render()
}
$('#browse').onclick=()=>openIndex(false)
$('#close').onclick=closeIndex
$('#about').onclick=()=>$('dialog').showModal()
$('#dismiss').onclick=()=>$('dialog').close()
window.onkeydown=e=>{
  if($('dialog').open||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.key==='Escape'){closeIndex();$('#filter').blur();reveal();return}
  if(e.target.matches('input'))return
  if(e.key==='/'){e.preventDefault();openIndex(true);return}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    const dest=layers[current-1+(e.key==='ArrowRight'?1:-1)]
    if(dest)location.hash=dest[0]
  }
}
window.onhashchange=render
render()
