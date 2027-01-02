/* Mapa de Rosario adentro del programa: buscar direcciones y camino más corto (datos de OpenStreetMap) */
let MAPA=null,mapaP=null;
function mapaCargar(){if(MAPA)return Promise.resolve(MAPA);if(mapaP)return mapaP;
  mapaP=new Promise((ok,mal)=>{const sc=document.createElement('script');sc.src='rosario-mapa.js';sc.onload=()=>{try{MAPA=mapaPreparar(window.ROSARIO_MAPA);window.ROSARIO_MAPA=null;ok(MAPA)}catch(e){mal(e)}};sc.onerror=()=>{mapaP=null;mal(new Error('No se pudo cargar el mapa de Rosario.'))};document.head.appendChild(sc)});return mapaP}
function mapaPreparar(R){const n=R.lat.length,deg=new Int32Array(n+1),e=R.e;
  const add=(a,b)=>{deg[a+1]++};for(let i=0;i<e.length;i+=4){const a=e[i],b=e[i+1],f=e[i+3];if(f!==2)add(a,b);if(f!==0)add(b,a)}
  for(let i=0;i<n;i++)deg[i+1]+=deg[i];const to=new Int32Array(deg[n]),w=new Float32Array(deg[n]),pos=deg.slice(0,n);
  for(let i=0;i<e.length;i+=4){const a=e[i],b=e[i+1],m=e[i+2],f=e[i+3];if(f!==2){to[pos[a]]=b;w[pos[a]++]=m}if(f!==0){to[pos[b]]=a;w[pos[b]++]=m}}
  return {R,n,off:deg,to,w,lat:R.lat,lon:R.lon,sk:Object.keys(R.s),ak:Object.keys(R.a)}}
function mNorm(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim().replace(/^(avenida|av|bulevar|boulevard|bv|blvd|calle) /,'')}
function mLev(a,b){if(Math.abs(a.length-b.length)>3)return 99;let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
function mCands(keys,q){const r=mCands0(keys,q);if(r.length||!q||q.length<4)return r;const tol=q.length>=8?3:q.length>=6?2:1;const sc=[];
  for(const k of keys){const ws=k.split(' ');let d=mLev(q,k);for(let i=0;i<ws.length;i++){d=Math.min(d,mLev(q,ws.slice(i).join(' ')))}if(d<=tol)sc.push([d,k])}
  return sc.sort((a,b)=>a[0]-b[0]||a[1].length-b[1].length).map(x=>x[1])}
function mCands0(keys,q){if(!q)return [];const ex=keys.filter(k=>k===q);const pal=keys.filter(k=>k!==q&&(' '+k+' ').includes(' '+q+' '));const sub=keys.filter(k=>!ex.includes(k)&&!pal.includes(k)&&k.includes(q));
  const by=a=>a.sort((x,y)=>x.length-y.length);return [...ex,...by(pal),...by(sub)]}
function mPunto(M,i){return {la:M.lat[i]/1e5,lo:M.lon[i]/1e5,i}}
function mCerca(M,la,lo){let b=-1,bd=1e18;const cl=Math.cos(la*Math.PI/180);for(let i=0;i<M.n;i++){if(M.off[i+1]===M.off[i])continue;const dy=M.lat[i]/1e5-la,dx=(M.lon[i]/1e5-lo)*cl,d=dx*dx+dy*dy;if(d<bd){bd=d;b=i}}return b}
function mGeo(M,txt){let t=String(txt||'').replace(/(\d)\s*(?:bis|b)\b\.?/gi,'$1').replace(/,\s*rosario\b.*$/i,'').replace(/(^|[^\s,])\s+rosario\s*$/i,(m,a,i,e)=>/\b(del|alto|portal|de)$/i.test(e.slice(0,i+a.length))?m:a).replace(/(\d)\s+rosario\b.*$/i,'$1').trim();const q0=String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(),tipo=/^(avenida|avda|av) /.test(q0)?'avenida':/^(bulevar|boulevard|bv|blvd) /.test(q0)?'bulevar':'';let q=mNorm(t);if(/^moreno \d+$/.test(q))q='mariano '+q;if(!q)throw new Error('Falta la dirección.');
  let esq=q.split(/ (?:y|e|esquina|esq|al|con) /);if(esq.length!==2){const raw=t.split(/\s*[,\/&]\s*|\s+-\s+/).map(mNorm).filter(Boolean);if(raw.length===2&&!/\d/.test(raw[0])&&!/\d/.test(raw[1]))esq=raw}
  if(esq.length===2){esq=esq.map(x=>x==='moreno'?'mariano moreno':x);const A=mCands(M.sk,esq[0]),B=mCands(M.sk,esq[1]);if(!A.length)throw new Error('No encontré la calle "'+esq[0]+'".');if(!B.length)throw new Error('No encontré la calle "'+esq[1]+'".');
    for(const a of A.slice(0,4))for(const b of B.slice(0,4)){const sa=new Set(M.R.s[a]);const c=M.R.s[b].find(x=>sa.has(x));if(c!=null)return {i:c,txt:M.R.n[a]+' y '+M.R.n[b]}}
    let best=null,bd=1e18,ka='',kb='';for(const ka0 of A.slice(0,4))for(const kb0 of B.slice(0,4)){const a=M.R.s[ka0],b=M.R.s[kb0];for(const x of a)for(const y of b){const dy=M.lat[x]-M.lat[y],dx=(M.lon[x]-M.lon[y])*0.84,d=dx*dx+dy*dy;if(d<bd){bd=d;best=x;ka=ka0;kb=kb0}}}
    if(best!=null&&bd<60*60)return {i:best,txt:M.R.n[ka]+' y '+M.R.n[kb]};throw new Error('Esas dos calles no se cruzan: "'+esq[0]+'" y "'+esq[1]+'".')}
  const mn=q.match(/^(.*?) (\d+)$/);
  if(mn){const nro=+mn[2],C=mCands(M.ak,mn[1]);if(!mCands0(M.ak,mn[1]).length&&mCands0(M.sk,mn[1]).length)throw new Error('No tengo las alturas de "'+(M.R.n[mCands0(M.sk,mn[1])[0]]||mn[1])+'". Probá con la esquina.');if(!C.length)throw new Error('No encontré la calle "'+mn[1]+'".');if(tipo){/* 02/01/2027 (Daniel): si escribió "Av." o "Bv.", primero las calles que son avenida o bulevar (Av. Carrasco = Eudoro Carrasco, no Omar Carrasco) */const es=k=>String(M.R.n[k]||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().startsWith(tipo);C.sort((x,y)=>(es(y)?1:0)-(es(x)?1:0))}
    const C2=C.slice(0,4),dentro=k=>{const P=M.R.a[k];return P&&P.length&&P[0][0]<=nro&&P[P.length-1][0]>=nro};for(const k of [...C2.filter(dentro),...C2.filter(k=>!dentro(k)).sort((x,y)=>{const dd=k=>{const P=M.R.a[k];if(!P||!P.length)return 1e9;return Math.min(Math.abs(P[0][0]-nro),Math.abs(P[P.length-1][0]-nro))};return dd(x)-dd(y)})]){const P=M.R.a[k];if(!P||!P.length)continue;let lo=null,hi=null;for(const p of P){if(p[0]<=nro)lo=p;if(p[0]>=nro&&!hi)hi=p}
      let la,ln;if(lo&&hi&&hi[0]!==lo[0]){const f=(nro-lo[0])/(hi[0]-lo[0]);la=lo[1]+(hi[1]-lo[1])*f;ln=lo[2]+(hi[2]-lo[2])*f}else{const p=lo||hi;if(Math.abs(p[0]-nro)>400)continue;la=p[1];ln=p[2]}
      return {i:mCerca(M,la/1e5,ln/1e5),txt:M.R.n[k]+' '+nro}}
    throw new Error('No encontré la altura '+nro+' de "'+mn[1]+'". Probá con la esquina.')}
  const tq=q.split(' ').filter(x=>x.length>1&&!['de','del','la','el','los','las'].includes(x));const P=M.R.p.filter(p=>{const nn=' '+mNorm(p[0])+' ';return tq.length&&tq.every(x=>nn.includes(' '+x+' '))}).sort((x,y)=>x[0].length-y[0].length);if(P.length)return {i:mCerca(M,P[0][1]/1e5,P[0][2]/1e5),txt:P[0][0]};
  const S=mCands(M.sk,q);if(S.length){const L=M.R.s[S[0]];return {i:L[Math.floor(L.length/2)],txt:M.R.n[S[0]]+' (a mitad de la calle)'}}
  throw new Error('No encontré "'+t+'". Escribí calle y número, o la esquina ("Francia y Gaboto").')}
function mRuta(M,s,t){const n=M.n,D=new Float64Array(n).fill(Infinity),H=[];D[s]=0;H.push([0,s]);
  const up=i=>{while(i>0){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},dn=i=>{for(;;){const l=2*i+1,r=l+1;let m=i;if(l<H.length&&H[l][0]<H[m][0])m=l;if(r<H.length&&H[r][0]<H[m][0])m=r;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m}};
  while(H.length){const [d,u]=H[0];const last=H.pop();if(H.length){H[0]=last;dn(0)}if(u===t)return d;if(d>D[u])continue;
    for(let k=M.off[u];k<M.off[u+1];k++){const v=M.to[k],nd=d+M.w[k];if(nd<D[v]){D[v]=nd;H.push([nd,v]);up(H.length-1)}}}
  return Infinity}
async function mKm(o,d){const M=await mapaCargar(),A=mGeo(M,o),B=mGeo(M,d);const m=mRuta(M,A.i,B.i);if(!isFinite(m))throw new Error('No encontré un camino entre esas dos direcciones.');return {km:m/1000,de:A.txt,a:B.txt}}
/* Ruta con recorrido, para dibujar el mapa */
function mRutaP(M,s,t){const n=M.n,D=new Float64Array(n).fill(Infinity),P=new Int32Array(n).fill(-1),H=[];D[s]=0;H.push([0,s]);
  const up=i=>{while(i>0){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},dn=i=>{for(;;){const l=2*i+1,r=l+1;let m=i;if(l<H.length&&H[l][0]<H[m][0])m=l;if(r<H.length&&H[r][0]<H[m][0])m=r;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m}};
  while(H.length){const [d,u]=H[0];const last=H.pop();if(H.length){H[0]=last;dn(0)}if(u===t)break;if(d>D[u])continue;
    for(let k=M.off[u];k<M.off[u+1];k++){const v=M.to[k],nd=d+M.w[k];if(nd<D[v]){D[v]=nd;P[v]=u;H.push([nd,v]);up(H.length-1)}}}
  if(!isFinite(D[t]))return null;const path=[];for(let v=t;v!==-1;v=P[v])path.push(v);return {d:D[t],path:path.reverse()}}
async function mKmP(o,d){const M=await mapaCargar(),A=mGeo(M,o),B=mGeo(M,d);const r=mRutaP(M,A.i,B.i);if(!r)throw new Error('No encontré un camino entre esas dos direcciones.');return {km:r.d/1000,de:A.txt,a:B.txt,path:r.path,M}}
function mDibujar(cv,M,path){const ctx=cv.getContext('2d'),W=cv.width=cv.clientWidth*2,H=cv.height=cv.clientHeight*2;
  let la0=1e9,la1=-1e9,lo0=1e9,lo1=-1e9;for(const i of path){la0=Math.min(la0,M.lat[i]);la1=Math.max(la1,M.lat[i]);lo0=Math.min(lo0,M.lon[i]);lo1=Math.max(lo1,M.lon[i])}
  const cl=0.84,pad=Math.max(80,(la1-la0)*0.15,(lo1-lo0)*cl*0.15);la0-=pad;la1+=pad;lo0-=pad/cl;lo1+=pad/cl;
  const sx=W/((lo1-lo0)*cl),sy=H/(la1-la0),sc=Math.min(sx,sy),ox=(W-(lo1-lo0)*cl*sc)/2,oy=(H-(la1-la0)*sc)/2;
  const X=i=>ox+(M.lon[i]-lo0)*cl*sc,Y=i=>oy+(la1-M.lat[i])*sc,inb=i=>M.lat[i]>=la0&&M.lat[i]<=la1&&M.lon[i]>=lo0&&M.lon[i]<=lo1;
  ctx.fillStyle='#f4f1ea';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#ffffff';ctx.lineWidth=5;ctx.lineCap='round';
  const e=M.R.e;ctx.beginPath();for(let k=0;k<e.length;k+=4){const a=e[k],b=e[k+1];if(inb(a)||inb(b)){ctx.moveTo(X(a),Y(a));ctx.lineTo(X(b),Y(b))}}ctx.stroke();
  ctx.strokeStyle='#bfb7a6';ctx.lineWidth=1.6;ctx.stroke();
  ctx.strokeStyle='#1a56c8';ctx.lineWidth=9;ctx.lineJoin='round';ctx.beginPath();path.forEach((i,j)=>j?ctx.lineTo(X(i),Y(i)):ctx.moveTo(X(i),Y(i)));ctx.stroke();
  const pin=(i,c,t)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(X(i),Y(i),18,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,X(i),Y(i)+1)};
  pin(path[0],'#1e9e4a','A');pin(path[path.length-1],'#d63a3a','B')}
