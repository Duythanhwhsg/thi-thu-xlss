{
const N=40, DUR=45*60*1000, KEY="xlss-exam-v1";
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let S=null, tick=null;
$("bankN").textContent=BANK.length;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}};
const clear=()=>{try{localStorage.removeItem(KEY)}catch(e){}};
const old=load();
if(old&&!old.done&&old.end>Date.now()) $("resume").classList.remove("hide");
function newExam(){
const pick=shuffle(BANK.map((_,i)=>i)).slice(0,N);
S={qs:pick.map(i=>({b:i,ord:shuffle([0,1,2,3])})),ans:Array(N).fill(-1),fl:Array(N).fill(false),cur:0,end:Date.now()+DUR,done:false};
save();startExam();
}
function startExam(){
show("exam");$("clock").classList.remove("hide");$("prog").classList.remove("hide");
renderQ();clearInterval(tick);tick=setInterval(updClock,500);updClock();
}
function show(id){for(const s of ["start","exam","result"])$(s).classList.toggle("hide",s!==id);window.scrollTo(0,0)}
function updClock(){
const left=Math.max(0,S.end-Date.now()),m=Math.floor(left/60000),s=Math.floor(left%60000/1000);
$("clock").textContent=String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");
$("clock").classList.toggle("warn",left<5*60000);
if(left<=0)finish();
}
function renderQ(){
const i=S.cur,q=S.qs[i],b=BANK[q.b];
$("qpos").textContent="Câu "+(i+1)+" / "+N;
$("qtopic").textContent=b[0];
$("qtext").textContent=b[1];
$("opts").innerHTML=q.ord.map((o,k)=>`<button class="opt${S.ans[i]===o?" on":""}" data-o="${o}"><b>${"ABCD"[k]}</b><span>${esc(b[2][o])}</span></button>`).join("");
$("prev").disabled=i===0;
$("next").textContent=i===N-1?"Xem phiếu / Nộp":"Câu sau →";
$("flag").textContent=S.fl[i]?"Bỏ đánh dấu":"Đánh dấu xem lại";
renderCells();
}
function renderCells(){
$("cells").innerHTML=S.qs.map((_,i)=>`<button data-i="${i}" class="${S.ans[i]>=0?"done":""}${i===S.cur?" cur":""}${S.fl[i]?" fl":""}" aria-label="Câu ${i+1}">${i+1}</button>`).join("");
const n=S.ans.filter(a=>a>=0).length;$("answered").textContent=n;$("bar").style.width=(n/N*100)+"%";
}
function go(i){S.cur=Math.max(0,Math.min(N-1,i));save();renderQ();if(innerWidth<860)$("qtext").scrollIntoView({block:"center"})}
function askSubmit(){
const blank=S.ans.filter(a=>a<0).length,fl=S.fl.filter(Boolean).length;
$("mtext").textContent=(blank?`Bạn còn ${blank} câu chưa trả lời. `:"Bạn đã trả lời đủ 40 câu. ")+(fl?`Có ${fl} câu đang đánh dấu xem lại. `:"")+"Nộp bài thì không sửa được nữa.";
$("modal").classList.add("show");$("mno").focus();
}
function finish(){
if(!S||S.done)return;
clearInterval(tick);S.done=true;S.used=Math.min(DUR,DUR-(S.end-Date.now()));save();
$("modal").classList.remove("show");$("clock").classList.add("hide");$("prog").classList.add("hide");
const ok=S.qs.map((q,i)=>S.ans[i]===0);const c=ok.filter(Boolean).length;
$("score").textContent=(c/N*10).toFixed(2).replace(/\.?0+$/,"").replace(".",",");
const mins=Math.round(S.used/60000),blank=S.ans.filter(a=>a<0).length;
$("summary").textContent=`Đúng ${c}/${N} câu · sai ${N-c-blank} · bỏ trống ${blank} · dùng khoảng ${mins} phút.`+(c>=32?" Rất tốt, giữ phong độ!":c>=20?" Ổn, xem lại các câu sai bên dưới.":" Cần ôn thêm, xem kỹ phần giải thích bên dưới.");
$("rcells").innerHTML=ok.map((v,i)=>`<button data-r="${i}" class="${v?"r-ok":"r-bad"}">${i+1}</button>`).join("");
$("review").innerHTML=S.qs.map((q,i)=>{const b=BANK[q.b],a=S.ans[i];
return `<div class="rv" id="rv${i}" data-ok="${ok[i]?1:0}"><span class="tag ${ok[i]?"ok":"bad"}">Câu ${i+1} · ${ok[i]?"Đúng":a<0?"Bỏ trống":"Sai"}</span> <span class="legend">· ${esc(b[0])}</span><div class="qt">${esc(b[1])}</div>${q.ord.map((o,k)=>`<div class="ro${o===0?" c":a===o?" w":""}">${"ABCD"[k]}. ${esc(b[2][o])}${o===0?" ✓ đáp án đúng":a===o?" ✗ bạn chọn":""}</div>`).join("")}<div class="ex">Giải thích: ${esc(b[3])}</div></div>`}).join("");
renderAnalysis(ok);
show("result");
}
function renderAnalysis(ok){
const T={};
S.qs.forEach((q,i)=>{const t=BANK[q.b][0];(T[t]=T[t]||{n:0,c:0,w:[]}).n++;if(ok[i])T[t].c++;else T[t].w.push(i)});
const rows=Object.entries(T).map(([t,v])=>({t,...v,p:v.c/v.n})).sort((a,b)=>a.p-b.p||b.w.length-a.w.length);
const col=p=>p<0.5?"var(--bad)":p<0.8?"#d98a00":"var(--ok)";
$("topicRows").innerHTML=rows.map(r=>`<div class="tr"><span class="nm">${esc(r.t)}</span><div class="meter"><i style="width:${Math.max(4,r.p*100)}%;background:${col(r.p)}"></i></div><span class="pc">${r.c}/${r.n}</span>${r.w.length?`<div class="wq">Câu sai/bỏ trống: ${r.w.map(i=>`<button data-r="${i}">Câu ${i+1}</button>`).join("")}</div>`:""}</div>`).join("");
const weak=rows.filter(r=>r.w.length);
$("anaTitle").textContent=weak.length?`Cần ôn ${weak.length} chủ đề`:"Không sai câu nào, quá tốt!";
$("weakNotes").innerHTML=weak.length?`<h3 style="margin:22px 0 0">Kiến thức cần ôn (ưu tiên từ trên xuống)</h3>`+weak.map(r=>{
const lv=r.p<0.5?["Ôn kỹ","var(--bad)"]:r.p<0.8?["Ôn lại","#d98a00"]:["Xem nhanh","var(--ok)"];
const ex=r.w.map(i=>BANK[S.qs[i].b][3]);
return `<div class="note"><h3>${esc(r.t)}<span class="lvl" style="background:${lv[1]}">${lv[0]}</span></h3><ul>${(NOTES[r.t]||[]).map(x=>`<li>${esc(x)}</li>`).join("")}</ul><p class="ex" style="margin-bottom:0"><b>Từ các câu bạn làm sai:</b> ${ex.map(esc).join(" ")}</p></div>`}).join(""):"";
}
$("topicRows").onclick=e=>{const b=e.target.closest("button[data-r]");if(!b)return;setF("all");$("rv"+b.dataset.r).scrollIntoView({behavior:"smooth",block:"start"})};
$("go").onclick=newExam;
$("resume").onclick=()=>{S=old;startExam()};
$("again").onclick=()=>{clear();newExam()};
$("toTop").onclick=()=>window.scrollTo(0,0);
$("prev").onclick=()=>go(S.cur-1);
$("next").onclick=()=>S.cur===N-1?askSubmit():go(S.cur+1);
$("flag").onclick=()=>{S.fl[S.cur]=!S.fl[S.cur];save();renderQ()};
$("submit").onclick=askSubmit;
$("mno").onclick=()=>$("modal").classList.remove("show");
$("myes").onclick=finish;
$("opts").onclick=e=>{const b=e.target.closest(".opt");if(!b)return;const o=+b.dataset.o;S.ans[S.cur]=S.ans[S.cur]===o?-1:o;save();renderQ()};
$("cells").onclick=e=>{const b=e.target.closest("button");if(b)go(+b.dataset.i)};
$("rcells").onclick=e=>{const b=e.target.closest("button");if(!b)return;const el=$("rv"+b.dataset.r);if(el.classList.contains("hide"))setF("all");el.scrollIntoView({behavior:"smooth",block:"start"})};
function setF(f){for(const b of $("filters").children)b.classList.toggle("on",b.dataset.f===f);
for(const r of $("review").children)r.classList.toggle("hide",f==="ok"?r.dataset.ok!=="1":f==="bad"?r.dataset.ok!=="0":false)}
$("filters").onclick=e=>{const b=e.target.closest("button");if(b)setF(b.dataset.f)};
document.addEventListener("keydown",e=>{
if($("exam").classList.contains("hide")||$("modal").classList.contains("show"))return;
if(e.key==="ArrowRight")go(S.cur+1);else if(e.key==="ArrowLeft")go(S.cur-1);
else{const k="abcd".indexOf(e.key.toLowerCase());if(k>=0){const o=S.qs[S.cur].ord[k];S.ans[S.cur]=o;save();renderQ()}}
});
}
