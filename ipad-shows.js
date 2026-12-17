/* iPad shows: each iPad in the Pencil section plays a few real screens of one area. Each screen
   drifts slowly in toward its key moment (its focus point and zoom are on the picture as data-fx,
   data-fy, data-z, with data-mfx/data-mfy/data-mz for the closer phone crop), holds long enough to read,
   then cross-fades to the next. Plays only while on screen; a tap on a dot jumps there and stops
   that one. Reduced motion: no drift, and nothing moves until a dot is tapped. */
(()=>{
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches, phone=matchMedia("(max-width:640px)");
  const HOLD=7200; /* 1.6 s fade in, about 5.6 s with the key moment readable */
  document.querySelectorAll(".screen[data-show]").forEach(box=>{
    /* a framing that only reads on a wide screen (data-wide-only) sits out on a phone */
    const all=[...box.querySelectorAll("picture")];
    all.forEach(p=>{if(phone.matches&&p.hasAttribute("data-wide-only"))p.style.display="none"});
    const shots=all.filter(p=>p.style.display!=="none");
    /* where each screen drifts to: its focus pulled toward the centre, never past the edge */
    const aim=()=>shots.forEach(p=>{
      const z=+((phone.matches&&p.dataset.mz)||p.dataset.z)||1.2, fx=+(phone.matches?p.dataset.mfx:p.dataset.fx)||.5, fy=+(phone.matches?p.dataset.mfy:p.dataset.fy)||.5;
      const lim=50*(1-1/z), c=v=>Math.max(-lim,Math.min(lim,v));
      p.style.setProperty("--z",z); p.style.setProperty("--tx",c((.5-fx)*100)+"%"); p.style.setProperty("--ty",c((.5-fy)*100)+"%");
    });
    /* a screen that arrives late fades up instead of popping in */
    shots.forEach(p=>{const i=p.querySelector("img"),ok=()=>i.classList.add("ok"); if(i.complete&&i.naturalWidth)ok(); else i.addEventListener("load",ok,{once:true})});
    aim(); phone.addEventListener?.("change",aim); box.classList.add("live");
    let dots=null;
    if(shots.length>1){
      dots=document.createElement("div"); dots.className="showdots";
      shots.forEach((_,k)=>{const b=document.createElement("button");b.type="button";b.setAttribute("aria-label",`Screen ${k+1} of ${shots.length}`);b.onclick=()=>{stop();held=true;show(k)};dots.appendChild(b)});
      box.appendChild(dots);
    }
    let cur=-1,timer=null,held=false,seen=false;
    const ready=img=>img.complete&&img.naturalWidth?Promise.resolve():(img.decode?img.decode().catch(()=>{}):Promise.resolve());
    const show=async k=>{
      const inc=shots[k], out=cur>=0&&cur!==k?shots[cur]:null;
      await ready(inc.querySelector("img"));
      /* the incoming screen starts from its unzoomed frame and fades in OVER the outgoing one, which
         stays solid underneath until it is covered: no dip to the background between them */
      inc.classList.remove("in","drift","now"); inc.style.zIndex=2; void inc.offsetWidth;
      inc.classList.add(cur<0?"now":"in"); if(!still) inc.classList.add("drift");
      if(out){out.style.zIndex=1; const o=out;
        setTimeout(()=>{if(shots[cur]!==o){o.classList.remove("in","drift","now");o.style.zIndex=""}},1700);}
      shots.forEach(p=>{if(p!==inc&&p!==out){p.classList.remove("in","drift","now");p.style.zIndex=""}});
      cur=k; if(dots)[...dots.children].forEach((d,j)=>d.setAttribute("aria-current",j===k?"true":"false"));
    };
    const tick=()=>show((cur+1)%shots.length);
    const play=()=>{if(timer||held)return; if(cur<0)show(0); if(!still&&shots.length>1)timer=setInterval(tick,HOLD)};
    const stop=()=>{clearInterval(timer);timer=null};
    shots.forEach((p,j)=>{if(j)p.querySelector("img").loading="lazy"});
    /* the first screen shows at once, before it is in view, so nothing fades in from blank */
    shots[0].classList.add("now"); shots[0].style.zIndex=2;
    if(still){show(0);return}
    new IntersectionObserver(es=>es.forEach(e=>{
      if(e.isIntersecting){if(!seen){seen=true;shots.forEach(p=>{const i=p.querySelector("img");i.loading="eager"})} play()} else stop();
    }),{threshold:.35}).observe(box);
  });
})();
