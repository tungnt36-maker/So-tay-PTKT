/* Bộ vẽ sơ đồ minh hoạ – vẽ lúc chạy, không cần file ảnh.
   spec.p  : đường giá [x(0..1), y(0..1)] → tự sinh nến
   spec.c  : nến cho sẵn [[o,h,l,c],...] (x theo chỉ số nến)
   spec.ma : [20,50]  spec.bb:1  spec.sub:['vol','rsi','macd']
   hl, tl, box, ann, mk, ms, fib : các lớp ghi chú */
(function(){
const GN="#16a34a",RD="#dc2626",BL="#2563eb",OR="#ea7a00",PU="#7c3aed",GY="#8a8f98",GD="#c99400";
const COL={g:GN,r:RD,b:BL,o:OR,p:PU,y:GD,k:GY};
const col=c=>COL[c]||c||BL;
function rng(seed){let s=(seed||7)>>>0;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
function synth(sp){
  const n=sp.n||70,P=sp.p,r=rng(sp.seed||11),nz=sp.nz==null?.012:sp.nz;
  const yAt=x=>{for(let i=1;i<P.length;i++){if(x<=P[i][0]+1e-9){const a=P[i-1],b=P[i];const t=(x-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*t}}return P[P.length-1][1]};
  const cs=[];let prev=yAt(0);
  for(let i=0;i<n;i++){const x=i/(n-1);const c=yAt(x)+(r()-.5)*nz*2;const o=prev+(r()-.5)*nz*.8;
    const hi=Math.max(o,c)+r()*nz*1.3,lo=Math.min(o,c)-r()*nz*1.3;cs.push([o,hi,lo,c]);prev=c}
  if(sp.wick)sp.wick.forEach(w=>{const i=Math.round(w[0]*(n-1));const k=cs[i];if(!k)return;if(w[1]<0)k[2]=Math.min(k[2],Math.min(k[0],k[3])+w[1]);else k[1]=Math.max(k[1],Math.max(k[0],k[3])+w[1])});
  return cs}
function vols(sp,cs,pm){
  const r=rng((sp.seed||11)+5),n=cs.length;const v=cs.map((k,i)=>{const rng_=Math.abs(k[3]-k[0])+(k[1]-k[2])*.3;return .35+r()*.35+rng_*(pm?8:0.02)});
  (sp.vd||[]).forEach(d=>{for(let i=0;i<n;i++){const x=pm?i/(n-1):i;if(x>=d[0]&&x<=d[1])v[i]*=d[2]}});
  const sc=[];(sp.vs||[]).forEach(s=>{const i=pm?Math.round(s[0]*(n-1)):s[0];if(i>=0&&i<n){v[i]=Math.max(...v)*0+ (s[1]||3)*.55;sc[i]=s[2]}});
  return {v,sc}}
const sma=(a,p)=>a.map((_,i)=>i<p-1?null:a.slice(i-p+1,i+1).reduce((s,x)=>s+x,0)/p);
const ema=(a,p)=>{const k=2/(p+1);let e=null;return a.map((x,i)=>{e=e==null?x:x*k+e*(1-k);return i<p-1?null:e})};
function rsi(a,p=14){const out=a.map(()=>null);let g=0,l=0;for(let i=1;i<a.length;i++){const d=a[i]-a[i-1];if(i<=p){g+=Math.max(d,0);l+=Math.max(-d,0);if(i===p){g/=p;l/=p;out[i]=100-100/(1+g/(l||1e-9))}}else{g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p;out[i]=100-100/(1+g/(l||1e-9))}}return out}
function macd(a){const e12=ema(a,12),e26=ema(a,26);const m=a.map((_,i)=>e12[i]==null||e26[i]==null?null:e12[i]-e26[i]);const mm=m.filter(x=>x!=null);const s=ema(mm,9);let j=0;const sig=m.map(x=>x==null?null:s[j++]);return {m,sig,h:m.map((x,i)=>x==null||sig[i]==null?null:x-sig[i])}}
function bb(a,p=20,k=2){const m=sma(a,p);return m.map((x,i)=>{if(x==null)return null;const sl=a.slice(i-p+1,i+1);const sd=Math.sqrt(sl.reduce((s,y)=>s+(y-x)*(y-x),0)/p);return [x+k*sd,x,x-k*sd]})}
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
function txt(x,y,t,c,o){o=o||{};return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${c}" font-size="${o.fs||12}" font-weight="${o.fw||700}" text-anchor="${o.a||'middle'}" paint-order="stroke" stroke="var(--svgbg,#fff)" stroke-width="3" stroke-linejoin="round">${esc(t)}</text>`}

function draw(sp){
  const pm=!!sp.p;const cs=pm?synth(sp):sp.c;const n=cs.length;
  const W=640,PADL=10,PADR=sp.ma||sp.bb?52:16,MH=sp.mh||250,SH=86;const subs=sp.sub||[];
  const H=MH+subs.length*SH+8;
  const step=(W-PADL-PADR)/n;const X=i=>PADL+step*(i+.5);
  const XX=x=>pm?X(x*(n-1)):X(x);
  const closes=cs.map(k=>k[3]);
  let lo=Math.min(...cs.map(k=>k[2])),hi=Math.max(...cs.map(k=>k[1]));
  const extra=[];(sp.hl||[]).forEach(h=>extra.push(h[0]));(sp.tl||[]).forEach(t=>extra.push(t[1],t[3]));(sp.box||[]).forEach(b=>extra.push(b[2],b[3]));
  (sp.ms||[]).forEach(m=>extra.push(m[1],m[2]));
  extra.forEach(v=>{if(v<lo)lo=v;if(v>hi)hi=v});
  let bbv=null;if(sp.bb){bbv=bb(closes);bbv.forEach(b=>{if(b){lo=Math.min(lo,b[2]);hi=Math.max(hi,b[0])}})}
  const pad=(hi-lo)*.1||1;lo-=pad;hi+=pad;
  const Y=v=>8+(MH-24)*(1-(v-lo)/(hi-lo));
  let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(sp.h||'Sơ đồ')}" font-family="inherit">`;
  s+=`<rect x="0" y="0" width="${W}" height="${H}" fill="var(--svgbg,#fff)"/>`;
  for(let g=1;g<5;g++){const y=8+(MH-24)*g/5;s+=`<line x1="${PADL}" x2="${W-PADR}" y1="${y}" y2="${y}" stroke="var(--grid,#e7e9ee)" stroke-width="1"/>`}
  (sp.box||[]).forEach(b=>{const x1=XX(b[0]),x2=XX(b[1]),y1=Y(Math.max(b[2],b[3])),y2=Y(Math.min(b[2],b[3]));const c=col(b[4]);
    s+=`<rect x="${x1}" y="${y1}" width="${x2-x1}" height="${y2-y1}" fill="${c}" fill-opacity=".1" stroke="${c}" stroke-opacity=".5" stroke-dasharray="4 3" rx="4"/>`;if(b[5])s+=txt(x1+4,y1-5,b[5],c,{a:'start',fs:11})});
  if(bbv){const up=[],md=[],dn=[];bbv.forEach((b,i)=>{if(b){up.push(`${X(i)},${Y(b[0])}`);md.push(`${X(i)},${Y(b[1])}`);dn.push(`${X(i)},${Y(b[2])}`)}});
    s+=`<polygon points="${up.join(' ')} ${dn.slice().reverse().join(' ')}" fill="${PU}" fill-opacity=".07"/>`;
    [[up,PU],[md,OR],[dn,PU]].forEach(([p,c])=>s+=`<polyline points="${p.join(' ')}" fill="none" stroke="${c}" stroke-width="1.4"/>`);
    s+=txt(W-PADR+4,Y(bbv[n-1][0])+4,'BB trên',PU,{a:'start',fs:10})+txt(W-PADR+4,Y(bbv[n-1][2])+4,'BB dưới',PU,{a:'start',fs:10})}
  if(sp.fib){const [a,b]=sp.fib;const lv=[0,.236,.382,.5,.618,.786,1];lv.forEach(L=>{const v=b-(b-a)*L;const y=Y(v);const key=L===.5||L===.618;
    s+=`<line x1="${PADL}" x2="${W-PADR}" y1="${y}" y2="${y}" stroke="${key?OR:GY}" stroke-width="${key?1.6:1}" stroke-dasharray="${L===0||L===1?'':'5 4'}"/>`+txt(W-PADR-4,y-3,(L*100).toFixed(1).replace('.0','')+'%',key?OR:GY,{a:'end',fs:11})})}
  // candles / line
  const bw=Math.max(2,Math.min(sp.c?26:10,step*.62));
  if(sp.line){s+=`<polyline points="${cs.map((k,i)=>`${X(i)},${Y(k[3])}`).join(' ')}" fill="none" stroke="var(--ink2,#1f2937)" stroke-width="2.2" stroke-linejoin="round"/>`}
  else cs.forEach((k,i)=>{const [o,h,l,c]=k;const up=c>=o;const C=k[4]?col(k[4]):(up?GN:RD);const x=X(i);const yt=Y(Math.max(o,c)),yb=Y(Math.min(o,c));
    s+=`<line x1="${x}" x2="${x}" y1="${Y(h)}" y2="${Y(l)}" stroke="${C}" stroke-width="${sp.c?2:1.2}"/>`;
    s+=`<rect x="${x-bw/2}" y="${yt}" width="${bw}" height="${Math.max(1.6,yb-yt)}" fill="${up&&sp.c&&!sp.solid?'var(--svgbg,#fff)':C}" stroke="${C}" stroke-width="${sp.c?2:1}"/>`});
  // MA
  const MC={5:OR,10:OR,20:OR,50:BL,100:PU,200:PU};
  (sp.ma||[]).forEach(p=>{const m=sma(closes,p);const pts=m.map((v,i)=>v==null?null:`${X(i)},${Y(v)}`).filter(Boolean);if(pts.length<2)return;const c=MC[p]||OR;
    s+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="2"/>`+txt(W-PADR+4,Y(m[n-1])+4,'MA'+p,c,{a:'start',fs:11})});
  (sp.hl||[]).forEach(h=>{const y=Y(h[0]);const c=col(h[2]);const x1=h[4]!=null?XX(h[4]):PADL,x2=h[5]!=null?XX(h[5]):W-PADR;
    s+=`<line x1="${x1}" x2="${x2}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="2" ${h[3]?'stroke-dasharray="7 5"':''}/>`;if(h[1])s+=txt(h[6]!=null?XX(h[6]):x1+6,y-6,h[1],c,{a:h[6]!=null?'middle':'start',fs:12})});
  (sp.tl||[]).forEach(t=>{const c=col(t[4]);s+=`<line x1="${XX(t[0])}" y1="${Y(t[1])}" x2="${XX(t[2])}" y2="${Y(t[3])}" stroke="${c}" stroke-width="2.2" ${t[6]?'stroke-dasharray="7 5"':''}/>`;if(t[5])s+=txt((XX(t[0])+XX(t[2]))/2,(Y(t[1])+Y(t[3]))/2-8,t[5],c,{fs:11})});
  (sp.ms||[]).forEach(m=>{const c=col(m[3]);const x=XX(m[0]),y1=Y(m[1]),y2=Y(m[2]);
    s+=`<line x1="${x}" x2="${x}" y1="${y1}" y2="${y2}" stroke="${c}" stroke-width="1.8" stroke-dasharray="4 3"/><path d="M${x-5},${y2+(y2>y1?-8:8)} L${x},${y2} L${x+5},${y2+(y2>y1?-8:8)}" fill="none" stroke="${c}" stroke-width="1.8"/>`;
    if(m[4])s+=txt(x+(m[5]||8),(y1+y2)/2,m[4],c,{a:m[5]<0?'end':'start',fs:11})});
  (sp.mk||[]).forEach(m=>{s+=`<circle cx="${XX(m[0])}" cy="${Y(m[1])}" r="${m[3]||9}" fill="none" stroke="${col(m[2])}" stroke-width="2"/>`});
  (sp.ann||[]).forEach(a=>{const [x,y,t,c0,d0]=a;const c=col(c0);const px=XX(x),py=Y(y);const L=a[5]||26;let dn=d0==='d';if(!dn&&py-L-4<14)dn=true;else if(dn&&py+L+12>MH-4)dn=false;const ty=dn?py+L+12:py-L-4;
    s+=`<line x1="${px}" x2="${px}" y1="${dn?py+L:py-L}" y2="${dn?py+5:py-5}" stroke="${c}" stroke-width="1.6"/><path d="M${px-4},${dn?py+11:py-11} L${px},${dn?py+4:py-4} L${px+4},${dn?py+11:py-11}" fill="none" stroke="${c}" stroke-width="1.6"/>`;
    const anc=px<60?'start':px>W-70?'end':'middle';s+=txt(px,ty,t,c,{a:anc})});
  // sub panes
  let top=MH;const lab=(t,y)=>txt(PADL+2,y+13,t,GY,{a:'start',fs:11,fw:600});
  subs.forEach((k,pi)=>{const y0=top+4,h=SH-10;s+=`<line x1="${PADL}" x2="${W-PADR}" y1="${top}" y2="${top}" stroke="var(--grid,#e7e9ee)"/>`;
    const YN=v=>y0+h*(1-v);
    if(k==='vol'){const {v,sc}=vols(sp,cs,pm);const mx=Math.max(...v);v.forEach((q,i)=>{const hh=h*.92*q/mx;const up=cs[i][3]>=cs[i][0];s+=`<rect x="${X(i)-bw/2}" y="${y0+h-hh}" width="${bw}" height="${hh}" fill="${sc[i]?col(sc[i]):(up?GN:RD)}" fill-opacity="${sc[i]?1:.45}"/>`});
      const av=sma(v,Math.min(20,Math.floor(n/3)));const pts=av.map((q,i)=>q==null?null:`${X(i)},${y0+h-h*.92*q/mx}`).filter(Boolean);s+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${OR}" stroke-width="1.3"/>`;s+=lab('Khối lượng',y0-4)}
    if(k==='rsi'){const r=rsi(closes);const Yr=v=>y0+h*(1-v/100);[[70,RD],[30,GN]].concat((sp.rsiL||[]).map(v=>[v,GD])).forEach(([v,c])=>s+=`<line x1="${PADL}" x2="${W-PADR}" y1="${Yr(v)}" y2="${Yr(v)}" stroke="${c}" stroke-dasharray="4 3" stroke-width="1.2"/>`+txt(W-PADR+4,Yr(v)+4,String(v),c,{a:'start',fs:10}));
      s+=`<polyline points="${r.map((v,i)=>v==null?null:`${X(i)},${Yr(v)}`).filter(Boolean).join(' ')}" fill="none" stroke="${PU}" stroke-width="1.8"/>`;s+=lab('RSI(14)',y0-4)}
    if(k==='macd'){const M=macd(closes);const all=[...M.m,...M.sig,...M.h].filter(v=>v!=null);const a=Math.max(...all.map(Math.abs))||1;const Ym=v=>y0+h/2-(h/2-4)*v/a;
      s+=`<line x1="${PADL}" x2="${W-PADR}" y1="${Ym(0)}" y2="${Ym(0)}" stroke="${GY}" stroke-width="1"/>`;
      M.h.forEach((v,i)=>{if(v==null)return;const y=Ym(v);s+=`<rect x="${X(i)-bw/2}" y="${Math.min(y,Ym(0))}" width="${bw}" height="${Math.abs(y-Ym(0))}" fill="${v>=0?GN:RD}" fill-opacity=".45"/>`});
      [[M.m,BL,'MACD'],[M.sig,OR,'Signal']].forEach(([arr,c])=>s+=`<polyline points="${arr.map((v,i)=>v==null?null:`${X(i)},${Ym(v)}`).filter(Boolean).join(' ')}" fill="none" stroke="${c}" stroke-width="1.7"/>`);
      s+=lab('MACD · Signal · Histogram',y0-4)}
    (sp.sl||[]).filter(q=>q[0]===pi).forEach(q=>{const c=col(q[5]);s+=`<line x1="${XX(q[1])}" y1="${YN(q[2])}" x2="${XX(q[3])}" y2="${YN(q[4])}" stroke="${c}" stroke-width="2.2"/>`;if(q[6])s+=txt((XX(q[1])+XX(q[3]))/2,Math.min(YN(q[2]),YN(q[4]))-6,q[6],c,{fs:11})});
    (sp.sa||[]).filter(q=>q[0]===pi).forEach(q=>{s+=txt(XX(q[1]),YN(q[2]),q[3],col(q[4]),{fs:11})});
    top+=SH});
  return s+`</svg>`}
window.DRAW=draw;
})();

/* Thư viện sơ đồ – mỗi khoá dùng cho một hoặc vài mục */
(function(){
function R(s){let x=(s||3)>>>0;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)}
function tr(n,a,b,s){const r=R(s);const out=[];let p=a;const st=(b-a)/n,A=Math.abs(st)||1;
  for(let i=0;i<n;i++){const o=p+(r()-.5)*A*.5;const c=p+st+(r()-.5)*A*.9;out.push([o,Math.max(o,c)+r()*A*.5+.3,Math.min(o,c)-r()*A*.5-.3,c]);p=c}return out}
const last=a=>a[a.length-1][3];
const D={};
/* ---------- NẾN ---------- */
{const a=tr(7,120,96,5);const p=last(a);D.hammer={h:"Nến búa ở cuối nhịp giảm, tại hỗ trợ – nến sau xanh xác nhận",c:[...a,[p-1,p,p-11,p+.3],[p+.5,p+6,p,p+5.5],...tr(3,p+5.5,p+12,9)],hl:[[p-10,"hỗ trợ","g",1]],ann:[[7,p-11,"búa: bóng dưới ≥ 2× thân","o","d"],[8,p+6,"nến xác nhận","g","u"]]};}
{const a=tr(7,120,97,8);const p=last(a);D.invham={h:"Búa ngược cuối xu hướng giảm – cần nến tăng xác nhận",c:[...a,[p-.8,p+9,p-1.4,p],[p+.4,p+7,p,p+6.4],...tr(3,p+6.4,p+12,4)],ann:[[7,p+9,"búa ngược","o","u"],[8,p+.2,"xác nhận","g","d"]]};}
{const a=tr(8,80,106,6);const p=last(a);D.shoot={h:"Sao băng ở vùng kháng cự cuối nhịp tăng",c:[...a,[p+.8,p+11,p-.2,p],[p-.5,p,p-7,p-6],...tr(3,p-6,p-12,2)],hl:[[p+9,"kháng cự","r",1]],ann:[[8,p+11,"sao băng: bóng trên dài","o","u"],[9,p-7,"xác nhận giảm","r","d"]]};}
{const a=tr(7,118,98,12);const p=last(a);D.dragon={h:"Doji chuồn chuồn ở đáy: phe bán đạp sâu nhưng bị kéo về giá mở",c:[...a,[p,p+.4,p-10,p+.15],...tr(4,p,p+11,7)],ann:[[7,p-10,"doji chuồn chuồn","o","d"]]};}
{const a=tr(7,82,104,13);const p=last(a);D.grave={h:"Doji bia mộ ở đỉnh: phe mua đẩy cao nhưng bị dìm về giá mở",c:[...a,[p,p+10,p-.4,p-.15],...tr(4,p,p-11,2)],ann:[[7,p+10,"doji bia mộ","o","u"]]};}
{const a=tr(8,80,104,21);const p=last(a);D.engS={h:"Nhấn chìm giảm: thân đỏ trùm trọn thân xanh trước đó, ở kháng cự",c:[...a,[p,p+3.2,p-.4,p+2.8],[p+3.6,p+4.2,p-6.5,p-6],...tr(3,p-6,p-12,4)],hl:[[p+4,"kháng cự","r",1]],box:[[7.5,9.5,p+5,p-7,"r","nhấn chìm"]]};}
{const a=tr(8,122,98,14);const p=last(a);D.engB={h:"Nhấn chìm tăng: thân xanh trùm trọn thân đỏ trước đó, ở hỗ trợ",c:[...a,[p,p+.4,p-3.2,p-2.8],[p-3.6,p+6.6,p-4.2,p+6],...tr(3,p+6,p+12,4)],hl:[[p-4.2,"hỗ trợ","g",1]],box:[[7.5,9.5,p+7.5,p-5.5,"g","nhấn chìm"]]};}
{const a=tr(8,122,100,15);const p=last(a);D.harB={h:"Mẹ bồng con tăng: nến đỏ lớn ôm một nến xanh nhỏ",c:[...a,[p+1,p+1.6,p-9.5,p-9],[p-6.5,p-3.6,p-7.2,p-4],[p-4,p+3,p-4.6,p+2.4],...tr(2,p+2.4,p+7,3)],box:[[7.5,9.5,p+2.4,p-10.5,"g","mẹ bồng con"]],ann:[[10,p+3,"phá đỉnh nến mẹ = xác nhận","g","u"]]};}
{const a=tr(8,80,102,16);const p=last(a);D.harS={h:"Mẹ bồng con giảm: nến xanh lớn ôm một nến đỏ nhỏ",c:[...a,[p-1,p+9.5,p-1.6,p+9],[p+6.5,p+7.2,p+3.6,p+4],[p+4,p+4.6,p-3,p-2.4],...tr(2,p-2.4,p-7,3)],box:[[7.5,9.5,p+10.5,p-2.4,"r","mẹ bồng con giảm"]]};}
{const a=tr(6,80,96,17);const p=last(a);D.inside={h:"Inside bar: nến mẹ lớn, các nến con nằm gọn bên trong – chờ phá vỡ",c:[...a,[p,p+9,p-1,p+8],[p+6,p+7.5,p+2.5,p+3],[p+3,p+6,p+2,p+5.5],[p+5.5,p+13,p+5,p+12.5],...tr(2,p+12.5,p+17,2)],hl:[[p+9,"đỉnh nến mẹ","b",1,5,10],[p-1,"đáy nến mẹ – cắt lỗ","r",1,5,10]],ann:[[9,p+13,"phá đỉnh → mua","g","u"]]};}
{const a=tr(7,124,100,18);const p=last(a);D.mstar={h:"Sao mai: đỏ dài → nến nhỏ (sao) → xanh dài đóng quá nửa nến đỏ",c:[...a,[p,p+.6,p-9.4,p-9],[p-10,p-8.2,p-12.5,p-10.5],[p-10,p-1.4,p-10.6,p-2],...tr(3,p-2,p+6,3)],mk:[[8,p-10.5,"o",12]],ann:[[8,p-12.5,"sao","o","d"]]};}
{const a=tr(7,78,102,19);const p=last(a);D.estar={h:"Sao hôm: xanh dài → nến nhỏ (sao) → đỏ dài đóng quá nửa nến xanh",c:[...a,[p,p+9.4,p-.6,p+9],[p+10,p+12.5,p+8.2,p+10.5],[p+10,p+10.6,p+1.4,p+2],...tr(3,p+2,p-6,3)],mk:[[8,p+10.5,"o",12]],ann:[[8,p+12.5,"sao","o","u"]]};}
{const a=tr(8,118,96,20);const p=last(a);D.w3s={h:"Ba chàng lính trắng: 3 nến xanh thân dài, mở trong thân nến trước, đóng gần đỉnh",c:[...a,[p,p+7,p-.6,p+6.5],[p+4,p+12.6,p+3.6,p+12],[p+10,p+18.5,p+9.6,p+18],...tr(3,p+18,p+16,4)],box:[[7.5,10.5,p+19,p-1,"g","3 lính trắng"]]};}
{const a=tr(9,78,104,22);const p=last(a);D.b3c={h:"Ba con quạ đen: thường là nhịp chốt lời – chỉ đảo chiều khi phá đáy swing gần nhất",c:[...a,[p,p+.6,p-6.5,p-6],[p-4,p-3.6,p-11.5,p-11],[p-10,p-9.6,p-16.6,p-16],[p-16,p-12,p-17,p-12.5],...tr(3,p-12.5,p-4,4)],hl:[[p-17.5,"đáy swing / hỗ trợ","g",1]],box:[[8.5,11.5,p+1,p-17,"r","3 quạ đen"]]};}
{const a=tr(5,80,100,23);const p=last(a);D.r3m={h:"Tăng 3 bước: xanh dài – 3 nến đỏ nhỏ nằm trong – xanh dài phá đỉnh",c:[...a,[p,p+12.4,p-.4,p+12],[p+11,p+11.6,p+8.6,p+9],[p+9,p+10,p+6.6,p+7],[p+7,p+8,p+4.6,p+5],[p+5,p+17,p+4.6,p+16.5],...tr(2,p+16.5,p+21,3)],box:[[5.5,8.5,p+12.6,p+3.5,"o","3 nến nghỉ"]]};}
{const a=tr(5,124,104,24);const p=last(a);D.f3m={h:"Giảm 3 bước: đỏ dài – 3 nến xanh nhỏ nằm trong – đỏ dài phá đáy",c:[...a,[p,p+.4,p-12.4,p-12],[p-11,p-8.6,p-11.6,p-9],[p-9,p-6.6,p-10,p-7],[p-7,p-4.6,p-8,p-5],[p-5,p-4.6,p-17,p-16.5],...tr(2,p-16.5,p-21,3)],box:[[5.5,8.5,p-3.5,p-12.6,"o","3 nến hồi"]]};}
{const a=tr(5,86,96,25);const p=last(a);D.maru={h:"Marubozu tăng bứt khỏi nền tích luỹ – thân dài, gần như không bóng",c:[...a,...[0,1,2,3,4,5].map(i=>{const o=p+(i%2?1.5:-.5),c=p+(i%2?-.5:1.4);return [o,Math.max(o,c)+1,Math.min(o,c)-1,c]}),[p,p+12.1,p-.1,p+12],...tr(3,p+12,p+16,3)],box:[[4.5,10.5,p+3,p-2,"k","tích luỹ"]],ann:[[11,p+12.1,"marubozu","g","u"]]};}
{const a=tr(5,80,96,26);const p=last(a);D.dojiStar={h:"Doji sau một nhịp tăng: cung–cầu cân bằng, chờ nến sau quyết định",c:[...a,[p+.5,p+4,p-3,p+.6],...tr(1,p,p-5,3),...tr(3,p-5,p-10,5)],ann:[[5,p+4,"doji","o","u"],[6,p-6,"nến xác nhận","r","d"]]};}
{const mk=(i,up,lw)=>{const b=up?[50,62]:[62,50];return [b[0],62+up*0+ (lw?2:10),50-(lw?12:2),b[1]]};D.pinbar={h:"Pin bar đảo chiều tại vùng hỗ trợ/kháng cự",p:[[0,.3],[.18,.75],[.32,.42],[.5,.73],[.64,.4],[.82,.7],[1,.5]],n:56,seed:31,wick:[[.18,.14],[.32,-.14],[.5,.13],[.64,-.15],[.82,.14]],hl:[[.76,"kháng cự (R)","r",1],[.39,"hỗ trợ (S)","g",1]],ann:[[.32,.28,"pin bar tăng","g","d"],[.5,.86,"pin bar giảm","r","u"]]};}
/* ---------- MÔ HÌNH GIÁ ---------- */
D.dtop={h:"Hai đỉnh: thủng neckline với vol tăng → mục tiêu = chiều cao mô hình",p:[[0,.15],[.3,.82],[.45,.55],[.62,.8],[.76,.55],[.8,.5],[.88,.55],[1,.25]],n:80,seed:41,sub:["vol"],vs:[[.79,3,"r"]],hl:[[.55,"neckline","b",1]],ann:[[.3,.84,"đỉnh 1","r","u"],[.62,.82,"đỉnh 2","r","u"],[.88,.57,"retest","o","u"]],ms:[[.95,.55,.28,"r","−H",-8]]};
D.dbot={h:"Hai đáy: đáy 2 vol thấp hơn, vượt neckline có vol → mua ở retest",p:[[0,.85],[.3,.18],[.45,.45],[.62,.2],[.76,.46],[.8,.5],[.88,.47],[1,.78]],n:80,seed:42,sub:["vol"],vs:[[.79,3,"g"]],vd:[[.58,.66,.55]],hl:[[.46,"neckline","b",1]],ann:[[.3,.16,"đáy 1","g","d"],[.62,.18,"đáy 2 – vol cạn","g","d"],[.88,.45,"retest → mua","g","d"]],ms:[[.96,.46,.74,"g","+H",-8]]};
D.ttop={h:"Ba đỉnh: 3 lần không vượt nổi kháng cự, thủng hỗ trợ mới hoàn tất",p:[[0,.12],[.2,.8],[.3,.55],[.45,.8],[.55,.56],[.7,.8],[.8,.55],[.85,.5],[.9,.54],[1,.22]],n:90,seed:43,hl:[[.82,"kháng cự","r",1],[.55,"hỗ trợ (đáy 2 nhịp)","b",1]],ann:[[.2,.82,"1","r","u",14],[.45,.82,"2","r","u",14],[.7,.82,"3","r","u",14],[.9,.56,"pullback đầu tiên","o","u"]]};
D.tbot={h:"Ba đáy: không nên mua ngay lúc vừa breakout – chờ retest/tích luỹ",p:[[0,.88],[.2,.2],[.3,.46],[.45,.2],[.55,.45],[.7,.21],[.8,.46],[.84,.52],[.9,.47],[1,.8]],n:90,seed:44,hl:[[.18,"hỗ trợ","g",1],[.46,"kháng cự (2 đỉnh)","b",1]],ann:[[.2,.17,"1","g","d",14],[.45,.17,"2","g","d",14],[.7,.17,"3","g","d",14],[.9,.45,"retest → mua","g","d"]]};
D.hs={h:"Vai – đầu – vai: thủng đường viền cổ là tín hiệu đảo chiều giảm",p:[[0,.15],[.18,.62],[.28,.45],[.44,.86],[.58,.45],[.72,.64],[.82,.44],[.88,.38],[.92,.44],[1,.12]],n:90,seed:45,sub:["vol"],vs:[[.84,3,"r"]],tl:[[.25,.46,.95,.43,"b","đường viền cổ"]],ann:[[.18,.64,"vai trái","o","u"],[.44,.88,"đầu","r","u"],[.72,.66,"vai phải","o","u"]],ms:[[.97,.43,.06,"r","−H",-8]]};
D.ihs={h:"Vai – đầu – vai ngược: vai phải tích luỹ, vượt cổ với vol → mua",p:[[0,.86],[.18,.38],[.28,.56],[.44,.14],[.58,.56],[.72,.4],[.8,.55],[.84,.6],[.89,.56],[1,.9]],n:90,seed:46,sub:["vol"],vs:[[.83,3,"g"]],vd:[[.66,.78,.5]],tl:[[.25,.55,.95,.57,"b","đường viền cổ"]],ann:[[.18,.36,"vai trái","o","d"],[.44,.12,"đầu","g","d"],[.72,.38,"vai phải","o","d"]]};
D.cup={h:"Cốc tay cầm: đáy cốc tròn, tay cầm hẹp vol cạn, vượt miệng cốc vol lớn",p:[[0,.3],[.12,.82],[.22,.6],[.32,.42],[.42,.36],[.52,.42],[.62,.6],[.72,.8],[.78,.72],[.84,.7],[.88,.74],[.92,.84],[1,.95]],n:100,seed:47,ma:[50],sub:["vol"],vd:[[.74,.88,.45]],vs:[[.91,3.2,"g"]],hl:[[.82,"miệng cốc / pivot","b",1]],ann:[[.42,.33,"đáy cốc tròn","o","d"],[.82,.68,"tay cầm","o","d"],[.92,.86,"điểm mua","g","u"]]};
D.bflag={h:"Cờ tăng: cán cờ dốc đứng, lá cờ dốc xuống nhẹ vol cạn, phá lên",p:[[0,.12],[.08,.15],[.3,.75],[.38,.68],[.44,.72],[.5,.64],[.56,.68],[.62,.6],[.68,.66],[.76,.82],[1,1]],n:80,seed:48,sub:["vol"],vd:[[.32,.7,.45]],vs:[[.72,3,"g"]],tl:[[.3,.78,.68,.7,"b"],[.36,.66,.66,.58,"b"]],ann:[[.18,.42,"cán cờ","o","u"],[.5,.55,"lá cờ","b","d"],[.73,.84,"phá vỡ","g","u"]],ms:[[.9,.72,1.12,"g","= cán cờ",-8]]};
D.sflag={h:"Cờ giảm: cán cờ lao dốc, lá cờ hồi lên nhẹ, thủng đáy cờ",p:[[0,.88],[.08,.85],[.3,.25],[.38,.32],[.44,.28],[.5,.36],[.56,.32],[.62,.4],[.68,.34],[.76,.18],[1,0]],n:80,seed:49,tl:[[.3,.22,.66,.3,"b"],[.36,.34,.66,.42,"b"]],ann:[[.18,.58,"cán cờ","o","u"],[.5,.42,"lá cờ hồi","b","u"],[.74,.16,"thủng","r","d"]]};
D.pennant={h:"Cờ đuôi nheo: tam giác nhỏ sau nhịp mạnh – xác suất chỉ ~55%",p:[[0,.12],[.3,.78],[.36,.62],[.42,.74],[.48,.65],[.53,.71],[.58,.67],[.62,.7],[.7,.86],[1,.96]],n:80,seed:50,tl:[[.3,.8,.62,.7,"b"],[.35,.6,.62,.67,"b"]],ann:[[.15,.45,"cán","o","u"],[.62,.6,"đuôi nheo","b","d"]]};
D.asc={h:"Tam giác tăng: đỉnh ngang, đáy nâng dần – cung cạn, dễ phá lên",p:[[0,.2],[.12,.72],[.22,.42],[.34,.72],[.44,.52],[.56,.72],[.64,.6],[.72,.72],[.76,.66],[.82,.82],[1,.98]],n:90,seed:51,sub:["vol"],vs:[[.81,3,"g"]],vd:[[.6,.78,.5]],hl:[[.73,"kháng cự ngang","r",1,0,.82]],tl:[[.2,.41,.78,.67,"g",,1]],ann:[[.82,.84,"breakout","g","u"]]};
D.desc={h:"Tam giác giảm: đáy ngang, đỉnh hạ dần – cầu yếu, dễ thủng",p:[[0,.82],[.12,.28],[.22,.6],[.34,.28],[.44,.5],[.56,.28],[.64,.4],[.72,.28],[.76,.34],[.82,.18],[1,.02]],n:90,seed:52,hl:[[.27,"hỗ trợ ngang","g",1,0,.82]],tl:[[.2,.61,.78,.34,"r",,1]],ann:[[.82,.16,"thủng hỗ trợ","r","d"]]};
D.sym={h:"Tam giác cân: đỉnh thấp dần, đáy cao dần – đi theo hướng phá vỡ",p:[[0,.2],[.12,.8],[.24,.3],[.38,.72],[.5,.38],[.6,.64],[.68,.46],[.74,.58],[.8,.72],[1,.9]],n:90,seed:53,tl:[[.1,.82,.78,.56,"r"],[.22,.28,.78,.53,"g"]],ann:[[.8,.74,"phá lên","g","u"]]};
D.wedgeR={h:"Nêm tăng (rising wedge): hai đường cùng dốc lên, hội tụ → thường gãy xuống",p:[[0,.1],[.12,.5],[.2,.34],[.32,.66],[.42,.5],[.52,.74],[.6,.62],[.68,.79],[.74,.7],[.8,.58],[1,.25]],n:90,seed:54,tl:[[.1,.52,.72,.82,"r"],[.18,.32,.76,.69,"r"]],ann:[[.8,.56,"gãy nêm","r","d"]]};
D.wedgeF={h:"Nêm giảm (falling wedge): hai đường cùng dốc xuống, hội tụ → thường bật lên",p:[[0,.9],[.12,.5],[.2,.66],[.32,.34],[.42,.5],[.52,.26],[.6,.38],[.68,.21],[.74,.3],[.8,.42],[1,.78]],n:90,seed:55,tl:[[.1,.48,.72,.18,"g"],[.18,.68,.76,.31,"g"]],ann:[[.8,.44,"phá nêm","g","u"]]};
D.rect={h:"Hình chữ nhật: đi ngang giữa 2 đường song song, đi tiếp xu hướng cũ",p:[[0,.1],[.2,.6],[.28,.42],[.36,.6],[.44,.42],[.52,.6],[.6,.42],[.68,.6],[.72,.5],[.78,.7],[1,.92]],n:90,seed:56,box:[[.2,.72,.62,.4,"b","vùng đi ngang"]],ann:[[.78,.72,"phá lên","g","u"]]};
D.chan={h:"Kênh giá tăng: mua gần cạnh dưới, chốt dần gần cạnh trên",p:[[0,.12],[.1,.32],[.18,.2],[.3,.48],[.4,.36],[.52,.64],[.62,.52],[.74,.8],[.84,.68],[1,.92]],n:90,seed:57,tl:[[0,.31,1,.99,"r"],[0,.1,1,.74,"g"]],ann:[[.62,.5,"mua","g","d"],[.74,.82,"chốt","r","u"]]};
/* ---------- XU HƯỚNG ---------- */
D.up={h:"Uptrend: đỉnh sau cao hơn đỉnh trước, đáy sau cao hơn đáy trước",p:[[0,.1],[.15,.4],[.25,.28],[.42,.58],[.52,.46],[.7,.78],[.8,.66],[1,.95]],n:90,seed:61,ma:[20,50],mk:[[.15,.41,"g"],[.42,.59,"g"],[.7,.79,"g"],[.25,.27,"o"],[.52,.45,"o"],[.8,.65,"o"]],ann:[[.42,.6,"HH","g","u",16],[.52,.44,"HL","o","d",16]]};
D.down={h:"Downtrend: đỉnh thấp dần, đáy thấp dần – đứng ngoài hoặc kỷ luật thép",p:[[0,.92],[.15,.6],[.25,.72],[.42,.42],[.52,.54],[.7,.22],[.8,.34],[1,.05]],n:90,seed:62,ma:[20,50],sub:["rsi"],ann:[[.52,.56,"LH","r","u",16],[.7,.2,"LL","r","d",16]]};
D.side={h:"Sideway: giá đi ngang giữa hỗ trợ – kháng cự, MA phẳng, RSI quanh 50",p:[[0,.3],[.1,.62],[.2,.34],[.32,.64],[.44,.33],[.56,.63],[.68,.35],[.8,.62],[.9,.36],[1,.5]],n:90,seed:63,ma:[20],sub:["rsi"],hl:[[.66,"kháng cự","r",1],[.31,"hỗ trợ","g",1]]};
D.corr={h:"Điều chỉnh hay đảo chiều? Chỉ đảo chiều khi đáy mới thấp hơn đáy cũ",p:[[0,.1],[.12,.36],[.18,.3],[.3,.6],[.38,.48],[.52,.84],[.6,.62],[.68,.76],[.78,.42],[.86,.54],[1,.2]],n:90,seed:64,ma:[50],hl:[[.47,"đáy gần nhất","o",1]],ann:[[.6,.6,"điều chỉnh (giữ đáy)","g","d"],[.78,.4,"phá đáy → đảo chiều","r","d"]]};
D.tline={h:"Trendline: nối ≥ 3 đáy, ưu tiên râu nến – càng dốc càng dễ gãy",p:[[0,.1],[.1,.3],[.16,.2],[.3,.48],[.38,.36],[.52,.62],[.6,.5],[.74,.8],[.82,.68],[.9,.74],[.95,.56],[1,.5]],n:90,seed:65,tl:[[.05,.13,.92,.71,"g","trendline tăng"]],mk:[[.16,.2,"g"],[.38,.35,"g"],[.6,.49,"g"]],ann:[[.95,.54,"gãy trend → thoát","r","d"]]};
D.sr={h:"Kháng cự bị phá → trở thành hỗ trợ (đổi vai)",p:[[0,.2],[.12,.55],[.2,.35],[.32,.56],[.4,.38],[.52,.56],[.6,.72],[.68,.57],[.76,.58],[.86,.82],[1,.92]],n:90,seed:66,hl:[[.56,"kháng cự → hỗ trợ","b",1]],ann:[[.68,.55,"retest","g","d"],[.12,.57,"bị chặn","r","u"],[.32,.58,"bị chặn","r","u"]]};
D.pull={h:"Pullback: nhịp lùi ngắn về MA20/hỗ trợ trong xu hướng tăng – điểm mua thấp",p:[[0,.12],[.15,.38],[.22,.3],[.38,.6],[.46,.5],[.62,.8],[.7,.7],[1,.98]],n:100,seed:67,ma:[20,50],ann:[[.22,.28,"pullback","g","d"],[.46,.48,"pullback","g","d"],[.7,.68,"pullback","g","d"]]};
D.bo={h:"Breakout thật: nền tích luỹ chặt + vol bùng nổ + đóng cửa trên kháng cự",p:[[0,.2],[.15,.55],[.25,.45],[.35,.56],[.45,.47],[.55,.56],[.62,.5],[.68,.56],[.72,.53],[.78,.72],[1,.95]],n:90,seed:68,sub:["vol"],vd:[[.5,.74,.5]],vs:[[.77,3.4,"g"]],hl:[[.57,"kháng cự","r",1]],box:[[.25,.74,.58,.44,"k","tích luỹ"]],ann:[[.78,.74,"breakout","g","u"]]};
D.fakebo={h:"Breakout giả: vượt kháng cự vol thấp rồi rơi lại vào nền",p:[[0,.2],[.15,.6],[.25,.45],[.35,.6],[.45,.46],[.55,.6],[.62,.68],[.66,.6],[.72,.5],[.8,.4],[1,.25]],n:90,seed:69,sub:["vol"],vs:[[.6,1.2,"o"]],hl:[[.61,"kháng cự","r",1]],ann:[[.62,.7,"vượt vol yếu","o","u"],[.8,.38,"bẫy","r","d"]]};
D.trendMA={h:"Bám xu hướng bằng MA: giá trên MA20 > MA50 > MA200 thì chỉ tìm điểm mua",p:[[0,.15],[.2,.3],[.3,.25],[.5,.5],[.58,.44],[.78,.75],[.86,.68],[1,.9]],n:160,seed:70,ma:[20,50,100],ann:[[.58,.43,"chạm MA20 → mua","g","d"],[.86,.67,"MA50 giữ","g","d"]]};
D.mtf={h:"Đa khung: khung lớn xác định xu hướng – khung nhỏ tìm điểm vào",p:[[0,.15],[.2,.4],[.3,.3],[.5,.6],[.58,.52],[.62,.5],[.66,.56],[.8,.8],[1,.95]],n:110,seed:71,ma:[50],box:[[.54,.68,.62,.45,"o","phóng to khung nhỏ"]],ann:[[.64,.48,"vào lệnh khung nhỏ","g","d"]]};
/* ---------- CHỈ BÁO ---------- */
D.maX={h:"Golden cross: MA ngắn cắt lên MA dài – xác nhận xu hướng tăng (tín hiệu trễ)",p:[[0,.7],[.25,.25],[.35,.3],[.5,.35],[.7,.7],[1,.9]],n:140,seed:72,ma:[20,50],ann:[[.5,.36,"giá vượt MA","b","d"],[.62,.52,"MA20 cắt lên MA50","g","d",36]]};
D.maSR={h:"MA là hỗ trợ/kháng cự động: uptrend giá bật lên từ MA",p:[[0,.1],[.2,.4],[.26,.33],[.45,.62],[.52,.52],[.72,.82],[.8,.72],[1,.98]],n:120,seed:73,ma:[20,50],mk:[[.26,.33,"g"],[.52,.52,"g"],[.8,.72,"g"]]};
D.rsiOB={h:"RSI: > 70 quá mua, < 30 quá bán – chờ RSI thoát vùng mới hành động",p:[[0,.8],[.22,.15],[.3,.2],[.5,.85],[.6,.75],[.75,.88],[.88,.5],[1,.62]],n:100,seed:74,sub:["rsi"],ann:[[.24,.13,"quá bán","g","d"],[.5,.87,"quá mua","r","u"]]};
D.rsiDiv={h:"Phân kỳ dương: giá tạo đáy thấp hơn nhưng RSI tạo đáy cao hơn",p:[[0,.85],[.3,.3],[.42,.5],[.62,.18],[.7,.3],[1,.75]],n:90,seed:75,nz:.008,sub:["rsi"],tl:[[.3,.29,.62,.17,"r","giá: đáy thấp hơn"]],sl:[[0,.3,.18,.62,.32,"g","RSI: đáy cao hơn"]]};
D.rsi60={h:"RSI trong uptrend thường dao động 40–80; vượt 60 cùng vol = lực mạnh",p:[[0,.2],[.3,.3],[.45,.25],[.55,.45],[.7,.6],[.78,.56],[1,.95]],n:100,seed:76,nz:.01,sub:["vol","rsi"],rsiL:[60],vs:[[.55,3,"g"]]};
D.macdX={h:"MACD cắt lên Signal = mua, cắt xuống = bán; histogram cho thấy động lượng",p:[[0,.75],[.25,.3],[.4,.35],[.6,.75],[.75,.8],[.9,.5],[1,.45]],n:110,seed:77,nz:.009,sub:["macd"],sa:[[0,.42,.12,"cắt lên","g"],[0,.8,.92,"cắt xuống","r"]]};
D.macdDiv={h:"MACD histogram phân kỳ dương: giá đáy 2 thấp hơn, histogram đáy 2 nông hơn",p:[[0,.9],[.35,.3],[.5,.5],[.7,.2],[.78,.3],[1,.7]],n:110,seed:78,nz:.008,sub:["macd"],tl:[[.35,.29,.7,.19,"r","giá: đáy thấp hơn"]]};
D.mr={h:"MACD + RSI: MACD cắt lên trên 0 và RSI vượt 50 → tín hiệu mua đồng thuận",p:[[0,.8],[.3,.25],[.42,.3],[.6,.65],[.8,.72],[1,.95]],n:110,seed:79,nz:.009,sub:["rsi","macd"],rsiL:[50]};
D.bbSq={h:"Bollinger thắt cổ chai: dải co hẹp (nén) → sắp có biến động mạnh",p:[[0,.3],[.12,.7],[.22,.35],[.32,.55],[.42,.46],[.5,.52],[.58,.48],[.66,.51],[.72,.5],[.8,.75],[1,.95]],n:100,seed:80,nz:.008,bb:1,sub:["vol"],vs:[[.79,3,"g"]],ann:[[.6,.42,"dải co hẹp","o","d"],[.8,.8,"bung dải","g","u"]]};
D.bbWalk={h:"Giá 'đi bộ' dọc dải trên = xu hướng tăng mạnh, không phải tín hiệu bán",p:[[0,.1],[.25,.35],[.5,.6],[.75,.8],[1,.98]],n:90,seed:81,nz:.01,bb:1};
D.fib={h:"Fibonacci thoái lui: kéo từ đáy lên đỉnh, chờ phản ứng ở 38,2 – 50 – 61,8%",p:[[0,.1],[.45,.9],[.55,.62],[.62,.5],[.68,.6],[.8,.75],[1,1]],n:90,seed:82,nz:.009,fib:[.1,.9],ann:[[.62,.48,"bật tại 61,8%","g","d"]]};
D.vol1={h:"Giá tăng + vol tăng = xu hướng khoẻ; giá tăng + vol giảm = cạn lực",p:[[0,.1],[.45,.7],[.52,.62],[.6,.72],[.7,.76],[.8,.78],[.88,.6],[1,.45]],n:90,seed:83,sub:["vol"],vd:[[.6,.85,.45]],ann:[[.3,.5,"giá & vol cùng tăng","g","u"],[.78,.8,"giá nhích, vol cạn","o","u"]]};
D.volClimax={h:"Vol đột biến ở đáy sau nhịp giảm dài: bán tháo cạn kiệt (selling climax)",p:[[0,.9],[.5,.3],[.55,.12],[.6,.28],[.7,.22],[.8,.3],[1,.55]],n:90,seed:84,sub:["vol"],vs:[[.55,4,"r"],[.7,.6,"k"]],wick:[[.55,-.08]],ann:[[.55,.05,"vol khủng – rút chân","r","d",20],[.7,.2,"test lại vol nhỏ","g","d"]]};
D.mfi={h:"MFI = RSI có tính khối lượng: >80 quá mua, <20 quá bán",p:[[0,.3],[.3,.85],[.45,.7],[.6,.5],[.7,.15],[1,.6]],n:90,seed:85,sub:["vol","rsi"]};
D.elliott={h:"Sóng Elliott: 5 sóng đẩy (1-2-3-4-5) + 3 sóng điều chỉnh (A-B-C)",p:[[0,.1],[.12,.35],[.2,.22],[.42,.75],[.5,.6],[.62,.82],[.72,.55],[.8,.68],[.92,.38],[1,.42]],n:100,seed:86,nz:.007,ann:[[.12,.36,"1","b","u",14],[.2,.2,"2","b","d",14],[.42,.77,"3","g","u",14],[.5,.58,"4","b","d",14],[.62,.84,"5","b","u",14],[.72,.53,"A","r","d",14],[.8,.7,"B","r","u",14],[.92,.36,"C","r","d",14]]};
D.wyck={h:"Wyckoff tích luỹ: SC → AR → ST → Spring → SOS → LPS",p:[[0,.9],[.12,.2],[.2,.55],[.3,.25],[.42,.5],[.5,.28],[.6,.5],[.66,.12],[.72,.35],[.8,.6],[.86,.5],[1,.88]],n:110,seed:87,nz:.009,sub:["vol"],vs:[[.12,4,"r"],[.66,2,"o"],[.8,3,"g"]],hl:[[.55,"đỉnh vùng tích luỹ","r",1,.12,.82],[.22,"đáy vùng","g",1,.12,.82]],ann:[[.12,.18,"SC","r","d",14],[.2,.57,"AR","b","u",14],[.3,.23,"ST","o","d",14],[.66,.1,"Spring","o","d",14],[.8,.62,"SOS","g","u",14],[.86,.48,"LPS","g","d",14]]};
D.cycle={h:"4 giai đoạn thị trường: Tích luỹ → Tăng giá → Phân phối → Giảm giá",p:[[0,.2],[.08,.28],[.14,.18],[.22,.27],[.28,.2],[.48,.78],[.54,.7],[.6,.82],[.66,.7],[.72,.8],[.92,.15],[1,.2]],n:120,seed:88,nz:.009,ma:[20],box:[[0,.28,.32,.12,"g","tích luỹ"],[.52,.74,.86,.65,"r","phân phối"]],ann:[[.38,.5,"tăng giá","g","u"],[.82,.48,"giảm giá","r","u"]]};
D.dow3={h:"Lý thuyết Dow – 3 pha của xu hướng chính: tích luỹ, tham gia của số đông, hưng phấn",p:[[0,.12],[.15,.18],[.25,.14],[.35,.3],[.45,.26],[.65,.62],[.72,.56],[.88,.9],[.94,.84],[1,.88]],n:110,seed:89,sub:["vol"],box:[[0,.3,.32,.08,"g","1. tích luỹ (tay to)"],[.32,.75,.7,.22,"b","2. đám đông tham gia"],[.76,1,.98,.78,"r","3. hưng phấn"]]};
/* ---------- BẪY & RỦI RO ---------- */
D.bulltrap={h:"Bull trap: vượt kháng cự vol yếu, ngay sau đó nến đỏ lớn kéo ngược",p:[[0,.7],[.2,.3],[.3,.42],[.42,.36],[.52,.5],[.6,.6],[.66,.66],[.7,.55],[.78,.4],[1,.15]],n:90,seed:90,sub:["vol"],vs:[[.66,1.1,"o"],[.71,3,"r"]],hl:[[.6,"kháng cự","r",1]],ann:[[.66,.68,"vượt giả","o","u"],[.82,.36,"bẫy tăng giá","r","d"]]};
D.beartrap={h:"Bear trap: thủng hỗ trợ ngắn rồi rút chân mạnh trở lại nền",p:[[0,.2],[.2,.6],[.3,.42],[.42,.55],[.52,.4],[.6,.36],[.64,.26],[.68,.4],[.76,.55],[1,.85]],n:90,seed:91,sub:["vol"],vs:[[.64,1.2,"o"],[.69,3,"g"]],hl:[[.37,"hỗ trợ","g",1]],ann:[[.64,.24,"thủng giả","o","d"],[.8,.6,"bẫy giảm giá","g","u"]]};
D.knife={h:"Dao rơi: chuỗi nến đỏ thân dài – đừng bắt; chờ nền + cờ tăng nhỏ phá lên",p:[[0,.85],[.3,.8],[.36,.6],[.42,.38],[.48,.18],[.55,.14],[.6,.22],[.64,.18],[.68,.23],[.72,.2],[.78,.32],[1,.5]],n:90,seed:92,nz:.01,sub:["vol"],vs:[[.42,3,"r"],[.48,3.5,"r"]],ann:[[.4,.45,"dao rơi – đứng ngoài","r","u",30],[.78,.34,"phá cờ → thử mua","g","u"]],hl:[[.8,"tay cầm dao: mục tiêu","k",1]]};
D.pump={h:"Cổ bị lái: gom → kéo thần tốc → làm sóng → xả hàng (vol lớn, giá không lên)",p:[[0,.12],[.25,.14],[.3,.12],[.42,.5],[.5,.72],[.56,.62],[.62,.85],[.68,.78],[.72,.88],[.78,.7],[.86,.45],[1,.1]],n:110,seed:93,sub:["vol"],vs:[[.5,2.5,"g"],[.72,4,"r"],[.75,3.5,"r"]],box:[[0,.3,.2,.06,"k","gom hàng"],[.6,.78,.95,.62,"r","xả hàng"]]};
D.sl={h:"Cắt lỗ: đặt dưới hỗ trợ/đáy nền, tối đa 7–8% – đúng kế hoạch là bán",p:[[0,.3],[.2,.6],[.3,.5],[.42,.58],[.5,.52],[.58,.62],[.64,.56],[.72,.4],[1,.2]],n:90,seed:94,hl:[[.62,"giá mua","b",0,.5],[.49,"cắt lỗ −7%","r",1,.5]],ann:[[.72,.38,"chạm SL → bán ngay","r","d"]]};
D.rr={h:"Tỷ lệ R:R = (mục tiêu − giá mua) / (giá mua − cắt lỗ) – tối thiểu 1:2",p:[[0,.3],[.3,.5],[.4,.42],[.55,.5],[.7,.75],[1,.95]],n:80,seed:95,box:[[.4,1,.42,.32,"r","rủi ro 1R"],[.4,1,.82,.42,"g","lợi nhuận 3R"]],hl:[[.42,"giá mua","b",0,.4]]};
/* ---------- KHÁC (tự vẽ tay) ---------- */
const FS='font-family="inherit"';
D.anat={svg:`<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg" ${FS} role="img" aria-label="Cấu tạo nến"><rect width="640" height="300" fill="var(--svgbg,#fff)"/>
<g stroke="#16a34a" stroke-width="3"><line x1="170" y1="30" x2="170" y2="270"/><rect x="140" y="80" width="60" height="130" fill="#16a34a"/></g>
<g stroke="#dc2626" stroke-width="3"><line x1="450" y1="30" x2="450" y2="270"/><rect x="420" y="80" width="60" height="130" fill="#dc2626"/></g>
<g font-size="14" font-weight="700" fill="currentColor"><text x="215" y="34">Giá cao nhất</text><text x="215" y="84">Giá đóng cửa</text><text x="215" y="214">Giá mở cửa</text><text x="215" y="274">Giá thấp nhất</text>
<text x="495" y="34">Giá cao nhất</text><text x="495" y="84">Giá mở cửa</text><text x="495" y="214">Giá đóng cửa</text><text x="495" y="274">Giá thấp nhất</text>
<text x="40" y="58" fill="#7c3aed">Bóng trên</text><text x="40" y="150" fill="#7c3aed">Thân nến</text><text x="40" y="245" fill="#7c3aed">Bóng dưới</text>
<text x="170" y="296" text-anchor="middle" fill="#16a34a">NẾN TĂNG</text><text x="450" y="296" text-anchor="middle" fill="#dc2626">NẾN GIẢM</text></g>
<g stroke="#7c3aed" stroke-width="1.5" stroke-dasharray="4 3"><line x1="110" y1="54" x2="164" y2="54"/><line x1="110" y1="146" x2="138" y2="146"/><line x1="115" y1="241" x2="164" y2="241"/></g></svg>`};
D.dojiT={svg:`<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg" ${FS} role="img" aria-label="5 loại doji"><rect width="640" height="260" fill="var(--svgbg,#fff)"/>
<g stroke="currentColor" stroke-width="3"><line x1="40" y1="120" x2="100" y2="120"/>
<line x1="170" y1="95" x2="170" y2="145"/><line x1="150" y1="120" x2="190" y2="120"/>
<line x1="290" y1="40" x2="290" y2="190"/><line x1="270" y1="190" x2="310" y2="190"/>
<line x1="410" y1="50" x2="410" y2="190"/><line x1="390" y1="50" x2="430" y2="50"/>
<line x1="540" y1="30" x2="540" y2="210"/><line x1="520" y1="120" x2="560" y2="120"/></g>
<g font-size="13" font-weight="700" fill="currentColor" text-anchor="middle"><text x="70" y="232">4 giá</text><text x="170" y="232">Doji sao</text><text x="290" y="232">Bia mộ</text><text x="410" y="232">Chuồn chuồn</text><text x="540" y="232">Chân dài</text>
<g font-size="11" font-weight="600" fill="#8a8f98"><text x="70" y="250">O=H=L=C</text><text x="170" y="250">lưỡng lự</text><text x="290" y="250">ở đỉnh → giảm</text><text x="410" y="250">ở đáy → tăng</text><text x="540" y="250">giằng co mạnh</text></g></g></svg>`};
D.wave10={svg:(()=>{const pts=[[30,240],[80,226],[130,205],[180,180],[230,150],[280,118],[330,88],[380,62],[430,44],[480,38],[530,60]];
  let s=`<svg viewBox="0 0 640 290" xmlns="http://www.w3.org/2000/svg" ${FS} role="img" aria-label="10 vị trí trên một con sóng"><rect width="640" height="290" fill="var(--svgbg,#fff)"/>`;
  const zones=[[30,130,"#16a34a","Khởi phát 1–2"],[130,230,"#22a35a","Tăng trưởng 3–4"],[230,330,"#2563eb","Phát triển 5–6"],[330,430,"#ea7a00","Thu hoạch 7–8"],[430,530,"#dc2626","Kết thúc 9–10"]];
  zones.forEach(z=>s+=`<rect x="${z[0]}" y="20" width="${z[1]-z[0]}" height="235" fill="${z[2]}" fill-opacity=".08"/><text x="${(z[0]+z[1])/2}" y="276" text-anchor="middle" font-size="12" font-weight="700" fill="${z[2]}">${z[3]}</text>`);
  s+=`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="3"/>`;
  pts.slice(1).forEach((p,i)=>s+=`<circle cx="${p[0]}" cy="${p[1]}" r="11" fill="${i<6?'#16a34a':i<8?'#ea7a00':'#dc2626'}"/><text x="${p[0]}" y="${p[1]+4}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${i+1}</text>`);
  s+=`<text x="40" y="44" font-size="13" font-weight="800" fill="#16a34a">MUA: vị trí 1 → 6</text><text x="40" y="64" font-size="13" font-weight="800" fill="#dc2626">BÁN: vị trí 8 – 9</text><text x="560" y="40" font-size="11" fill="#8a8f98">D1: 1 sóng</text><text x="560" y="56" font-size="11" fill="#8a8f98">≈ 15–25 phiên</text></svg>`;return s})()};
D.vp={svg:(()=>{let s=`<svg viewBox="0 0 640 280" xmlns="http://www.w3.org/2000/svg" ${FS} role="img" aria-label="Volume profile"><rect width="640" height="280" fill="var(--svgbg,#fff)"/>`;
  const r=R(9);const rows=22;let mx=0;const v=[];for(let i=0;i<rows;i++){const d=Math.exp(-Math.pow((i-14)/3.2,2))+.6*Math.exp(-Math.pow((i-4)/1.8,2))+.06+r()*.08;v.push(d);mx=Math.max(mx,d)}
  const poc=v.indexOf(mx);const yy=i=>20+i*11;v.forEach((d,i)=>{const w=290*d/mx;const inVA=Math.abs(i-poc)<=3;s+=`<rect x="330" y="${yy(i)}" width="${w}" height="9" fill="${i===poc?'#dc2626':inVA?'#2563eb':'#9ca3af'}" fill-opacity="${i===poc?1:.6}"/>`});
  const lab=(i,t,c)=>{const y=yy(i)+7;s+=`<line x1="250" x2="328" y1="${y-3}" y2="${y-3}" stroke="${c}" stroke-dasharray="4 3"/><text x="245" y="${y}" text-anchor="end" font-size="12.5" font-weight="700" fill="${c}">${t}</text>`};
  lab(4,"HVN: khớp nhiều = hỗ trợ/kháng cự","#4b5563");lab(9,"LVN: khớp ít, giá đi nhanh","#6b7280");lab(poc-3,"Value Area ≈ 70% khối lượng","#2563eb");lab(poc,"POC: giá khớp nhiều nhất","#dc2626");
  s+=`<text x="330" y="272" font-size="11" fill="#8a8f98">Khối lượng theo MỨC GIÁ (trục ngang), không theo thời gian</text></svg>`;return s})()};
D.price3={svg:`<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg" ${FS} role="img" aria-label="Cấu trúc giá cổ phiếu"><rect width="640" height="260" fill="var(--svgbg,#fff)"/>
<g font-weight="800" font-size="14" text-anchor="middle"><rect x="80" y="160" width="200" height="80" fill="#2563eb"/><text x="180" y="205" fill="#fff">Giá trị sổ sách (BVPS)</text>
<rect x="80" y="110" width="200" height="50" fill="#16a34a"/><text x="180" y="140" fill="#fff">Lợi nhuận ngắn hạn (~2 quý)</text>
<rect x="80" y="20" width="200" height="90" fill="#ea7a00"/><text x="180" y="62" fill="#fff">Phần KỲ VỌNG</text><text x="180" y="82" fill="#fff" font-size="11">biến động mạnh nhất</text></g>
<g font-size="13" font-weight="600" fill="currentColor"><text x="310" y="40">Kỳ vọng gồm:</text><text x="310" y="64">• xu hướng thị trường & nền kinh tế</text><text x="310" y="86">• chính sách, pháp luật, tin vĩ mô</text><text x="310" y="108">• thương hiệu, lợi thế, ban lãnh đạo</text><text x="310" y="130">• lợi thế ngành ngắn – trung hạn</text><text x="310" y="152">• KQKD quý sắp tới</text><text x="310" y="174">• tin đồn (có thể âm)</text>
<text x="310" y="214" font-weight="800" fill="#ea7a00">Lợi nhuận lớn nhất của nhà đầu tư</text><text x="310" y="234" font-weight="800" fill="#ea7a00">đến từ sự THAY ĐỔI kỳ vọng.</text></g></svg>`};
D.macro={svg:`<svg viewBox="0 0 640 250" xmlns="http://www.w3.org/2000/svg" ${FS} role="img" aria-label="Lãi suất và chứng khoán"><rect width="640" height="250" fill="var(--svgbg,#fff)"/>
<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#8a8f98"/></marker></defs>
<g font-size="13" font-weight="700" text-anchor="middle"><rect x="20" y="95" width="130" height="56" rx="10" fill="#dc2626"/><text x="85" y="120" fill="#fff">Lạm phát tăng</text><text x="85" y="138" fill="#fff" font-size="11">→ NHTW / FED</text>
<rect x="190" y="95" width="130" height="56" rx="10" fill="#ea7a00"/><text x="255" y="120" fill="#fff">Tăng lãi suất</text><text x="255" y="138" fill="#fff" font-size="11">hút tiền, thắt chặt</text>
<rect x="360" y="30" width="250" height="44" rx="10" fill="#2563eb"/><text x="485" y="57" fill="#fff">Chi phí vốn DN tăng → lợi nhuận giảm</text>
<rect x="360" y="100" width="250" height="44" rx="10" fill="#2563eb"/><text x="485" y="127" fill="#fff">Tiết kiệm hấp dẫn hơn → tiền rời CK</text>
<rect x="360" y="170" width="250" height="44" rx="10" fill="#7c3aed"/><text x="485" y="197" fill="#fff">Định giá P/E co lại → chỉ số giảm</text></g>
<g stroke="#8a8f98" stroke-width="2" marker-end="url(#ar)"><line x1="150" y1="123" x2="186" y2="123"/><line x1="320" y1="115" x2="356" y2="55"/><line x1="320" y1="123" x2="356" y2="123"/><line x1="320" y1="131" x2="356" y2="190"/></g>
<text x="20" y="240" font-size="12" font-weight="600" fill="#8a8f98">Chiều ngược lại: hạ lãi suất, nới lỏng tiền tệ → dòng tiền rẻ chảy vào cổ phiếu.</text></svg>`};
D.stages5={p:[[0,.3],[.12,.34],[.2,.32],[.3,.38],[.34,.36],[.5,.6],[.56,.58],[.68,.95],[.76,.35],[.8,.28],[.88,.34],[.94,.26],[1,.3]],n:120,seed:96,nz:.008,line:1,box:[[0,.33,.42,.24,"k","1. đi ngang / tăng nhẹ"],[.33,.6,.65,.32,"g","2. tăng bền vững"],[.6,.7,1,.55,"o","3. bùng nổ"],[.7,.77,.98,.3,"r","4. sụp đổ"],[.77,1,.4,.2,"b","5. suy thoái nhẹ"]],h:"5 giai đoạn thường gặp của thị trường chứng khoán"};
window.DG=D;
})();
