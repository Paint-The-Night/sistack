const stages=[
  ['Prompt processing','Compare the input tokens in the two calls below. The second call repeats the conversation. Shorten instructions or test prefix caching, then check that all three lookups still pass.','model'],
  ['Generation','Compare tokens per second with the tg64 benchmark. Reduce unnecessary output first. If both are slow, compare one and two threads with the same weights.','compute-libraries'],
  ['Tool lookup','Time the lookup without the model. Remove any injected delay. For real data, compare a cold read with a warm read and check storage latency before caching.','harness'],
  ['Other time','Check for other clients waiting on the same slot. Repeat with one client and time HTTP, JSON parsing and validation separately. This remainder cannot identify a cause by itself.','inference-engine']
]
const ms = n=>n.toLocaleString('en-US',{maximumFractionDigits:n<1?2:1})+' ms'
const percent = n=>(n>0&&n<.001?'<0.1':(100*n).toFixed(1))+'%'
let activeTrace,baseline,revision=0
function summarize(data){
  const valid=n=>Number.isFinite(n)&&n>=0&&n<=1e8
  const rows=data?.runs
  if(data?.version!==1||!Array.isArray(rows)||!rows.length||rows.length>30)throw Error()
  return rows.map(r=>{
    if(!valid(r?.wall_ms)||!r.wall_ms||!valid(r.tool_ms)||!Array.isArray(r.calls)||r.calls.length!==2)throw Error()
    let prompt=0,decode=0
    for(const c of r.calls){
      for(const k of ['prompt','predicted']){
        const n=c[k+'_n']
        if(!valid(n)||!Number.isInteger(n)||!valid(c[k+'_ms']))throw Error()
      }
      prompt+=c.prompt_ms
      decode+=c.predicted_ms
    }
    let extra=r.wall_ms-prompt-decode-r.tool_ms
    if(extra<0)throw Error()
    return {calls:r.calls,total:r.wall_ms,parts:[prompt,decode,r.tool_ms,extra]}
  }).sort((a,b)=>a.total-b.total)
}
async function receive(promise,label,key){
  const ticket=++revision
  $('#error').textContent=''
  try{
    const rows=summarize(await promise)
    if(ticket!==revision)return
    activeTrace={rows,label,key}
    displayTrace()
  }catch{
    if(ticket===revision)$('#error').textContent=key==='file'?'Choose a valid trace.json produced by agent.py (up to 1 MB). The previous results are unchanged.':'Could not load the example. Try again.'
  }
}
function loadExample(key){
  receive(fetch(key+'.json').then(r=>r.json()),key==='sample'?'Reference run':'Slow tool · 2 s delay',key)
}
function displayTrace(){
  const {rows,label,key}=activeTrace
  const r=rows[Math.ceil(rows.length/2)-1]
  const {parts,total}=r
  const largest=Math.max(...parts),idx=parts.indexOf(largest)
  const delta=(n,ref)=>'<span class="delta">'+(n>ref?'+':n<ref?'−':'')+ms(Math.abs(n-ref))+'</span>'
  const diff=(i)=>baseline?delta(parts[i],baseline.r.parts[i]):''
  for(const id of ['sample','delayed'])$('#'+id).classList.toggle('chosen',key===(id==='sample'?'sample':'slow'))
  const rate=(n,t)=>t?(1000*n/t).toFixed(1)+' tok/s':'—'
  $('#report').innerHTML=`<article class="timings">
    <div class="bar"><small id="traceName"></small><button id="pin">${baseline?'Clear comparison ×':'Pin as baseline +'}</button></div>
    <h2>${ms(total)} ${baseline?delta(total,baseline.r.total):''}</h2>
    <p>Median-ranked task · ${rows.length} run${rows.length===1?'':'s'} · Range ${ms(rows[0].total)} – ${ms(rows.at(-1).total)}</p>
    <div class="timeline">${parts.map((p,i)=>`<div class="s${i}" style="width:${100*p/total}%"></div>`).join('')}</div>
    ${baseline?'<p>Changes versus <strong id="baselineName"></strong></p>':''}
    ${parts.map((p,i)=>`<div class="stage"><span><i class="s${i}"></i>${stages[i][0]}</span><strong>${ms(p)}</strong><span>${percent(p/total)}</span>${diff(i)}</div>`).join('')}
    <div class="note"><small>Largest share · ${percent(largest/total)}</small><h3>${stages[idx][0]}</h3><p>${stages[idx][1]}</p>
    <p>Halving this stage alone would bring the task to <strong>${ms(total-largest/2)}</strong> if everything else stayed constant.</p>
    <a href="#${stages[idx][2]}-steps">See the diagnostic steps →</a></div></article>
    <div class="calls"><h2>Inside the two calls</h2>
    <div class="pair">${r.calls.map((c,i)=>`<div class="verify"><small>0${i+1} / ${i?'Return count':'Select item'}</small>
    <h3>${c.prompt_n} input tokens</h3><p>${ms(c.prompt_ms)} · ${rate(c.prompt_n,c.prompt_ms)}</p>
    <h3>${c.predicted_n} output tokens</h3><p>${ms(c.predicted_ms)} · ${rate(c.predicted_n,c.predicted_ms)}</p></div>`).join('')}</div>
    <p>${key==='file'?'Imported traces are processed only in this tab.':'Recorded with Qwen2.5 0.5B Q4_K_M on a Linux VM with a two-CPU quota, two threads and a warm server. Your timings will vary.'}</p>
    <details><summary>How to read these measurements</summary><p>Each task uses two sequential requests. The server reports prompt and generation time for each. Python times the tool and the whole task. Other time is the remainder, including any waiting. Startup and writing the trace file are excluded.</p>
    <p>The report uses one complete task at the middle rank by wall time (lower middle for even counts). The largest share is a place to investigate. CPU, RAM and disk can affect several stages. Pin a baseline, change one setting and import a new trace to compare.</p></details></div>`
  $('#traceName').textContent=label
  if(baseline)$('#baselineName').textContent=baseline.label
  $('#pin').onclick=()=>{baseline=baseline?null:{label,r};displayTrace()}
}
function setupLab(){
  $('#sample').onclick=()=>loadExample('sample')
  $('#delayed').onclick=()=>loadExample('slow')
  $('#browse').onclick=()=>$('#file').click()
  $('#file').onchange=e=>{
    const file=e.target.files[0]
    if(file)receive(file.size<=1000000?file.text().then(JSON.parse):Promise.reject(),file.name,'file')
    e.target.value=''
  }
  const specs=[['RAM limit (GiB)',8],['Weights (MiB)',469],['Layers',24],['KV heads',2],['Head width',64],['Total tokens',2048],['Reserve (GiB)',2]]
  $('.fields').innerHTML=specs.map(([name,n],i)=>`<label>${name}<input type="number" min="${i===6?0:i>=2?1:0.01}" max="10000000" step="${i>=2&&i<=5?1:'any'}" value="${n}"></label>`).join('')
  const inputs=[...document.querySelectorAll('.fields input')]
  function budget(){
    if(inputs.some((x,i)=>!x.value||!x.validity.valid||(i>=2&&i<=5&&!Number.isInteger(+x.value)))){
      $('#budget').textContent='Check each input. Layer, head, width and token counts must be positive whole numbers.'
      return
    }
    const [ram,w,l,h,d,n,res]=inputs.map(x=>+x.value)
    const kv=4*l*h*d*n/1048576
    const usage=(w+kv)/1024+res
    $('#budget').innerHTML=`<strong>${kv.toLocaleString('en-US',{maximumFractionDigits:2})} MiB cache · ${usage.toFixed(2)} GiB with reserve</strong><p>${Math.abs(ram-usage).toFixed(2)} GiB ${usage>ram?'over budget. Reduce context or choose smaller weights.':'remaining. Check actual peak usage during inference.'}</p>`
  }
  $('.fields').oninput=budget
  $('#reset').onclick=()=>{inputs.forEach((x,i)=>x.value=specs[i][1]);budget()}
  budget()
}
