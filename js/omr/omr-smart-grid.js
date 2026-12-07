// Local geometry only. No answer inference, rotation or scoring.
export async function readPixels(src,w,h){const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,w,h);const rgba=ctx.getImageData(0,0,w,h).data;const gray=new Uint8Array(w*h);for(let i=0;i<gray.length;i++)gray[i]=(rgba[4*i]*77+rgba[4*i+1]*150+rgba[4*i+2]*29)>>8;return {w,h,gray};}
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b[Math.floor(b.length/2)]};
export function components(im,rect,threshold){const {w,h,gray}=im;const x0=Math.max(0,Math.floor(Math.min(rect[0],rect[2]))),y0=Math.max(0,Math.floor(Math.min(rect[1],rect[3]))),x1=Math.min(w,Math.ceil(Math.max(rect[0],rect[2]))),y1=Math.min(h,Math.ceil(Math.max(rect[1],rect[3]))),W=x1-x0,H=y1-y0;if(W<2||H<2)return [];const seen=new Uint8Array(W*H),queue=new Int32Array(W*H),out=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(gray[(y+y0)*w+x+x0]<threshold)seen[y*W+x]=1;for(let i=0;i<seen.length;i++){if(seen[i]!==1)continue;let head=0,tail=1,l=W,r=0,t=H,b=0,sumx=0,sumy=0;queue[0]=i;seen[i]=2;while(head<tail){const j=queue[head++],x=j%W,y=(j/W)|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);sumx+=x;sumy+=y;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const k=ny*W+nx;if(seen[k]===1){seen[k]=2;queue[tail++]=k;}}}const ww=r-l+1,hh=b-t+1;if(tail>=5&&l>0&&t>0&&r<W-1&&b<H-1)out.push({x:x0+(l+r)/2,y:y0+(t+b)/2,w:ww,h:hh,fill:tail/(ww*hh),rect:[x0+l,y0+t,x0+r+1,y0+b+1]});}return out;}
const thresholds=[90,125,160,190,215,235];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function unique(a){const out=[];for(const p of a){const i=out.findIndex(q=>dist(p,q)<Math.max(2,Math.min(p.w,q.w,p.h,q.h)*.35));if(i<0)out.push(p);else if(p.w*p.h>out[i].w*out[i].h)out[i]=p;}return out;}
export function markerCandidates(im,rect){const lim=Math.min(im.w,im.h);return unique(thresholds.slice(0,4).flatMap(t=>components(im,rect,t).filter(c=>c.w>=lim*.005&&c.h>=lim*.0025&&c.w<=lim*.07&&c.h<=lim*.05&&c.w/c.h>=.55&&c.w/c.h<=8&&c.fill>=.65)));}
export function snapMarker(im,p,r=Math.max(24,Math.min(im.w,im.h)*.045)){const a=markerCandidates(im,[p[0]-r,p[1]-r,p[0]+r,p[1]+r]).map(c=>({...c,d:Math.hypot(c.x-p[0],c.y-p[1])})).sort((a,b)=>a.d-b.d);if(!a.length||a[0].d>r*.7||a[1]&&a[1].d-a[0].d<Math.max(3,a[0].w*.25))return null;return a[0];}
// Search globally, rank joint quadrilaterals rather than independent nearest marks.
export function findCorners(im,reference=null,records=null){
 const {w,h}=im,lim=Math.min(w,h),all=markerCandidates(im,[0,0,w,h]);
 const ref=reference||[[w*.04,h*.04],[w*.96,h*.04],[w*.96,h*.96],[w*.04,h*.96]];
 const ratio=(p)=>p.w/p.h, log=(x)=>Math.abs(Math.log(x));
 const lists=ref.map((p,i)=>all.filter(c=>(i===0||i===3?c.x<w*.42:c.x>w*.58)&&(i<2?c.y<h*.36:c.y>h*.64)).map(c=>{
 const m=records?.[i],patch=m?.patch;const ph=Array.isArray(patch)?patch.length:0,pw=ph&&Array.isArray(patch[0])?patch[0].length:0;
 const ar=pw&&ph?pw/ph:1.4;
 return {...c,cost:Math.hypot((c.x-p[0])/w,(c.y-p[1])/h)*2+log(ratio(c)/ar)*.12+(1-c.fill)*.3};}).sort((a,b)=>a.cost-b.cost).slice(0,10));
 if(lists.some(x=>!x.length))return lists.map(x=>x.length===1?x[0]:null);
 const ranked=[];for(const a of lists[0])for(const b of lists[1])for(const c of lists[2])for(const d of lists[3]){
 const q=[a,b,c,d],top=b.x-a.x,bottom=c.x-d.x,left=d.y-a.y,right=c.y-b.y;
 if(Math.min(top,bottom)<w*.45||Math.min(left,right)<h*.48)continue;
 if(Math.abs(a.y-b.y)>h*.12||Math.abs(c.y-d.y)>h*.12||Math.abs(a.x-d.x)>w*.12||Math.abs(b.x-c.x)>w*.12)continue;
 const widths=q.map(x=>x.w),heights=q.map(x=>x.h);if(Math.max(...widths)>Math.min(...widths)*2.4||Math.max(...heights)>Math.min(...heights)*2.4)continue;
 const area=(top+bottom)*(left+right)/4/(w*h);const shape=widths.reduce((z,x)=>z+log(x/med(widths)),0)+heights.reduce((z,x)=>z+log(x/med(heights)),0);
 const skew=(Math.abs(a.y-b.y)+Math.abs(c.y-d.y))/h+(Math.abs(a.x-d.x)+Math.abs(b.x-c.x))/w;
 const cost=q.reduce((z,x)=>z+x.cost,0)+shape*.45+skew*3+log(top/bottom)+log(left/right)-area*.7;
 ranked.push({q,cost});}
 ranked.sort((a,b)=>a.cost-b.cost);if(!ranked.length)return [null,null,null,null];
 const best=ranked[0],next=ranked.find(r=>r.q.some((p,i)=>dist(p,best.q[i])>Math.max(3,p.h*.5)));
 // Return only stable slots if competing complete hypotheses are almost tied.
 if(next&&next.cost-best.cost<.08)return best.q.map((p,i)=>dist(p,next.q[i])<=Math.max(3,p.h*.5)?p:null);
 return best.q;
}
export function markerInRegion(im,rect){const r=[Math.min(rect[0],rect[2]),Math.min(rect[1],rect[3]),Math.max(rect[0],rect[2]),Math.max(rect[1],rect[3])];const a=markerCandidates(im,r);return a.length===1?a[0]:null;}
// Fit a lattice to observations from several contrast levels. Filled bubbles are
// geometry evidence too; their darkness is never used as an answer here.
function bubbleObservations(im,rect,pitch){
 const raw=thresholds.flatMap((th,level)=>components(im,rect,th).filter(p=>p.w>=Math.max(4,pitch*.24)&&p.h>=Math.max(4,pitch*.24)&&p.w<=pitch*.98&&p.h<=pitch*.98&&p.w/p.h>.58&&p.w/p.h<1.72&&p.fill>=.12).map(p=>({...p,level})));
 const clusters=[];
 for(const p of raw){let q=clusters.find(q=>dist(p,q)<Math.max(1.8,pitch*.13));if(!q){q={x:p.x,y:p.y,items:[]};clusters.push(q)}q.items.push(p);q.x=med(q.items.map(z=>z.x));q.y=med(q.items.map(z=>z.y));}
 return clusters.map(q=>{const sizes=q.items.map(p=>(p.w+p.h)/2),size=Math.max(...sizes);const outer=q.items.filter(p=>(p.w+p.h)/2>=size*.82);return {x:med(outer.map(p=>p.x)),y:med(outer.map(p=>p.y)),size,support:new Set(q.items.map(p=>p.level)).size};});
}
function fitAxis(obs,key,n,lo,hi){
 if(n===1)return [med(obs.map(p=>p[key]))];
 const span=hi-lo,nom=span/n,vs=obs.map(p=>p[key]),hyp=[];
 // Sample the feasible pitch and origin; score occupied bins, not merely extrema.
 for(let step=0;step<=60;step++){const d=nom*(.65+step*.70/60);if(d*(n-1)>span)continue;const a0=lo,a1=hi-d*(n-1);for(let j=0;j<=24;j++){const start=a0+(a1-a0)*j/24;const bins=Array(n).fill(0);let score=0;for(const p of obs){const v=(p[key]-start)/d,k=Math.round(v),e=Math.abs(v-k);if(k>=0&&k<n&&e<.23){const z=(1-e/.23)*Math.min(2,p.support);bins[k]+=z;score+=z;}}const occupied=bins.filter(v=>v>0).length;hyp.push({start,d,score:score+occupied*2});}}
 hyp.sort((a,b)=>b.score-a.score);if(!hyp.length)return null;let {start,d}=hyp[0];
 for(let z=0;z<3;z++){const bins=Array.from({length:n},()=>[]);for(const v of vs){const k=Math.round((v-start)/d);if(k>=0&&k<n&&Math.abs(v-start-k*d)<d*.24)bins[k].push(v);}const pts=bins.flatMap((b,k)=>b.length?[[k,med(b)]]:[]);if(pts.length<Math.max(2,Math.ceil(n*.65)))return null;const mx=pts.reduce((s,p)=>s+p[0],0)/pts.length,my=pts.reduce((s,p)=>s+p[1],0)/pts.length;const nd=pts.reduce((s,p)=>s+(p[0]-mx)*(p[1]-my),0)/pts.reduce((s,p)=>s+(p[0]-mx)**2,0);if(!Number.isFinite(nd)||nd<nom*.65||nd>nom*1.38)return null;d=nd;start=my-d*mx;}
 return Array.from({length:n},(_,i)=>start+i*d);
}
// Search for circular boundary evidence near a lattice slot, including faint rings
// and solid disks. Compare inner and outer samples; reject isolated digits/lines.
function localRing(im,x,y,pitch,size){
 const {w,h,gray}=im,rad=Math.max(2,size/2),range=Math.max(1,Math.min(5,Math.round(pitch*.18))),sample=(x,y)=>{const X=Math.round(x),Y=Math.round(y);return X>=0&&X<w&&Y>=0&&Y<h?gray[Y*w+X]:255};
 let best=null;for(let oy=-range;oy<=range;oy++)for(let ox=-range;ox<=range;ox++)for(let rr=Math.max(2,Math.floor(rad*.7));rr<=Math.ceil(rad*1.25);rr++){
 const cx=x+ox,cy=y+oy;if(cx-rr<0||cy-rr<0||cx+rr>=w||cy+rr>=h)continue;
 let hits=0,sum=0;const sectors=[];for(let k=0;k<16;k++){const a=k*Math.PI/8,dx=Math.cos(a),dy=Math.sin(a),outside=(sample(cx+dx*(rr+2),cy+dy*(rr+2))+sample(cx+dx*(rr+3),cy+dy*(rr+3)))/2,inside=Math.min(sample(cx+dx*rr,cy+dy*rr),sample(cx+dx*(rr-1),cy+dy*(rr-1)));const v=outside-inside;sectors.push(v);if(v>=12)hits++;sum+=Math.max(0,Math.min(80,v));}
 if(hits<11||[0,1,2,3].some(q=>sectors.slice(q*4,q*4+4).filter(v=>v>=12).length<2))continue;const score=sum/16+hits*1.5-Math.hypot(ox,oy)*2-Math.abs(rr-rad)*2;
 if(!best||score>best.score)best={x:cx,y:cy,score};}
 return best&&best.score>=29?best:null;
}
export function findGrid(im,rect,rows,cols,kind){
 const expected=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){if(kind==='part3'&&((r===0&&c!==0)||(r===1&&(c===0||c===3))))continue;expected.push([r,c]);}
 const x0=Math.min(rect[0],rect[2]),y0=Math.min(rect[1],rect[3]),x1=Math.max(rect[0],rect[2]),y1=Math.max(rect[1],rect[3]);const pitch=Math.min((x1-x0)/cols,(y1-y0)/rows),fail=reason=>({centers:[],expected:expected.length,complete:false,reason});if(pitch<4)return fail('Vùng quá nhỏ');
 const obs=bubbleObservations(im,[x0,y0,x1,y1],pitch);if(obs.length<Math.max(2,expected.length*.4)||obs.length>expected.length*8)return fail('Không đủ ứng viên hoặc vùng chứa quá nhiều chi tiết');
 const xs=fitAxis(obs,'x',cols,x0,x1),ys=fitAxis(obs,'y',rows,y0,y1);if(!xs||!ys)return fail('Không xác định được hàng/cột');const dx=cols>1?xs[1]-xs[0]:pitch,dy=rows>1?ys[1]-ys[0]:pitch;
 const centers=[],missing=[],review=[],used=new Set();let ambiguous=0;const matched=[];
 for(const [r,c] of expected){const a=obs.map((p,i)=>({p,i,d:Math.hypot((p.x-xs[c])/dx,(p.y-ys[r])/dy)})).filter(z=>z.d<.29&&!used.has(z.i)).sort((a,b)=>a.d-b.d);if(!a.length){missing.push([r,c,xs[c],ys[r]]);continue;}if(a[1]&&a[1].d-a[0].d<.09&&dist(a[0].p,a[1].p)>pitch*.14){ambiguous++;missing.push([r,c,xs[c],ys[r]]);continue;}const {p,i}=a[0];used.add(i);matched.push({r,c,p});}
 const size=matched.length?med(matched.map(z=>z.p.size)):0;for(const {r,c,p} of matched){if(p.size<size*.55||p.size>size*1.65){ambiguous++;missing.push([r,c,xs[c],ys[r]]);continue;}centers.push([r,c,p.x,p.y]);}
 // Off-lattice marks are typically printed labels or specks. Only count extra
 // plausible bubbles in the fitted grid vicinity; never invent missing centers.
 // A second pass checks the original pixels at unassigned lattice slots.
 // Do not use an interpolated coordinate without local boundary evidence.
 if(size>0&&centers.length>=expected.length*.55){for(let i=missing.length-1;i>=0;i--){const [r,c,x,y]=missing[i];const p=localRing(im,x,y,pitch,size);if(p&&!centers.some(q=>Math.hypot(q[2]-p.x,q[3]-p.y)<pitch*.5)){centers.push([r,c,p.x,p.y]);review.push([r,c,p.x,p.y]);missing.splice(i,1);}}}
 centers.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const extra=obs.filter((p,i)=>!used.has(i)&&p.size>=size*.8&&p.size<=size*1.3&&p.support>=3&&expected.some(([r,c])=>Math.hypot((p.x-xs[c])/dx,(p.y-ys[r])/dy)<.4)&&!centers.some(q=>Math.hypot(q[2]-p.x,q[3]-p.y)<pitch*.22)).length;
 return {centers,missing,review,expected:expected.length,extra,ambiguous,complete:centers.length===expected.length&&!extra&&!ambiguous,reason:''};
}
export function snapBubble(im,p,r){const cs=unique(thresholds.flatMap(t=>components(im,[p[0]-r,p[1]-r,p[0]+r,p[1]+r],t).filter(c=>c.w>=4&&c.h>=4&&c.w<=r*1.25&&c.h<=r*1.25&&c.w/c.h>.65&&c.w/c.h<1.55&&c.fill>.12))).map(c=>({...c,d:Math.hypot(c.x-p[0],c.y-p[1])})).sort((a,b)=>a.d-b.d);return cs[0]&&cs[0].d<r*.65&&(!cs[1]||cs[1].d-cs[0].d>3)?cs[0]:null;}
// Map four ordered corresponding points; reject singular or mirrored geometry.
export function homography(src,dst){if(src.length!==4||dst.length!==4)throw Error('Cần đủ 4 mốc');const convex=p=>p.map((a,i)=>{const b=p[(i+1)%4],c=p[(i+2)%4];return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);}).every(v=>v>0);if(!convex(src)||!convex(dst))throw Error('Mốc không đúng thứ tự hoặc hình học không hợp lệ');const a=[];for(let i=0;i<4;i++){const [x,y]=src[i],[u,v]=dst[i];a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);}for(let j=0;j<8;j++){let k=j;for(let i=j+1;i<8;i++)if(Math.abs(a[i][j])>Math.abs(a[k][j]))k=i;[a[k],a[j]]=[a[j],a[k]];const d=a[j][j];if(Math.abs(d)<1e-9)throw Error('Mốc suy biến');for(let m=j;m<9;m++)a[j][m]/=d;for(let i=0;i<8;i++){if(i===j)continue;const z=a[i][j];for(let m=j;m<9;m++)a[i][m]-=z*a[j][m];}}const h=a.map(r=>r[8]);return p=>{const [x,y]=p,d=h[6]*x+h[7]*y+1;if(!Number.isFinite(d)||Math.abs(d)<1e-6)throw Error('Phép biến đổi không hợp lệ');return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d];};}
export function markerRecord(im,p){const [x,y,X,Y]=p.rect;const patch=[];for(let j=y;j<Y;j++){const row=[];for(let i=x;i<X;i++)row.push(im.gray[j*im.w+i]);patch.push(row);}return {rect:[Math.max(0,x-5),Math.max(0,y-5),Math.min(im.w,X+5),Math.min(im.h,Y+5)],point:[p.x,p.y],patch};}
export function orderedCorners(a){if(a.length!==4||a.some(p=>!p))throw Error('Cần đủ 4 mốc');const q=[...a].sort((p,q)=>p[1]-q[1]);const top=q.slice(0,2).sort((p,q)=>p[0]-q[0]),bottom=q.slice(2).sort((p,q)=>q[0]-p[0]);const p=[...top,...bottom];homography(p,p);return p;}
export function inspectAlignment(im,t){const ref=orderedCorners(t.corner_regions.map(m=>m.point)),expected=ref.map(([x,y])=>[x*im.w/t.size[0],y*im.h/t.size[1]]),markers=findCorners(im,expected,ref.map(p=>t.corner_regions.find(m=>m.point[0]===p[0]&&m.point[1]===p[1]))),count=markers.filter(Boolean).length;const partial={markers,count,points:[],outside:0};if(count!==4)return {...partial,reason:'Thiếu mốc; cần kiểm tra ảnh hoặc hướng giấy'};const dst=markers.map(m=>[m.x,m.y]);let map;try{map=homography(ref,dst)}catch(e){return {...partial,reason:e.message}}const points=[];let outside=0;for(const k of ['sbd','code','part1','part2','part3'])for(const q of t[k])for(const g of (['part2','part3'].includes(k)?q:[q]))for(const z of g){let p;try{p=map(z.slice(1))}catch(e){return {...partial,reason:e.message}}if(p[0]<0||p[1]<0||p[0]>=im.w||p[1]>=im.h)outside++;points.push(p);}const bars=(t.timing_strips||[]).flatMap(s=>s.bars||[]).filter(b=>Array.isArray(b)&&b.length>=4);let matched=0;for(const b of bars){const [x,y]=map(b);const r=Math.max(6,Math.min(im.w,im.h)*.012);const cs=markerCandidates(im,[x-r,y-r,x+r,y+r]);if(cs.some(c=>Math.hypot(c.x-x,c.y-y)<r*.55&&c.w/c.h>1.5))matched++;}return {markers,count,points,outside,timing:{matched,total:bars.length},reason:outside?'Có tâm nằm ngoài ảnh':'Đã chiếu lưới; cần đối chiếu bằng mắt, chưa xác minh hướng ảnh hoặc độ chính xác từng ô'};}
