// Local geometry only. No answer inference, rotation or scoring.
export async function readPixels(src,w,h){const im=typeof src==='string'?new Image():src;if(typeof src==='string'){im.src=src;await im.decode();}const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,w,h);const rgba=ctx.getImageData(0,0,w,h).data;const gray=new Uint8Array(w*h);for(let i=0;i<gray.length;i++)gray[i]=(rgba[4*i]*77+rgba[4*i+1]*150+rgba[4*i+2]*29)>>8;return {w,h,gray};}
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
// Fit the printed outline, not the centroid of the student's ink. Use one
// common radius per region and symmetric radial evidence at each slot.
const rays=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)]);
function ringFit(im,x,y,pitch,radius=null,range=null,relaxed=false){
 const {w,h,gray}=im;const sample=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y;if(X<0||Y<0||X+1>=w||Y+1>=h)return 255;const i=Y*w+X;return (1-v)*((1-u)*gray[i]+u*gray[i+1])+v*((1-u)*gray[i+w]+u*gray[i+w+1]);};
 const step=.75,R=range??Math.min(5,pitch*.17),lo=radius?radius*.80:pitch*.20,hi=radius?radius*1.20:pitch*.43;let best=null;
 for(let oy=-R;oy<=R+.001;oy+=step)for(let ox=-R;ox<=R+.001;ox+=step)for(let rr=Math.max(2,lo);rr<=hi;rr+=.65){
 const cx=x+ox,cy=y+oy;if(cx-rr-3<0||cy-rr-3<0||cx+rr+3>=w||cy+rr+3>=h)continue;
 const vals=rays.map(([dx,dy])=>{const at=d=>sample(cx+dx*d,cy+dy*d);return (at(rr+2)+at(rr+3))/2-Math.min(at(rr-.65),at(rr),at(rr+.65));});
 const hits=vals.filter(v=>v>=7).length,opp=vals.slice(0,12).filter((v,i)=>v>=7&&vals[i+12]>=7).length;
 if(hits<(relaxed?14:17)||opp<(relaxed?4:6)||[0,1,2,3].some(q=>vals.slice(q*6,q*6+6).filter(v=>v>=7).length<(relaxed?2:3)))continue;
 const cap=vals.map(v=>Math.max(-12,Math.min(36,v)));const score=cap.reduce((a,b)=>a+b,0)/24+hits*.7+opp*.7-Math.hypot(ox,oy)*1.8-(radius?Math.abs(rr-radius)*2:0);
 if(!best||score>best.score)best={x:cx,y:cy,radius:rr,score,hits};
 }return best&&best.score>=(relaxed?18:23)?best:null;
}
export function findGrid(im,rect,rows,cols,kind){
 const expected=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){if(kind==='part3'&&((r===0&&c!==0)||(r===1&&(c===0||c===3))))continue;expected.push([r,c]);}
 const x0=Math.min(rect[0],rect[2]),y0=Math.min(rect[1],rect[3]),x1=Math.max(rect[0],rect[2]),y1=Math.max(rect[1],rect[3]);const pitch=Math.min((x1-x0)/cols,(y1-y0)/rows),fail=reason=>({centers:[],expected:expected.length,complete:false,reason});if(pitch<4)return fail('Vùng quá nhỏ');
 const raw=bubbleObservations(im,[x0,y0,x1,y1],pitch);if(raw.length>expected.length*8)return fail('Vùng chứa quá nhiều chi tiết');
 const obs=raw.flatMap(p=>{const q=ringFit(im,p.x,p.y,pitch,null,Math.min(2.5,pitch*.10));return q?[{...p,...q}]:[]});
 if(obs.length<Math.max(2,expected.length*.4))return fail('Không đủ đường viền ô tròn');
 const xs=fitAxis(obs,'x',cols,x0,x1),ys=fitAxis(obs,'y',rows,y0,y1);if(!xs||!ys)return fail('Không xác định được hàng/cột');const dx=cols>1?xs[1]-xs[0]:pitch,dy=rows>1?ys[1]-ys[0]:pitch,step=Math.min(dx,dy),radius=med(obs.map(p=>p.radius));
 const centers=[],missing=[],review=[];
 for(const [r,c] of expected){const x=xs[c],y=ys[r],p=ringFit(im,x,y,step,radius,Math.min(5,step*.20))||ringFit(im,x,y,step,radius,Math.min(2,step*.08),true);if(!p||centers.some(q=>Math.hypot(q[2]-p.x,q[3]-p.y)<step*.55)){missing.push([r,c,x,y]);continue;}centers.push([r,c,p.x,p.y]);if(p.hits<21||Math.hypot(p.x-x,p.y-y)>step*.12)review.push([r,c,p.x,p.y]);}
 // Reject evidence of an additional genuine row or column inside the selection.
 let extra=0;const outside=(x,y)=>x-radius>=x0&&x+radius<=x1&&y-radius>=y0&&y+radius<=y1;for(const y of [ys[0]-dy,ys.at(-1)+dy]){const n=xs.filter(x=>outside(x,y)&&ringFit(im,x,y,step,radius,2)).length;if(n>=Math.max(1,Math.ceil(cols*.6)))extra+=n;}for(const x of [xs[0]-dx,xs.at(-1)+dx]){const n=ys.filter(y=>outside(x,y)&&ringFit(im,x,y,step,radius,2)).length;if(n>=Math.max(1,Math.ceil(rows*.6)))extra+=n;}
 return {centers,missing,review,expected:expected.length,extra,ambiguous:0,complete:centers.length===expected.length&&!extra,reason:extra?'Phát hiện hàng/cột ô tô ngoài lưới':''};
}
export function snapBubble(im,p,r){return ringFit(im,p[0],p[1],r*1.5,null,Math.min(5,r*.5));}
// Map four ordered corresponding points; reject singular or mirrored geometry.
export function homography(src,dst){if(src.length!==4||dst.length!==4)throw Error('Cần đủ 4 mốc');const convex=p=>p.map((a,i)=>{const b=p[(i+1)%4],c=p[(i+2)%4];return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);}).every(v=>v>0);if(!convex(src)||!convex(dst))throw Error('Mốc không đúng thứ tự hoặc hình học không hợp lệ');const a=[];for(let i=0;i<4;i++){const [x,y]=src[i],[u,v]=dst[i];a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);}for(let j=0;j<8;j++){let k=j;for(let i=j+1;i<8;i++)if(Math.abs(a[i][j])>Math.abs(a[k][j]))k=i;[a[k],a[j]]=[a[j],a[k]];const d=a[j][j];if(Math.abs(d)<1e-9)throw Error('Mốc suy biến');for(let m=j;m<9;m++)a[j][m]/=d;for(let i=0;i<8;i++){if(i===j)continue;const z=a[i][j];for(let m=j;m<9;m++)a[i][m]-=z*a[j][m];}}const h=a.map(r=>r[8]);return p=>{const [x,y]=p,d=h[6]*x+h[7]*y+1;if(!Number.isFinite(d)||Math.abs(d)<1e-6)throw Error('Phép biến đổi không hợp lệ');return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d];};}
export function markerRecord(im,p){const [x,y,X,Y]=p.rect;const patch=[];for(let j=y;j<Y;j++){const row=[];for(let i=x;i<X;i++)row.push(im.gray[j*im.w+i]);patch.push(row);}return {rect:[Math.max(0,x-5),Math.max(0,y-5),Math.min(im.w,X+5),Math.min(im.h,Y+5)],point:[p.x,p.y],patch};}
export function orderedCorners(a){if(a.length!==4||a.some(p=>!p))throw Error('Cần đủ 4 mốc');const q=[...a].sort((p,q)=>p[1]-q[1]);const top=q.slice(0,2).sort((p,q)=>p[0]-q[0]),bottom=q.slice(2).sort((p,q)=>q[0]-p[0]);const p=[...top,...bottom];homography(p,p);return p;}
export function inspectAlignment(im,t){const ref=orderedCorners(t.corner_regions.map(m=>m.point)),expected=ref.map(([x,y])=>[x*im.w/t.size[0],y*im.h/t.size[1]]),markers=findCorners(im,expected,ref.map(p=>t.corner_regions.find(m=>m.point[0]===p[0]&&m.point[1]===p[1]))),count=markers.filter(Boolean).length;const partial={markers,count,points:[],outside:0};if(count!==4)return {...partial,reason:'Thiếu mốc; cần kiểm tra ảnh hoặc hướng giấy'};const dst=markers.map(m=>[m.x,m.y]);let map;try{map=homography(ref,dst)}catch(e){return {...partial,reason:e.message}}const points=[];let outside=0;for(const k of ['sbd','code','part1','part2','part3'])for(const q of t[k])for(const g of (['part2','part3'].includes(k)?q:[q]))for(const z of g){let p;try{p=map(z.slice(1))}catch(e){return {...partial,reason:e.message}}if(p[0]<0||p[1]<0||p[0]>=im.w||p[1]>=im.h)outside++;points.push(p);}const bars=(t.timing_strips||[]).flatMap(s=>s.bars||[]).filter(b=>Array.isArray(b)&&b.length>=4);let matched=0;for(const b of bars){const [x,y]=map(b);const r=Math.max(6,Math.min(im.w,im.h)*.012);const cs=markerCandidates(im,[x-r,y-r,x+r,y+r]);if(cs.some(c=>Math.hypot(c.x-x,c.y-y)<r*.55&&c.w/c.h>1.5))matched++;}return {markers,count,points,outside,timing:{matched,total:bars.length},reason:outside?'Có tâm nằm ngoài ảnh':'Đã chiếu lưới; cần đối chiếu bằng mắt, chưa xác minh hướng ảnh hoặc độ chính xác từng ô'};}

// Diagnostic-only readout. Geometry functions above remain unchanged.
// The original orientation is preserved; four markers do not prove orientation.
export function trialRead(im,t,alignment){
 const sections=['sbd','code','part1','part2','part3'];
 const groups=[];for(const k of sections)for(const [qi,q] of t[k].entries())for(const [gi,g] of (k==='part2'||k==='part3'?q:[q]).entries())groups.push({k,qi,gi,g});
 const total=groups.reduce((n,g)=>n+g.g.length,0);if(total>2000)throw Error('Nhận dạng thử giới hạn 2.000 ô');
 if(alignment.count!==4||alignment.outside||alignment.points.length!==total)return {available:false,reason:'Chưa đủ căn cứ căn chỉnh. Không suy đoán dữ liệu.',items:[],marks:[]};
 const points=alignment.points,marks=[],items=[];let cursor=0;
 // Estimate background locally; sample only the interior, not the printed ring.
 // Use a capped continuous contrast measure rather than a single global threshold.
 const sample=(p,pitch)=>{const [x,y]=p,r=Math.max(1.5,Math.min(12,pitch*.26));if(!Number.isFinite(pitch)||pitch<5||x-pitch*.49<0||y-pitch*.49<0||x+pitch*.49>=im.w||y+pitch*.49>=im.h)return {invalid:true,ink:0,contrast:0};let core=[],bg=[];for(let yy=Math.ceil(y-pitch*.49);yy<=y+pitch*.49;yy++)for(let xx=Math.ceil(x-pitch*.49);xx<=x+pitch*.49;xx++){const d=(xx-x)**2+(yy-y)**2,v=im.gray[yy*im.w+xx];if(d<=r*r)core.push(v);else if(d>=(pitch*.40)**2&&d<=(pitch*.49)**2)bg.push(v);}if(!core.length||!bg.length)return {invalid:true,ink:0,contrast:0};bg.sort((a,b)=>a-b);const paper=Math.max(80,bg[Math.floor(bg.length*.85)]);const darkness=core.map(v=>Math.max(0,(paper-v)/paper));return {soft:darkness.filter(v=>v>=.14).length/core.length,ink:darkness.filter(v=>v>=.27).length/core.length,contrast:darkness.reduce((a,b)=>a+b,0)/core.length};};
 for(const {k,qi,gi,g} of groups){const vals=[];for(const z of g){const i=cursor++,p=points[i];let pitch=Infinity;for(let j=0;j<points.length;j++)if(j!==i)pitch=Math.min(pitch,Math.hypot(p[0]-points[j][0],p[1]-points[j][1]));const m=sample(p,pitch);vals.push({label:z[0],...m,index:i,point:p,pitch,score:.65*m.ink+.35*m.contrast});}
 const ranked=[...vals].sort((a,b)=>b.score-a.score),best=ranked[0],second=ranked[1]?.score||0;let status='review',value='?',kind='weak';const baseline=ranked.length>=4?ranked[Math.floor(ranked.length*.65)].score:0;const lead=(best?.score||0)-baseline;
 if(vals.length&&!vals.some(x=>x.invalid)){if(best.score<.075&&best.contrast<.10){status='blank';value='—';kind='blank'}else if(second>=.18&&second>=best.score*.65){kind='multiple'}else if(best.score>=.31&&lead>=.19&&best.score-second>=.16&&second<=best.score*.58){status='read';value=best.label;kind='read';}else {const softRank=[...vals].sort((a,b)=>b.contrast-a.contrast),runner=softRank[1];if(softRank[0]===best&&best.soft>=.72&&best.contrast>=.16&&best.contrast-(runner?.contrast||0)>=.12&&(runner?.contrast||0)<=best.contrast*.45&&second<.12){status='read';value=best.label;kind='faint-read';}}}else kind='geometry';
 for(const a of vals)marks.push({...a,status:status==='read'&&a===best?'read':status==='review'?'review':status==='blank'?'blank':'other'});
 const valid=vals.filter(a=>Number.isFinite(a.pitch));let bounds=null;if(valid.length){const pad=Math.max(3,Math.min(...valid.map(a=>a.pitch))*.38);bounds=[Math.min(...valid.map(a=>a.point[0]))-pad,Math.min(...valid.map(a=>a.point[1]))-pad,Math.max(...valid.map(a=>a.point[0]))+pad,Math.max(...valid.map(a=>a.point[1]))+pad];}
 items.push({k,qi,gi,value,status,kind,bounds,ink:best?.ink??0,second});}
 const forPart=k=>items.filter(a=>a.k===k);const digit=k=>forPart(k).map(a=>a.status==='read'?a.value:'?').join('');const part1=forPart('part1').map(a=>a.value);const part2=t.part2.map((_,i)=>forPart('part2').filter(a=>a.qi===i).map(a=>a.value).join(' '));const part3=t.part3.map((_,i)=>{const a=forPart('part3').filter(a=>a.qi===i);if(a.every(x=>x.status==='blank'))return '—';let end=a.length;while(end&&a[end-1].status==='blank')end--;const v=a.slice(0,end).map(x=>x.status==='read'?x.value:'?').join('');return /^-?\d+(?:,\d+)?$/.test(v)?v:v+' [kiểm dò]';});
 return {available:true,sbd:digit('sbd'),code:digit('code'),part1,part2,part3,items,marks,review:items.filter(x=>x.status==='review').length,blank:items.filter(x=>x.status==='blank').length,reason:'Kết quả thử theo độ đậm, chưa xác nhận hướng ảnh hoặc độ chính xác. Không dùng để tính điểm.'};
}
