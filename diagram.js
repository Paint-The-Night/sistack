function drawStack(current){
let diagram='<defs><linearGradient id="plate" x2="0.3" y2="1"><stop stop-color="#fffef7"/><stop offset="1" stop-color="#e5e4db"/></linearGradient></defs>'
for(let i=0;i<7;i++){
let active=i===current,y=424-i*54,c=active?'#a73818':'#585950',ink=active?'#fff1ce':'#86877c',accent=active?'#df4927':'#282923'
let traces=''
for(let j=-3;j<=3;j++)for(let k=0;k<4;k++)traces+='<path transform="rotate('+k*90+')" d="M'+j*10+' 46v19l'+j*4+' 14v13m0 3v3"/>'
let art=i===6?'<g transform="matrix(1 .45 -1 .45 0 0)" fill="none" stroke="'+ink+'" stroke-width="1.6"><rect x="-103" y="-103" width="206" height="206" rx="9" stroke-dasharray="3 5"/><rect x="-43" y="-43" width="86" height="86" rx="8"/>'+traces+'<path stroke="#363731" stroke-width="6" d="M-24 -17l17 17-17 17M3 17h23"/></g>':''
diagram+=`<g class="tier" role="button" tabindex="0" data-i="${i}" aria-label="${layers[i].name}" aria-pressed="${active}" transform="translate(206 ${y})">
<g stroke="${c}" stroke-width="1.5" stroke-linejoin="round">
<path fill="${active?'#ed5026':'#e7e6de'}" d="M-180 0v19q0 6 9 10L-10 101q10 5 20 0l161-72q9-4 9-10V0Z"/>
<path fill="${active?'#c84119':'#c6c6bb'}" d="M0 104q5 0 10-3l161-72q9-4 9-10V0L0 77Z"/>
<path fill="${active?'#ff7040':'url(#plate)'}" d="M-171-7L-10-79q10-5 20 0L171-7q18 7 0 15L10 81q-10 5-20 0L-171 8q-18-8 0-15Z"/>
</g>${art}
<g fill="${active?'#fff4d6':'#63645c'}" transform="translate(-151 30) skewY(24)">${Array.from({length:3+i},(_,j)=>'<rect x="'+j*8+'" width="4" height="8" rx="1"/>').join('')}</g>
<path d="M161 22h55" stroke="${accent}" stroke-dasharray="3 3"/><circle cx="161" cy="22" r="3" fill="${accent}"/>
<rect x="213" y="0" width="216" height="44" rx="9" fill="${active?'#ffe6d9':'#f8f7f2'}"/>
<text x="224" y="28" font-family="monospace" font-size="15" fill="${active?accent:'#77786e'}">${pad(i+1)}</text><text x="254" y="28" font-size="17" font-weight="600" fill="${accent}">${layers[i].name}</text></g>`
}
$('#stack').innerHTML=diagram
}
