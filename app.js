const $ = selector => document.querySelector(selector)
const pad = n => String(n).padStart(2,'0')
const slug = name => name.toLowerCase().replaceAll(' ','-')
const modal = $('dialog')
let current = 0
let source = ''
function route(i, steps=false) {
  return '#' + slug(layers[i].name) + (steps ? '-steps' : '')
}
function block() {
  return '<div class="code"><div><small>Terminal</small><button class="copy">Copy</button></div><pre><code></code></pre></div>'
}
function render(){
  let hash = location.hash.replace('#frameworks','#runtime')
  const lab = hash === '#lab'
  $('#guide').hidden = lab
  $('#lab').hidden = !lab
  $('#guideLink').classList.toggle('active',!lab)
  $('#labLink').classList.toggle('active',lab)
  if(lab){
    window.scrollTo(0,0)
    if(!$('#report').children.length) loadExample('sample')
    return
  }
  const steps = hash.endsWith('-steps')
  current = Math.max(0,layers.findIndex((l,i)=>route(i,steps)===hash))
  const layer=layers[current]
  drawStack(current)
  $('#count').textContent='Layer '+pad(current+1)+' / 07'
  $('.steps').innerHTML=layers.map((l,i)=>`<button aria-label="Go to ${l.name}" data-i="${i}" class="step ${i<=current?'on':''}"></button>`).join('')
  $('#overview').innerHTML=`<h2>${layer.name}</h2><p>${layer.intro}</p>
  <div class="chips">${layer.tags.map(t=>'<span>'+t+'</span>').join('')}</div>
  <div class="note"><small>Watch for</small><p>${layer.watch}</p></div>`
  $('#prev').disabled=!current
  $('#next').disabled=current===6
  $('#start').href=route(current,true)
  $('#start').textContent='View '+layer.steps.length+' steps ↓'
  $('#instructions').innerHTML=`<div class="rail">
    <small>Build guide</small>
    ${layers.map((l,i)=>`<a class="${i===current?'chosen':''}" href="${route(i,true)}"><span>${pad(i+1)}</span>${l.name}</a>`).join('')}
    <a href="#lab">Bottleneck lab →</a>
    <a href="#${slug(layer.name)}">↑ Stack map</a>
  </div><div class="manual"><small>Layer ${pad(current+1)} · ${layer.name}</small>
  <h2>${layer.title}</h2>
  ${layer.steps.map(([name,body,cmd],i)=>`<section class="instruction">
    <h3>${i+1}. ${name}</h3><p>${body}</p>${cmd?block():''}
    ${current===6 && i===1 ? '<details><summary>View the full Python source</summary>'+block()+'</details><a download href="agent.py">Download agent.py ↓</a>':''}</section>`).join('')}
  <div class="verify"><small>Checkpoint</small><p>${layer.check}</p>
  <small>Isolate the bottleneck</small><p>${layer.test}</p><a href="#lab">Open bottleneck lab →</a></div>
  <a href="${layer.ref[1]}" target="_blank" rel="noopener">${layer.ref[0]} →</a>
  <footer><a href="${current?route(current-1,true):'#hardware'}">← ${current?'Previous':'Map'}</a>
  <a class="primary" href="${current===6?'#lab':route(current+1,true)}">${current===6?'Bottleneck lab':layers[current+1].name} →</a></footer></div>`
  document.querySelectorAll('.instruction').forEach((s,i)=>{
    if(layer.steps[i][2]) s.querySelector('code').textContent=layer.steps[i][2]
  })
  if(current===6) $('details code').textContent=source||'Use the download link below to view the source.'
  if(steps) $('#instructions').scrollIntoView()
  else if(innerWidth<=620&&window.scrollY>140) document.querySelector(".map").scrollIntoView()
  else window.scrollTo(0,0)
}
fetch('agent.py').then(r=>r.ok?r.text():'').then(s=>{
  source=s
  if(s && $('details code')) $('details code').textContent=s
}).catch(()=>{})
function go(i){
  if(layers[i])location.hash=route(i)
}
window.onhashchange=render
document.addEventListener('click',async e=>{
  const layer=e.target.closest('[data-i]')
  if(layer)go(+layer.dataset.i)
  if(e.target.matches('.copy')){
    const btn=e.target, code=btn.closest('.code').querySelector('code')
    try{
      await navigator.clipboard.writeText(code.textContent)
      btn.textContent='Copied ✓'
    }catch{
      const range=document.createRange()
      range.selectNodeContents(code)
      window.getSelection().removeAllRanges()
      window.getSelection().addRange(range)
      btn.textContent='Selected · copy manually'
    }
    setTimeout(()=>btn.textContent='Copy',2000)
  }
})
$('#prev').onclick=()=>go(current-1)
$('#next').onclick=()=>go(current+1)
window.onkeydown=e=>{
  if(modal.open||$('#guide').hidden||e.altKey||e.metaKey||e.ctrlKey)return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    let i=current+(e.key==='ArrowRight'?1:-1)
    if(layers[i])location.hash=route(i,location.hash.endsWith('-steps'))
  }
  if(e.target.matches('.tier')&&['Enter',' '].includes(e.key)){
    e.preventDefault()
    go(+e.target.dataset.i)
  }
}
function show(title,body){$('#info').innerHTML='<h2>'+title+'</h2>'+body;modal.showModal()}
$('#close').onclick=()=>modal.close()
$('#terms').onclick=()=>show('Glossary',Object.entries({'Bandwidth':'How much data can move per second. Generating one token can require reading much of the model.','Decode':'The phase that generates subsequent output tokens sequentially.','GGUF':'A file format that includes model tensors and metadata.','Harness':'The code that constructs messages, checks model actions, runs tools and decides when to stop.','Prefill':'Processing the input tokens before sequential generation.','Quantization':'Representing numerical weights with fewer bits to reduce memory use.','Schema':'A description of the permitted fields and types in a response.','API':'An interface programs use to exchange requests and responses.','Attention':'A calculation that weighs information from other tokens in context.','Batching':'Processing multiple sequences together to share compute resources.','CPU':'A general-purpose processor that can coordinate tasks or run a model itself.','GPU':'A processor that performs many calculations in parallel.','Inference':'Running a trained model on new input.','Kernel':'A program that executes a specific computation on a device.','KV cache':'Stored attention keys and values that save work when generating later tokens.','Sampling':'Choosing a token from a probability distribution.','Tensor':'An array of numbers with one or more dimensions, or a scalar.','Token':'A unit of input or output, often a word or part of one.','TPU':'Google’s Tensor Processing Unit, a chip designed for machine learning.','Weights':'Numerical parameters learned during training.'}).map(([k,v])=>'<strong>'+k+'</strong><p>'+v+'</p>').join(''))
setupLab()
render()
