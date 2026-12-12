// One station = one turn of a 20-tooth pulley with a 2 mm belt pitch.
const stationX=n=>160+160*n
const onMachine=()=>[0,17,34,35,36].includes(current)
let timer=0, frame=0, running=false, phase='ready', command=0
function clearMotion(){
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  running=false
  phase='ready'
  command=0
}
function pulley(x){
  return `<g transform="translate(${x} 174)"><g class="pulley">`+
    dot(0,0,ink,27)+dot(0,0,'url(#metal)',24)+
    map(20,i=>`<path d="M0 -22V-25" stroke="#444a44" stroke-width="2" transform="rotate(${18*i})"/>`)+
    dot(0,0,'#575f59',17)+dot(0,0,'#d1d2c8',14)+
    map(4,i=>`<g transform="rotate(${90*i})">${dot(0,-10,ink,2.6)}</g>`)+
    dot(0,0,ink,6)+dot(0,0,'#c3c9c1',4)+line('M0 -19V-12',orange,4)+'</g></g>'
}
function camera(){
  return `<g id="carriage" transform="translate(${stationX(state.s)} 0)">`+
    rect(-9,140,18,75,'#7a8179',ink,3)+rect(-9,207,18,9,orange,ink,2)+
    rect(-56,130,112,30,'url(#metal)',ink,4)+rect(-41,124,82,11,'#404641',ink,3)+
    rect(-42,150,84,14,'#de5429',ink,2)+
    map(4,i=>dot(-33+i*22,157,'#402e23',2.3))+
    rect(-26,113,52,12,'#737972',ink,2)+rect(-48,106,96,10,ink,ink,3)+
    rect(-61,38,28,16,'#9ba198',ink,4)+rect(33,40,27,12,'#454942',ink,2)+
    map(6,i=>line('M'+(36+i*4)+' 41v9','#a5aaa1',1.2))+
    shape('M-68 55Q-68 49 -61 49H-31L-22 34H22L31 49H62Q68 49 68 56V102Q68 109 61 109H-62Q-68 109 -68 102Z','url(#camera)')+
    rect(-67,53,25,55,'#3f443f',ink,5)+
    map(6,i=>line('M'+(-64+i*3.5)+' 58v44','#292d29',1.2))+
    rect(-14,38,28,6,'#bfc5bb',ink,1)+dot(54,61,'#1d221e',5)+dot(54,61,'#ff7043',3)+
    rect(39,87,21,12,'#c9cbc0',ink,2)+txt(49,93,'SI',9,ink,700)+
    dot(0,79,'#161b19',38)+dot(0,79,'#787f76',35)+dot(0,79,'#202520',33)+
    map(48,i=>`<path d="M0 48v-3" transform="rotate(${i*7.5} 0 79)" stroke="#85877c"/>`)+
    dot(0,79,'#ef6534',29)+dot(0,79,ink,27)+dot(0,79,'url(#glass)',23)+
    dot(0,79,'#0d1617',12)+dot(-6,71,'#b4d2ca',5)+dot(8,88,'#799389',2.6)+
    dot(-48,144,ink,3)+dot(48,144,ink,3)+'</g>'
}
function machineArt(){
  const x=stationX(state.g)
  return `<svg viewBox="0 0 640 295" role="img" aria-label="Belt-driven camera at station ${state.s}. Target station ${state.g}.">
  <defs>
  <linearGradient id="metal" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset=".4" stop-color="#d5d9d0"/><stop offset="1" stop-color="#8d948c"/></linearGradient>
  <linearGradient id="camera" x2="0" y2="1"><stop stop-color="#686e66"/><stop offset=".3" stop-color="#41473f"/><stop offset="1" stop-color="#242923"/></linearGradient>
  <radialGradient id="glass"><stop stop-color="#101b19"/><stop offset=".75" stop-color="#436560"/><stop offset="1" stop-color="#141e1e"/></radialGradient>
  </defs>`+
  rect(42,210,556,23,'url(#metal)',ink,4)+rect(52,233,52,12,ink,ink,3)+rect(536,233,52,12,ink,ink,3)+
  rect(57,154,526,40,'#b7bcb3',ink,2)+rect(66,162,508,20,'url(#metal)',ink,2)+
  line('M89 169H545',paper,3)+line('M90 186H544','#585e57',2)+
  map(21,i=>line('M'+(120+i*20)+' 193v-'+(i%2?4:8),ink,1))+
  rect(26,133,79,82,'url(#camera)',ink,6)+rect(33,139,65,69,'url(#metal)',ink,4)+
  rect(541,139,65,78,'url(#metal)',ink,5)+
  [39,92,547,599].map(n=>dot(n,145,ink,3)+dot(n,203,ink,3)).join('')+
  line('M66 149H573a25 25 0 0 1 0 50H66a25 25 0 0 1 0 -50',ink,8)+
  line('M66 149H573M573 199H66','#a3aa9e',3,'stroke-dasharray="4 4" class="belt"')+
  pulley(66)+pulley(573)+
  txt(65,79,'Motor',19,ink,600)+line('M66 96V132',muted,1.6)+
  txt(573,80,'Belt',19,ink,600)+line('M572 96L527 146',muted,1.6)+dot(527,146,muted,3)+
  map(3,i=>{
    const sx=stationX(i)
    return rect(sx-21,211,42,21,'#3c4440',ink,4)+dot(sx,222,i===state.s?'#8af6b4':'#151e1b',6).replace('<circle','<circle class="sensor"')+
      txt(sx,255,i,22,i===state.g?hot:ink,700)
  })+
  txt(65,274,'Sensors',17,muted,600)+line('M107 273L140 230',muted,1.5)+
  txt(x,279,'Target',17,hot,600)+
  (state.blocked&&state.s!==state.g?rect(stationX(state.s)+Math.sign(state.g-state.s)*77-6,97,12,49,orange,ink,2):'')+
  camera()+'</svg>'
}
function indicators(){
  const {g,s}=state
  const moving=phase==='moving',failed=phase==='fault',done=s===g&&!moving
  const direction=command===1?'Right':'Left'
  const signal=moving?'In transit':'Station '+s
  const drive=phase==='jam'?'Trying':moving?'Stepping '+direction.toLowerCase():failed?'Stopped':'Holding'
  const verdict=phase==='jam'?'Waiting':failed?'Fault':done?'Goal reached':moving?'In motion':phase==='decide'?direction:phase==='check'?'Checking':'Ready'
  let message='Choose a target and press Run. The green light shows which sensor detects the camera.'
  if(current===17) message='A magnet on the carriage switches on the sensor beneath it. Its station number becomes the position input.'
  if(phase==='decide')message='Sensor '+s+' is active. The model compares position '+s+' with target '+g+' and chooses '+direction.toLowerCase()+'.'
  if(moving)message='The driver sends current through the motor coils in sequence. The pulley turns and the belt pulls the camera '+direction.toLowerCase()+'.'
  if(phase==='check')message='The pulse train ends. Sensor '+s+' confirms the move. '+(done?'The camera is at its target.':'The controller still needs another move.')
  if(phase==='jam')message='The controller requested a move. The rail is blocked, so the starting sensor stays on. The next sensor has not responded.'
  if(failed)message='The camera never reached the next sensor. The controller cancels the move and reports a fault.'
  else if(done)message='Sensor '+s+' matches target '+g+'. The controller sends no more step pulses. The motor holds the camera in place.'
  else if(!running&&state.blocked)message='The orange stop blocks the rail. Press Run to see how the controller detects a failed move.'
  else if(!running&&phase==='paused')message='Sensor '+s+' is active. The target is still '+g+'. Press Run to continue.'
  $('#readings').innerHTML=[['Sensor',signal],['Controller',verdict],['Motor',drive]].map(([name,value])=>`<div><small>${name}</small><strong>${value}</strong></div>`).join('')
  const bits=['100','010','001'][s]
  const wires=moving?'000':bits
  const compare=moving?'Waiting':failed?'No arrival':s===g?'Match':'Different'
  const detail=['Pins '+wires,compare,phase==='jam'?'Pulses sent':moving?'0 / 200 pulses':'No pulses']
  $('#readings').querySelectorAll('div').forEach((d,i)=>{
    const value=document.createElement('span')
    value.textContent=detail[i]
    if(i===2)value.id='pulses'
    d.append(value)
  })
  $('#narration').textContent=message
}
function drawMachine(){
  const {g,s,blocked}=state
  $('#drawing').innerHTML=machineArt()
  $('#controls').innerHTML=switches('Target','g',[0,1,2])+
    (current===17?switches('Position','s',[0,1,2]):actions([['run',g===s?'Replay':'Run'],['step','One move'],['reset','Reset'],...([35,36].includes(current)?[['block',blocked?'Unblock':'Block rail']]:[])]))
  const one=$('[data-action=step]')
  if(one)one.disabled=g===s
  const block=$('[data-action=block]')
  if(block)block.disabled=g===s
  indicators()
}
function travel(auto){
  const {s,g}=state
  if(s===g){running=false;drawMachine();return}
  command=model(g,s).move
  phase='decide'
  running=true
  indicators()
  $('#controls').querySelectorAll('button').forEach(b=>b.disabled=b.dataset.action!=='reset')
  timer=setTimeout(()=>{
    if(state.blocked){
      phase='jam'
      indicators()
      timer=setTimeout(()=>{
        phase='fault'
        running=false
        drawMachine()
      },1400)
      return
    }
    phase='moving'
    indicators()
    const speed=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1300
    const timing={duration:speed,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'}
    $('.sensor[fill="#8af6b4"]').setAttribute('fill','#151e1b')
    const motion=$('#carriage').animate([s,s+command].map(n=>({transform:'translateX('+stationX(n)+'px)'})),timing)
    document.querySelectorAll('.pulley').forEach(w=>w.animate([{transform:'rotate(0deg)'},{transform:'rotate('+command*360+'deg)'}],timing))
    $('.belt').animate([{strokeDashoffset:0},{strokeDashoffset:-command*160}],timing)
    function countPulses(){
      const fraction=motion.effect.getComputedTiming().progress||0
      $('#pulses').textContent=Math.floor(200*fraction)+' / 200 pulses'
      frame=requestAnimationFrame(countPulses)
    }
    if(speed)countPulses()
    timer=setTimeout(()=>{
      cancelAnimationFrame(frame)
      state.s+=command
      phase='check'
      $('#drawing').innerHTML=machineArt()
      indicators()
      if(auto&&state.s!==g)timer=setTimeout(()=>travel(true),950)
      else {running=false;phase='paused';drawMachine()}
    },speed)
  },950)
}
function machineClick({key,n,action}){
  if(running&&action!=='reset')return
  clearMotion()
  if(key)state[key]=Number(n)
  if(action==='reset')Object.assign(state,{g:2,s:0,blocked:0})
  if(action==='block')state.blocked=1-state.blocked
  if(action==='run'&&state.s===state.g)state.s=state.g===0?2:0
  if(state.s===state.g)state.blocked=0
  drawMachine()
  if(action==='run'||action==='step')travel(action==='run')
}
