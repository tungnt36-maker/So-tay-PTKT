/* Bộ vẽ sơ đồ sóng Elliott – vẽ SVG lúc chạy, không cần file ảnh.
   Toạ độ tự do (thường x: 0..100 thời gian, y: 0..100 giá); bộ vẽ tự co giãn.
   s   : chuỗi sóng [{p:[[x,y],...], sub:"53535", lab:["0","1",...], cs:["g","p",...], c, w, big, dash}]
   hl  : đường ngang [y, chữ, màu, nét đứt, x1, x2, "l|r"]       zone: dải ngang [y1, y2, chữ, màu, x1, x2]
   vz  : dải dọc [x1, x2, chữ, màu]                              ln  : đoạn thẳng [x1,y1,x2,y2, màu, nét đứt, chữ, kéo dài]
   ar  : mũi tên [x1,y1,x2,y2, màu, chữ]                         tx  : chữ [x, y, chữ, màu, cỡ, canh]
   mk  : điểm đánh dấu [x, y, "o|x|buy|sell|dot", màu, chữ]       ms  : thước đo dọc [x, y1, y2, chữ, màu]
   fib : thoái lui [[x1,y1],[x2,y2], [mức...], màu, xKết]         fx  : mở rộng 3 điểm [[A],[B],[C], [mức...], màu, xKết]
   tb  : thước thời gian dưới hình [[x1, x2, chữ, màu]]
   vol : khối lượng [[x1, x2, mức 0..1, màu]]                     osc : {n:"RSI", p:[[x,v]], lv:[30,70], ln:[[x1,v1,x2,v2,màu,chữ]]}
   cdl : số nến – vẽ chuỗi đầu tiên thành nến thay cho đường */
(function(){
const C={g:"#16a34a",r:"#dc2626",b:"#2563eb",o:"#ea7a00",p:"#7c3aed",y:"#c99400",k:"#8a8f98",t:"#0d9488",n:"#1e3a8a",i:"var(--ink2,#1f2937)"};
const col=c=>C[c]||c||C.i;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const f1=v=>Math.round(v*10)/10;
function rng(seed){let s=(seed||7)>>>0;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}

/* ---------- dựng sóng con ---------- */
// sóng đẩy từ a tới b: trả về 6 điểm 0-1-2-3-4-5
function imp(a,b,o){o=o||{};const r2=o.r2==null?.55:o.r2,r4=o.r4==null?.33:o.r4;
  let L=o.L||(o.e===1?[1.6,1,.62]:o.e===5?[1,1.25,1.9]:[1,1.75,1.02]);
  const T=o.T||[1,.6,1.25,.85,1];const D=b[1]-a[1],dx=b[0]-a[0];
  const k=D/(L[0]*(1-r2)+L[1]*(1-r4)+L[2]);const ts=T.reduce((s,v)=>s+v,0);
  const ys=[a[1]];let y=a[1];[L[0],-L[0]*r2,L[1],-L[1]*r4,L[2]].forEach(v=>{y+=v*k;ys.push(y)});
  const xs=[a[0]];let x=a[0];T.forEach(t=>{x+=dx*t/ts;xs.push(x)});return xs.map((x,i)=>[x,ys[i]])}
// zigzag / flat a-b-c từ a tới b (rb: B hồi bao nhiêu A, cA: C so với A)
function abc(a,b,o){o=o||{};const rb=o.rb==null?.5:o.rb,cA=o.cA==null?1:o.cA;const T=o.T||[1,.7,1];
  const D=b[1]-a[1],dx=b[0]-a[0];const A=D/(1-rb+cA);const ts=T[0]+T[1]+T[2];
  const pA=[a[0]+dx*T[0]/ts,a[1]+A],pB=[pA[0]+dx*T[1]/ts,pA[1]-A*rb];return [a,pA,pB,b]}
// chia nhỏ mỗi chân theo mẫu "5" (đẩy) / "3" (zigzag) / "f" (flat) / "1" (thẳng)
function sub(P,pat,seed){if(!pat)return P;const r=rng(seed||5);const out=[P[0]];
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];const ch=pat[(i-1)%pat.length];let q;
    const j=v=>v*(0.88+r()*0.24);
    if(ch==="5")q=imp(a,b,{r2:j(.5),r4:j(.35),T:[1,j(.55),j(1.2),j(.75),1]});
    else if(ch==="3")q=abc(a,b,{rb:j(.5),cA:j(1)});
    else if(ch==="f")q=abc(a,b,{rb:j(.92),cA:j(1.05),T:[1,1,1]});
    else q=[a,b];
    q[q.length-1]=b;out.push(...q.slice(1))}
  return out}
// chia nhỏ nhiều cấp: mỗi chân đẩy → 53535, mỗi chân zigzag → 535, flat → 335
function fr(P,pat,lv,seed){if(lv<=1||!pat)return sub(P,pat,seed);const d=sub(P,pat,seed);let kp="";
  for(let i=1;i<P.length;i++){const c=pat[(i-1)%pat.length];kp+=c==="5"?"53535":c==="3"?"535":c==="f"?"335":"1"}
  return fr(d,kp,lv-1,(seed||5)+11)}
// tam giác: 5 chân co dần, xuất phát a, chân a đi lên/xuống h, dài tổng w
function tri(a,h,w,o){o=o||{};const k=o.k||.68,ex=o.ex;const T=[1,.85,.72,.62,.55];const ts=T.reduce((s,v)=>s+v,0);
  const out=[a];let x=a[0],y=a[1],d=h;for(let i=0;i<5;i++){x+=w*T[i]/ts;y+=d;out.push([x,y]);d=-d*(ex?1/k:k)}return out}

/* ---------- vẽ ---------- */
function txt(x,y,t,c,o){o=o||{};return `<text x="${f1(x)}" y="${f1(y)}" fill="${c}" font-size="${o.fs||12}" font-weight="${o.fw||700}" text-anchor="${o.a||"middle"}"${o.it?' font-style="italic"':""} paint-order="stroke" stroke="var(--svgbg,#fff)" stroke-width="3.2" stroke-linejoin="round">${esc(t)}</text>`}
function draw(sp){
  const W=640,MH=sp.mh||300,PH=82;const panes=[];if(sp.vol)panes.push("vol");if(sp.osc)panes.push("osc");
  const TBH=sp.tb?20*Math.max(...sp.tb.map(t=>(t[4]||0)+1)):0;
  const H=MH+TBH+panes.length*PH+6;
  const S=(sp.s||[]).map(q=>Object.assign({},q,{d:q.deep?fr(q.p,q.sub,q.deep,q.seed):sub(q.p,q.sub,q.seed)}));
  // khung toạ độ
  let xs=[],ys=[];S.forEach(q=>q.d.forEach(p=>{xs.push(p[0]);ys.push(p[1])}));
  const addY=v=>{if(v!=null&&isFinite(v))ys.push(v)},addX=v=>{if(v!=null&&isFinite(v))xs.push(v)};
  (sp.hl||[]).forEach(h=>{addY(h[0]);addX(h[4]);addX(h[5])});(sp.zone||[]).forEach(z=>{addY(z[0]);addY(z[1]);addX(z[4]);addX(z[5])});(sp.vz||[]).forEach(v=>{addX(v[0]);addX(v[1])});
  (sp.ln||[]).forEach(l=>{addX(l[0]);addX(l[2]);if(!l[7]){addY(l[1]);addY(l[3])}});(sp.ar||[]).forEach(l=>{addX(l[0]);addX(l[2]);addY(l[1]);addY(l[3])});
  (sp.mk||[]).forEach(m=>{addX(m[0]);addY(m[1])});(sp.ms||[]).forEach(m=>{addX(m[0]);addY(m[1]);addY(m[2])});
  (sp.tx||[]).forEach(t=>{if(!t[6]){addX(t[0]);addY(t[1])}});
  const fibV=f=>{const [a,b,L]=f;return L.map(l=>b[1]-(b[1]-a[1])*l)};(sp.fib||[]).forEach(f=>{fibV(f).forEach(addY);addX(f[4])});
  const fxV=f=>{const [A,B,Cc,L]=f;return L.map(l=>Cc[1]+(B[1]-A[1])*l)};(sp.fx||[]).forEach(f=>{fxV(f).forEach(addY);addX(f[5])});
  if(sp.yr){addY(sp.yr[0]);addY(sp.yr[1])}if(sp.xr){addX(sp.xr[0]);addX(sp.xr[1])}
  let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const py=(y1-y0)*.07||1;y0-=py;y1+=py;
  const rl=Math.max(0,...(sp.hl||[]).filter(h=>h[6]==="r"&&h[1]).map(h=>String(h[1]).length*6.1+12),...(sp.fx||[]).flatMap(f=>(f[6]||[]).map(s=>String(s).length*6.1+12)));
  const PL=sp.pl==null?16:sp.pl,PR=sp.pr==null?Math.min(240,Math.max(18,rl,sp.fib||sp.fx?58:0,sp.osc?30:0)):sp.pr,PT=26,PB=26;
  const X=x=>PL+(W-PL-PR)*(x-x0)/((x1-x0)||1),Y=y=>PT+(MH-PT-PB)*(1-(y-y0)/((y1-y0)||1));
  let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(sp.h||"Sơ đồ sóng Elliott")}" font-family="inherit"><rect width="${W}" height="${H}" fill="var(--svgbg,#fff)"/>`;
  s+=`<defs><marker id="ewa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>`;
  for(let g=1;g<5;g++){const y=PT+(MH-PT-PB)*g/5;s+=`<line x1="${PL}" x2="${W-PR}" y1="${f1(y)}" y2="${f1(y)}" stroke="var(--grid,#edf0f2)"/>`}
  // dải dọc
  (sp.vz||[]).forEach(v=>{const c=col(v[3]||"y");const a=X(v[0]),b=X(v[1]);s+=`<rect x="${f1(a)}" y="${PT-14}" width="${f1(b-a)}" height="${MH-PT-PB+20}" fill="${c}" fill-opacity=".09"/>`;if(v[2])s+=txt((a+b)/2,PT-2,v[2],c,{fs:11})});
  // dải ngang
  (sp.zone||[]).forEach(z=>{const c=col(z[3]||"o");const a=z[4]!=null?X(z[4]):PL,b=z[5]!=null?X(z[5]):W-PR;const t=Y(Math.max(z[0],z[1])),u=Y(Math.min(z[0],z[1]));
    s+=`<rect x="${f1(a)}" y="${f1(t)}" width="${f1(b-a)}" height="${f1(Math.max(2,u-t))}" fill="${c}" fill-opacity=".13" stroke="${c}" stroke-opacity=".45" stroke-dasharray="4 3"/>`;if(z[2])s+=txt(z[6]==="l"?a+4:b-4,t-4,z[2],c,{fs:11,a:z[6]==="l"?"start":"end"})});
  // Fibonacci
  (sp.fib||[]).forEach(f=>{const [a,b,L,c0,xe]=f;const c=col(c0||"o");const xa=X(Math.min(a[0],b[0])),xb=xe!=null?X(xe):W-PR;
    L.forEach(l=>{const v=b[1]-(b[1]-a[1])*l,y=Y(v);const key=l===.5||l===.618;s+=`<line x1="${f1(xa)}" x2="${f1(xb)}" y1="${f1(y)}" y2="${f1(y)}" stroke="${key?c:C.k}" stroke-width="${key?1.5:1}" stroke-dasharray="${l===0||l===1?"":"5 4"}"/>`+txt(xb+4,y+4,(l*100).toFixed(1).replace(".0","").replace(".",",")+"%",key?c:C.k,{fs:11,a:"start"})})});
  (sp.fx||[]).forEach(f=>{const [A,B,Cc,L,c0,xe]=f;const c=col(c0||"b");const xa=X(Cc[0]),xb=xe!=null?X(xe):W-PR;
    L.forEach(l=>{const y=Y(Cc[1]+(B[1]-A[1])*l);s+=`<line x1="${f1(xa)}" x2="${f1(xb)}" y1="${f1(y)}" y2="${f1(y)}" stroke="${c}" stroke-width="1.3" stroke-dasharray="6 4"/>`+txt(xb+4,y+4,(f[6]&&f[6][L.indexOf(l)])||String(l).replace(".",",")+" ×",c,{fs:11,a:"start"})})});
  // đường ngang
  (sp.hl||[]).forEach(h=>{const c=col(h[2]||"k");const a=h[4]!=null?X(h[4]):PL,b=h[5]!=null?X(h[5]):W-PR;const y=Y(h[0]);
    s+=`<line x1="${f1(a)}" x2="${f1(b)}" y1="${f1(y)}" y2="${f1(y)}" stroke="${c}" stroke-width="1.6"${h[3]?' stroke-dasharray="7 5"':""}/>`;
    if(h[1])s+=h[6]==="r"?txt(b+4,y+4,h[1],c,{fs:11,a:"start"}):txt(h[6]==="m"?(a+b)/2:a+4,y-5,h[1],c,{fs:11,a:h[6]==="m"?"middle":"start"})});
  // đoạn thẳng (kênh, trendline)
  (sp.ln||[]).forEach(l=>{if(l[1]==null){s+=`<line x1="${f1(X(l[0]))}" x2="${f1(X(l[0]))}" y1="${PT-16}" y2="${MH-PB+6}" stroke="var(--grid,#d6dadf)" stroke-width="1.5" stroke-dasharray="5 4"/>`;return}const c=col(l[4]||"b");let [a,b,cc,d]=[X(l[0]),Y(l[1]),X(l[2]),Y(l[3])];
    if(l[7]){const k=(d-b)/((cc-a)||1);const xe=W-PR;d=d+k*(xe-cc);cc=xe}
    s+=`<line x1="${f1(a)}" y1="${f1(b)}" x2="${f1(cc)}" y2="${f1(d)}" stroke="${c}" stroke-width="1.6"${l[5]?' stroke-dasharray="6 4"':""}/>`;
    if(l[6])s+=txt(cc-4,d-6,l[6],c,{fs:11,a:"end"})});
  // sóng
  S.forEach((q,qi)=>{const d=q.d;const w=q.w||2.2;
    if(q.hide){}
    else if(sp.cdl&&qi===0){s+=candles(d,sp.cdl,X,Y,sp.seed||3,(y1-y0))}
    else{ // tô màu theo chân lớn
      const P=q.p;let k=0;
      for(let i=1;i<P.length;i++){const c=col((q.cs&&q.cs[(i-1)%q.cs.length])||q.c||"i");
        const seg=[];while(k<d.length){seg.push(d[k]);if(d[k][0]===P[i][0]&&d[k][1]===P[i][1]){break}k++}
        s+=`<polyline points="${seg.map(p=>f1(X(p[0]))+","+f1(Y(p[1]))).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${q.dash?' stroke-dasharray="6 5"':""}/>`}}
    // nhãn
    (q.lab||[]).forEach((t,i)=>{if(t==null||t==="")return;const p=q.p[i];if(!p)return;const pv=q.p[i-1],nx=q.p[i+1];
      let up;const pos=q.lp&&q.lp[i];if(pos)up=pos==="u";else if(pv&&nx)up=p[1]>=pv[1]&&p[1]>=nx[1]?true:p[1]<=pv[1]&&p[1]<=nx[1]?false:p[1]>pv[1];else if(nx)up=p[1]>nx[1];else up=p[1]>pv[1];
      const c=col(q.lc||(q.cs?q.cs[Math.max(0,i-1)%q.cs.length]:q.c)||"i");const big=q.big!==false;const fs=q.fs||(big?15:12);
      s+=txt(X(p[0]),Y(p[1])+(up?-8:fs+5),t,c==="var(--ink2,#1f2937)"?c:c,{fs,fw:800})});
    (q.sl||[]).forEach(t=>{if(!t)return;const [i,lab]=t;const p=q.d[i];if(!p)return;const pv=q.d[i-1],nx=q.d[i+1];const up=pv&&nx?(p[1]>=pv[1]&&p[1]>=nx[1]):true;
      s+=txt(X(p[0]),Y(p[1])+(up?-6:14),lab,col(q.slc||"k"),{fs:10.5,fw:700})})});
  // thước đo dọc
  (sp.ms||[]).forEach(m=>{const c=col(m[4]||"k");const x=X(m[0]),a=Y(m[1]),b=Y(m[2]);
    s+=`<line x1="${f1(x)}" x2="${f1(x)}" y1="${f1(a)}" y2="${f1(b)}" stroke="${c}" stroke-width="1.5"/><line x1="${f1(x-4)}" x2="${f1(x+4)}" y1="${f1(a)}" y2="${f1(a)}" stroke="${c}" stroke-width="1.5"/><line x1="${f1(x-4)}" x2="${f1(x+4)}" y1="${f1(b)}" y2="${f1(b)}" stroke="${c}" stroke-width="1.5"/>`;
    if(m[3])s+=txt(x+(m[5]||7),(a+b)/2+4,m[3],c,{fs:11,a:(m[5]||7)<0?"end":"start"})});
  // mũi tên
  (sp.ar||[]).forEach(l=>{const c=col(l[4]||"g");s+=`<line x1="${f1(X(l[0]))}" y1="${f1(Y(l[1]))}" x2="${f1(X(l[2]))}" y2="${f1(Y(l[3]))}" stroke="${c}" stroke-width="2.2" stroke-dasharray="${l[6]?"6 4":""}" marker-end="url(#ewa)"/>`;
    if(l[5])s+=txt(X(l[2])+(l[7]||0),Y(l[3])+(l[3]>l[1]?-8:16),l[5],c,{fs:11.5,a:l[8]||"middle"})});
  // điểm đánh dấu
  (sp.mk||[]).forEach(m=>{const [x,y,k,c0,t]=m;const c=col(c0||(k==="sell"||k==="x"?"r":"g"));const px=X(x),py=Y(y);
    if(k==="x")s+=`<path d="M${f1(px-6)},${f1(py-6)} L${f1(px+6)},${f1(py+6)} M${f1(px+6)},${f1(py-6)} L${f1(px-6)},${f1(py+6)}" stroke="${c}" stroke-width="2.6"/>`;
    else if(k==="buy")s+=`<path d="M${f1(px)},${f1(py+21)} l-7,12 h14 z" fill="${c}"/>`;
    else if(k==="sell")s+=`<path d="M${f1(px)},${f1(py-21)} l-7,-12 h14 z" fill="${c}"/>`;
    else if(k==="dot")s+=`<circle cx="${f1(px)}" cy="${f1(py)}" r="4.5" fill="${c}"/>`;
    else s+=`<circle cx="${f1(px)}" cy="${f1(py)}" r="${m[5]>0?m[5]:10}" fill="none" stroke="${c}" stroke-width="2"/>`;
    if(t){const dn=k==="buy";s+=txt(px+(m[6]||0),py+(dn?47:k==="sell"?-38:(m[7]||-14)),t,c,{fs:11.5,a:m[8]||"middle"})}});
  // chữ
  (sp.tx||[]).forEach(t=>{s+=txt(X(t[0]),Y(t[1]),t[2],col(t[3]||"k"),{fs:t[4]||11.5,a:t[5]||"middle",fw:t[7]||700,it:t[8]})});
  // thước thời gian
  let top=MH;
  if(sp.tb){sp.tb.forEach(t=>{const c=col(t[3]||"k");const a=X(t[0]),b=X(t[1]);const y=top+8+(t[4]||0)*20;
    s+=`<line x1="${f1(a)}" x2="${f1(b)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="2"/><line x1="${f1(a)}" x2="${f1(a)}" y1="${y-5}" y2="${y+5}" stroke="${c}" stroke-width="2"/><line x1="${f1(b)}" x2="${f1(b)}" y1="${y-5}" y2="${y+5}" stroke="${c}" stroke-width="2"/>`+txt((a+b)/2,y+15,t[2],c,{fs:11})});top+=TBH}
  // khối lượng
  if(sp.vol){const y0p=top+6,h=PH-14;s+=`<line x1="${PL}" x2="${W-PR}" y1="${top}" y2="${top}" stroke="var(--grid,#e7e9ee)"/>`+txt(PL+2,y0p+10,"Khối lượng",C.k,{fs:10.5,a:"start",fw:600});
    const r=rng((sp.seed||3)+9);const bw=Math.max(2.5,(W-PL-PR)/90*.62);
    sp.vol.forEach(v=>{const [a,b,lv,c0]=v;const n=Math.max(1,Math.round((X(b)-X(a))/((W-PL-PR)/90)));for(let i=0;i<n;i++){const x=X(a)+(X(b)-X(a))*(i+.5)/n;const q=Math.min(1,lv*(.7+r()*.45));
      s+=`<rect x="${f1(x-bw/2)}" y="${f1(y0p+h-h*q)}" width="${f1(bw)}" height="${f1(h*q)}" fill="${col(c0||"k")}" fill-opacity="${c0?.75:.45}"/>`}});
    (sp.vtx||[]).forEach(t=>s+=txt(X(t[0]),y0p+h*(1-t[1])-4,t[2],col(t[3]||"k"),{fs:11}));top+=PH}
  // dao động (RSI/MACD)
  if(sp.osc){const o=sp.osc;const y0p=top+6,h=PH-14;const R=o.r||[0,100];const Yo=v=>y0p+h*(1-(v-R[0])/(R[1]-R[0]));
    s+=`<line x1="${PL}" x2="${W-PR}" y1="${top}" y2="${top}" stroke="var(--grid,#e7e9ee)"/>`+txt(PL+2,y0p+10,o.n||"RSI",C.k,{fs:10.5,a:"start",fw:600});
    (o.lv||[]).forEach(v=>s+=`<line x1="${PL}" x2="${W-PR}" y1="${f1(Yo(v))}" y2="${f1(Yo(v))}" stroke="${C.k}" stroke-dasharray="4 3"/>`+txt(W-PR+4,Yo(v)+4,String(v),C.k,{fs:10,a:"start"}));
    if(o.bar){o.bar.forEach(b=>{const x=X(b[0]),y=Yo(b[1]),z=Yo(0);s+=`<rect x="${f1(x-2.5)}" y="${f1(Math.min(y,z))}" width="5" height="${f1(Math.abs(y-z))}" fill="${b[1]>=0?C.g:C.r}" fill-opacity=".55"/>`})}
    if(o.p)s+=`<polyline points="${smooth(o.p).map(p=>f1(X(p[0]))+","+f1(Yo(p[1]))).join(" ")}" fill="none" stroke="${C.p}" stroke-width="1.8"/>`;
    (o.ln||[]).forEach(l=>{const c=col(l[4]||"r");s+=`<line x1="${f1(X(l[0]))}" y1="${f1(Yo(l[1]))}" x2="${f1(X(l[2]))}" y2="${f1(Yo(l[3]))}" stroke="${c}" stroke-width="2"/>`;if(l[5])s+=txt((X(l[0])+X(l[2]))/2,Math.min(Yo(l[1]),Yo(l[3]))-6,l[5],c,{fs:11})});
    top+=PH}
  return s+"</svg>"}
function smooth(P){const out=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];for(let t=0;t<1;t+=.2){const u=(1-Math.cos(Math.PI*t))/2;out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*u])}}out.push(P[P.length-1]);return out}
function candles(d,n,X,Y,seed,span){const r=rng(seed);const x0=d[0][0],x1=d[d.length-1][0];const yAt=x=>{for(let i=1;i<d.length;i++)if(x<=d[i][0]+1e-9){const a=d[i-1],b=d[i];const t=(x-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*t}return d[d.length-1][1]};
  const nz=span*.012;let s="",prev=yAt(x0);const bw=Math.max(2,(X(x1)-X(x0))/n*.6);
  for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);const c=yAt(x)+(r()-.5)*nz;const o=prev+(r()-.5)*nz*.6;const hi=Math.max(o,c)+r()*nz,lo=Math.min(o,c)-r()*nz;const up=c>=o;const cl=up?C.g:C.r;
    s+=`<line x1="${f1(X(x))}" x2="${f1(X(x))}" y1="${f1(Y(hi))}" y2="${f1(Y(lo))}" stroke="${cl}" stroke-width="1.1"/><rect x="${f1(X(x)-bw/2)}" y="${f1(Y(Math.max(o,c)))}" width="${f1(bw)}" height="${f1(Math.max(1.4,Y(Math.min(o,c))-Y(Math.max(o,c))))}" fill="${cl}"/>`;prev=c}
  return s}
window.EWH={imp,abc,sub,tri,fr};window.EWDRAW=draw;
})();
