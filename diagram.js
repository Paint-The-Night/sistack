const ink='#292e29',hot='#cf4016',orange='#f26334',tint='#ffdec9',paper='#fffef9',muted='#555e55'
const round=n=>typeof n==='number'?String(Math.round(n*1000)/1000).replace('-','−'):n
const txt=(x,y,t,size=20,c=ink,b=500,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-size="${size}" font-weight="${b}" fill="${c}">${t}</text>`
const line=(d,c=ink,w=2,more='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`
const shape=(d,fill,stroke=ink)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-linejoin="round" stroke-width="1.6"/>`
const dot=(x,y,c=ink,r=5)=>`<circle cx="${x}" cy="${y}" fill="${c}" r="${r}"/>`
const rect=(x,y,w,h,fill=paper,c=ink,r=9)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${c}" stroke-width="1.7"/>`
const arrow=(x,y,end)=>line('M'+x+' '+y+'H'+end,muted,2.2)+line('M'+(end-8)+' '+(y-7)+'l8 7-8 7',muted,2.2)
const tile=(x,y,w,h,v,on=false,size=23)=>rect(x-w/2,y-h/2,w,h,on?tint:paper,on?hot:ink)+txt(x,y,round(v),size,on?hot:ink,600)
const label=(x,y,v)=>txt(x,y,v,18,muted,500)
const map=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const vec=(...items)=>'['+items.map(round).join(', ')+']'
const show=(x,name,value,on=false)=>label(x,63,name)+tile(x,124,162,76,value,on,22)
const flow=(a,b,c,op='→')=>show(102,...a)+show(310,...b)+show(518,...c,true)+(op==='→'?arrow(191,124,219):txt(206,124,op,29))+arrow(401,124,427)
function transistor(on){
 const color=on?hot:muted
 return shape('M99 133L237 74 519 123 380 183Z','#f1f0e7')+
 shape('M99 133L380 183V230L99 180Z','#d0d2c9')+
 shape('M380 183L519 123V170L380 230Z','#afb4ac')+
 shape('M99 133L380 183V230L99 180Z','url(#hatch)')+
 shape('M128 138L238 91 307 103 197 150Z','#9aaea6')+
 shape('M128 138L197 150V174L128 162Z','#7c958b')+
 shape('M284 166L394 119 467 132 357 179Z','#9aaea6')+
 shape('M284 166L357 179V203L284 190Z','#7c958b')+
 shape('M197 150L307 103 394 119 284 166Z',on?'#ffac7e':'#eae9e1')+
 shape('M197 150L284 166V176L197 160Z',on?orange:'#dedfd6')+
 shape('M197 138L307 91 394 107 284 154Z','#f6f2dd')+
 shape('M197 138L284 154V165L197 149Z','#fff9e7')+
 shape('M284 154L394 107V118L284 165Z','#d6d7c9')+
 shape('M197 108L307 61 394 77 284 124Z',on?'#ffac76':'#e0e0d5')+
 shape('M197 108L284 124V154L197 138Z',on?orange:'#bebfb7')+
 shape('M284 124L394 77V107L284 154Z',on?'#da4920':'#a6a9a0')+
 line('M174 133V79H128M424 135V83H491M295 91V43',ink,1.6)+dot(174,133)+dot(424,135)+dot(295,91)+
 txt(118,78,'Source',19,ink,600,'end')+txt(501,82,'Drain',19,ink,600,'start')+txt(295,24,'Gate',20,color,600)+
 line('M236 161L195 204H148',color,1.6)+dot(236,161,color,3)+txt(138,204,on?'Channel':'Off',19,color,600,'end')+
 (on?line('M341 181L166 150',paper,3,'stroke-dasharray="5 10" class="flow"'):'')
}
function logic(i,{a,b}){
 if(i===3)return line('M100 118H245M354 118H510')+shape('M245 60V176L345 118Z',paper)+dot(355,118,ink,11)+dot(355,118,paper,8)+tile(92,118,76,66,a,a)+tile(524,118,76,66,1-a,!a)+label(92,55,'Input')+label(524,55,'Output')
 const gate=(x,y,q)=>shape(`M${x} ${y-35}h60a35 35 0 0 1 0 70h-60Z`,q?tint:paper)+dot(x+103,y,ink,8)+dot(x+103,y,paper,6)+txt(x+39,y,'&',24,ink,600)
 if(i===4)return line('M130 64H210V100H255M130 172H210V136H255M363 118H501')+gate(255,118,!(a&&b))+tile(110,64,72,56,'A '+a,a)+tile(110,172,72,56,'B '+b,b)+tile(508,118,94,68,1-a*b,!(a*b))+label(508,54,'Output')
 return line('M103 38H260M103 197H260M370 56H516M370 179H516M410 56V90L211 146V161H260M410 179V145L211 89V74H260')+dot(410,56)+dot(410,179)+gate(260,56,a)+gate(260,179,!a)+txt(89,38,'Set',20,ink,600,'end')+txt(89,196,'Reset',20,ink,600,'end')+tile(518,56,100,54,'Q = '+a,a)+tile(518,179,100,54,'Q̅ = '+(1-a),!a)
}
function track(i,{g,s,blocked},m){
 const X=n=>106+n*204
 let out=line('M106 123H514','#a4a99f',6)+map(3,n=>dot(X(n),123,ink,11)+dot(X(n),123,paper,8)+txt(X(n),173,n,21))
 out+=line(`M${X(g)} 96V44`,hot,3)+shape(`M${X(g)} 44l41 14-41 14Z`,orange,hot)+txt(X(g),23,'Target',18,hot,600)
 if(i>=34 && m.move && !(i===35&&blocked)){
   const x=X(s),d=m.move
   out+=line(`M${x+34*d} 123h${136*d}m${-10*d} -9l${10*d} 9 ${-10*d} 9`,hot,4)
 }
 if(i===35&&blocked&&m.move)out+=rect(X(s)+102*m.move-8,85,16,76,ink,ink,2)
 return out+dot(X(s),123,ink,23)+dot(X(s),123,orange,18)+dot(X(s),123,paper,6)+txt(X(s),208,'Position',18,ink,600)
}
function graphic(i,state,m){
 const {a,b,word,addr,g,s,phase,weight,voltage,row,carry}=state
 const {q,alpha,beta,mix,L,R,c,y,scores,move}=m
 const signed=word>7?word-16:word
 const bits=word.toString(2).padStart(4,'0')
 const ab=addr.toString(2).padStart(2,'0')
 const names=['Left','Stay','Right']
 switch(i){
 case 1:return transistor(a)
 case 2:{
   const x=60+voltage*50
   return rect(60,96,150,48,'#d7ded5',ink,0)+rect(210,96,200,48,'url(#hatch)',ink,0)+rect(410,96,150,48,tint,hot,0)+
   label(135,173,'Low · 0')+label(310,173,'Uncertain')+label(485,173,'High · 1')+line('M'+x+' 74V147',hot,3)+dot(x,94,hot,6)+txt(x,49,(voltage/10).toFixed(1)+' V',22,hot,600)
 }
 case 3:case 4:case 5:return logic(i,state)
 case 6:case 7:return label(81,65,'Address')+tile(81,120,94,60,ab)+arrow(138,120,186)+rect(196,27,90,186)+txt(241,120,'1 of 4',19)+map(4,n=>{
   const yy=51+46*n,sel=n===addr
   return line(`M286 ${yy}H397`,sel?hot:'#afb2ab',sel?4:2)+tile(458,yy,136,38,i===6?'Row '+n:['1001','0110','0001','1110'][n],sel,20)
 })
 case 8:case 9:case 10:{
   const vals=[i===8?8:-8,4,2,1].map(n=>i===10?n/4:n)
   return map(4,n=>label(70+n*106,53,round(vals[n]))+tile(70+n*106,115,78,70,bits[n],+bits[n],29)+txt(70+n*106,178,round(vals[n]*bits[n]),20))+txt(462,115,'=',30)+tile(542,115,92,70,i===8?word:i===9?signed:signed/4,true)
 }
 case 11:return map(3,n=>tile(88,47+n*70,130,46,['A  '+a,'B  '+b,'Carry  '+carry][n])+arrow(162,47+n*70,225))+rect(235,56,140,122)+txt(305,103,'Full',20)+txt(305,131,'adder',20)+arrow(385,81,447)+arrow(385,153,447)+tile(529,81,144,56,'Sum  '+((a+b+carry)%2),true,19)+tile(529,153,144,56,'Carry  '+Math.floor((a+b+carry)/2),true,19)
 case 12:return show(102,'Product','5 × '+addr)+arrow(198,124,240)+tile(322,88,130,50,(addr>>1)+' × 10')+tile(322,160,130,50,(addr%2)+' × 5')+txt(236,160,'+',23)+arrow(404,124,452)+tile(522,124,106,70,5*addr,true)
 case 13:return map(4,n=>tile(91+146*n,106,126,62,['Read','Multiply','Add','Advance'][n],phase===n,20)+(n<3?arrow(156+146*n,106,172+146*n):''))+line('M529 137V185H91V147m-7 9 7-9 7 9',muted)
 case 14:return flow(['Weights','[1, −1]'],['Input',vec(g,s)],['Dot product',g-s],'·')
 case 15:return flow(['Input',vec(g,s)],['Two rows','a−b, b−a'],['Result',vec(g-s,s-g)])
 case 16:return flow(['Weight',weight],['Prediction','2 × '+weight],['Squared error',(2*weight-6)**2])
 case 17:case 34:case 35:case 36:return track(i,state,m)
 case 18:return map(3,n=>label(111+198*n,42,'Symbol '+n)+tile(111+198*n,119,150,62,vec(n,0),g===n||s===n)+txt(111+198*n,184,g===n&&s===n?'Both':g===n?'Target':s===n?'Position':'',18,hot))
 case 19:return flow(['Embedding',vec(g,0)],['Slot flag','[0, 1]'],['Target vector',vec(g,1)],'+')
 case 20:return flow(['Sensor',vec(s,0)],['Read x + bias',s+' + 1'],['Query',q])
 case 21:case 22:return map(2,n=>{
   const v=n?s:g,yy=66+n*103
   return txt(72,yy,n?'Sensor':'Target',20)+tile(218,yy,137,63,vec(v,1-n))+arrow(300,yy,351)+tile(459,yy,181,63,i===21?'Key = '+(1-n):vec(0,v),true)
 })
 case 23:return flow(['Query',q],['Keys','[1, 0]'],['Scores',vec(q,0)],'×')
 case 24:return label(312,33,'Target')+label(473,33,'Sensor')+map(2,n=>txt(121,90+81*n,n?'Sensor row':'Target row',19,ink,n===row?700:400)+map(2,j=>tile(312+j*161,90+81*n,146,64,j<=n?'Visible':'Hidden',n===row&&j<=n,20)))
 case 25:return label(60,50,'Target')+label(558,50,'Sensor')+rect(35,80,550,64,paper,ink,0)+rect(35,80,550*alpha,64,tint,hot,0)+txt(102,182,round(100*alpha)+'%',23,hot,600)+txt(518,182,round(100*beta)+'%',23,ink,600)+txt(310,112,'q = '+q,21,hot,600)
 case 26:return flow(['Target share',round(alpha)+' × '+g],['Sensor share',round(beta)+' × '+s],['Mixture',mix],'+')
 case 27:return flow(['Input',vec(s,0)],['Attention',vec(0,mix)],['State',vec(s,mix)],'+')
 case 28:return flow(['State',vec(s,mix)],['Subtract','s−m, m−s'],['Features',vec(s-mix,mix-s)])
 case 29:return flow(['Features',vec(s-mix,mix-s)],['Keep positive','max(0, x)'],['L and R',vec(L,R)])
 case 30:return flow(['L and R',vec(L,R)],['Correction','2R − L'],['Update',vec(0,c)])
 case 31:return flow(['State',vec(s,mix)],['Update',vec(0,c)],['New state',vec(s,y)],'+')
 case 32:case 33:return map(3,n=>{
   const selected=i===33&&n===move+1
   return label(110+n*200,58,names[n])+tile(110+n*200,121,161,68,scores[n],selected,26)+txt(110+n*200,185,i===32?['s − y','0.5','y − s'][n]:selected?'Selected':'',19,selected?hot:muted,600)
 })
 }
}
