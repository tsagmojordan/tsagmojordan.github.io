(function(){
  var root=document.documentElement;

  // Thème clair / sombre
  try{var t=localStorage.getItem("theme");if(t)root.setAttribute("data-theme",t);}catch(e){}
  document.getElementById("theme").addEventListener("click",function(){
    var dark=root.getAttribute("data-theme")!=="light";
    var next=dark?"light":"dark";
    root.setAttribute("data-theme",next);
    try{localStorage.setItem("theme",next);}catch(e){}
  });

  // Menu mobile
  var menu=document.getElementById("menu");
  document.getElementById("burger").addEventListener("click",function(){menu.classList.toggle("open");});
  menu.addEventListener("click",function(e){if(e.target.tagName==="A")menu.classList.remove("open");});

  // Texte animé
  var words=["architectures microservices","plateformes sécurisées","applications web & mobile","pipelines CI/CD"];
  var el=document.getElementById("typed"),w=0,c=0,del=false;
  var still=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function tick(){
    var word=words[w];
    if(still){el.textContent=word;return;}
    c+=del?-1:1;
    el.textContent=word.slice(0,c);
    var d=del?35:75;
    if(!del&&c===word.length){del=true;d=1600;}
    else if(del&&c===0){del=false;w=(w+1)%words.length;d=350;}
    setTimeout(tick,d);
  }
  tick();

  // Apparition au scroll + compteurs
  function count(n){
    var target=+n.dataset.n,s=n.dataset.s||"",i=0;
    var step=Math.max(1,Math.ceil(target/30));
    var id=setInterval(function(){i=Math.min(target,i+step);n.textContent=i+s;if(i>=target)clearInterval(id);},40);
  }
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target);}});
  },{threshold:.12});
  document.querySelectorAll(".rv").forEach(function(n){io.observe(n);});
  var io2=new IntersectionObserver(function(entries){
    entries.forEach(function(en){if(en.isIntersecting){count(en.target);io2.unobserve(en.target);}});
  },{threshold:.6});
  document.querySelectorAll("[data-n]").forEach(function(n){io2.observe(n);});

  // Filtres de projets
  var chips=document.querySelectorAll("#filters .chip");
  chips.forEach(function(ch){
    ch.addEventListener("click",function(){
      chips.forEach(function(x){x.classList.remove("on");});
      ch.classList.add("on");
      var f=ch.dataset.f;
      document.querySelectorAll("#projets .card").forEach(function(card){
        card.classList.toggle("hide",f!=="all"&&card.dataset.c!==f);
      });
    });
  });

  // Lien actif dans le menu
  var links=document.querySelectorAll("#menu a");
  var spy=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){links.forEach(function(a){a.classList.toggle("on",a.getAttribute("href")==="#"+en.target.id);});}
    });
  },{rootMargin:"-40% 0px -55% 0px"});
  document.querySelectorAll("section[id]").forEach(function(s){spy.observe(s);});

  document.getElementById("year").textContent=new Date().getFullYear();
})();

/* Galerie, onglets et visionneuse */
(function(){
  var EXT=["jpg","jpeg","png","webp","JPG","JPEG","PNG"];
  function probe(u){return new Promise(function(r){var i=new Image();i.onload=function(){r(u);};i.onerror=function(){r(null);};i.src=u;});}
  async function find(folder,n){for(var k=0;k<EXT.length;k++){var u=folder+"/"+n+"."+EXT[k];if(await probe(u))return u;}return null;}
  async function discover(folder){var out=[];for(var n=1;n<=100;n++){var u=await find(folder,n);if(!u)break;out.push(u);}return out;}
  var cache={};
  function load(folder){if(!cache[folder])cache[folder]=discover(folder);return cache[folder];}

  var lb=document.getElementById("lb"),img=document.getElementById("lb-img"),cap=document.getElementById("lb-cap");
  var set=[],idx=0,label="",miss="",caps=[];
  function render(){
    var has=!!set[idx];
    img.hidden=!has;
    if(has){img.src=set[idx];img.alt=caps[idx]||label+" "+(idx+1);cap.textContent=(caps[idx]||label+" "+(idx+1))+"  ·  "+(idx+1)+" / "+set.length;}
    else{img.removeAttribute("src");cap.textContent=miss;}
    lb.classList.toggle("single",set.length<2);
  }
  function open(urls,i,lbl,m,cp){caps=cp||[];set=urls;idx=i;label=lbl;miss=m||"";lb.hidden=false;document.body.style.overflow="hidden";render();}
  function close(){lb.hidden=true;document.body.style.overflow="";img.removeAttribute("src");}
  function step(d){if(set.length<2)return;idx=(idx+d+set.length)%set.length;render();}
  lb.addEventListener("click",function(e){
    if(e.target===lb||e.target.closest(".lb-x"))close();
    else if(e.target.closest(".prev"))step(-1);
    else if(e.target.closest(".next"))step(1);
  });
  document.addEventListener("keydown",function(e){
    if(lb.hidden)return;
    if(e.key==="Escape")close();
    if(e.key==="ArrowLeft")step(-1);
    if(e.key==="ArrowRight")step(1);
  });
  var sx=null;
  lb.addEventListener("touchstart",function(e){sx=e.touches[0].clientX;},{passive:true});
  lb.addEventListener("touchend",function(e){
    if(sx===null)return;
    var dx=e.changedTouches[0].clientX-sx;
    if(Math.abs(dx)>50)step(dx<0?1:-1);
    sx=null;
  });

  var capCache={};
  function loadCaps(key){
    if(!capCache[key]){
      capCache[key]=fetch("images/"+key+"/captions.txt",{cache:"no-store"})
        .then(function(r){if(!r.ok)throw 0;return r.text();})
        .then(function(t){
          var out=[];
          t.replace(/^\uFEFF/,"").split(/\r?\n/).forEach(function(l){
            l=l.trim();
            if(!l||l.charAt(0)==="#")return;
            var k=l.indexOf(":");
            if(k<1)return;
            var n=parseInt(l.slice(0,k),10);
            if(n>0)out[n-1]=l.slice(k+1).trim();
          });
          return out;
        })
        .catch(function(){return (window.CAPTIONS&&window.CAPTIONS[key])||[];});
    }
    return capCache[key];
  }
  function capsFor(key,urls){
    return loadCaps(key).then(function(c){
      return urls.map(function(u,i){return c[i]||(key==="terrain"?"Sur le terrain · photo "+(i+1):"Certificat "+(i+1));});
    });
  }
  function fill(id,folder,lbl,emptyMsg){
    var box=document.getElementById(id);
    load(folder).then(function(urls){return capsFor(id.replace("gal-",""),urls).then(function(cp){
      if(!urls.length){box.innerHTML='<div class="empty">'+emptyMsg+'</div>';return;}
      var step=260+14;
      var avail=document.querySelector("#galerie .wrap").clientWidth||900;
      var reps=Math.max(1,Math.ceil((avail/step+1)/urls.length));
      var group=[];
      for(var r=0;r<reps;r++)urls.forEach(function(u,i){group.push([u,i]);});
      var track=document.createElement("div");
      track.className="track";
      for(var copy=0;copy<2;copy++)group.forEach(function(g){
        var u=g[0],i=g[1];
        var b=document.createElement("button");
        b.type="button";
        b.setAttribute("aria-label",cp[i]);
        if(copy){b.setAttribute("aria-hidden","true");b.tabIndex=-1;}
        var im=document.createElement("img");
        im.src=u;im.alt=copy?"":cp[i];
        b.appendChild(im);
        var sp=document.createElement("span");sp.className="cap";sp.textContent=cp[i];b.appendChild(sp);
        b.addEventListener("click",function(){open(urls,i,lbl,"",cp);});
        track.appendChild(b);
      });
      var w=group.length*step;
      track.style.setProperty("--w",w+"px");
      track.style.animationDuration=Math.max(12,w/45)+"s";
      box.appendChild(track);
    });});
  }
  fill("gal-certifications","images/certifications","Certificat","Ajoutez vos certificats dans <code>images/certifications/</code> en les nommant 1.jpg, 2.jpg, 3.jpg…");
  fill("gal-terrain","images/terrain","Photo","Ajoutez vos photos dans <code>images/terrain/</code> en les nommant 1.jpg, 2.jpg, 3.jpg…");

  var tabs=document.querySelectorAll("#gtabs .chip");
  tabs.forEach(function(c){
    c.addEventListener("click",function(){
      tabs.forEach(function(x){x.classList.toggle("on",x===c);});
      document.querySelectorAll(".gal").forEach(function(g){g.hidden=g.id!=="gal-"+c.dataset.g;});
    });
  });

  document.querySelectorAll(".card.cert").forEach(function(card){
    function go(){
      var n=+card.dataset.cert;
      load("images/certifications").then(function(urls){
        if(urls[n-1])capsFor("certifications",urls).then(function(cp){open(urls,n-1,"Certificat","",cp);});
        else open([],0,"Certificat","Certificat introuvable : ajoutez le fichier "+n+".jpg dans images/certifications/");
      });
    }
    card.addEventListener("click",function(e){if(e.target.closest("a"))return;go();});
    card.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();go();}});
  });
})();



/* Effets tech : barre de progression, réseau animé, photo de profil */
(function(){
  var bar=document.getElementById("bar");
  addEventListener("scroll",function(){var h=document.documentElement.scrollHeight-innerHeight;bar.style.width=(h>0?scrollY/h*100:0)+"%";},{passive:true});

  var cv=document.getElementById("net");
  if(cv){
    var ctx=cv.getContext("2d"),hero=cv.parentElement,pts=[],W=0,H=0,dpr=Math.min(devicePixelRatio||1,2);
    var still=matchMedia("(prefers-reduced-motion: reduce)").matches;
    var size=function(){
      W=hero.clientWidth;H=hero.clientHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
      var n=Math.min(70,Math.round(W*H/15000));pts=[];
      for(var i=0;i<n;i++)pts.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35});
    };
    var draw=function(){
      if(!still&&hero.getBoundingClientRect().bottom<0){requestAnimationFrame(draw);return;}
      ctx.clearRect(0,0,W,H);
      var c=getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()||"#22d3ee";
      ctx.fillStyle=c;ctx.strokeStyle=c;
      for(var i=0;i<pts.length;i++){
        var p=pts[i];
        if(!still){p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;}
        ctx.globalAlpha=.7;ctx.beginPath();ctx.arc(p.x,p.y,1.6,0,6.283);ctx.fill();
        for(var k=i+1;k<pts.length;k++){
          var q=pts[k],dx=p.x-q.x,dy=p.y-q.y,d=Math.sqrt(dx*dx+dy*dy);
          if(d<130){ctx.globalAlpha=(1-d/130)*.35;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
        }
      }
      if(!still)requestAnimationFrame(draw);
    };
    size();draw();
    addEventListener("resize",function(){size();if(still)draw();});
  }

  // Photo de profil : images/profile.jpg (ou .jpeg, .png, .webp), sinon le logo JT reste affiché
  (async function(){
    var box=document.getElementById("photo"),im=document.getElementById("photo-img");
    if(!im)return;
    var ex=["jpg","jpeg","png","webp","JPG","JPEG","PNG"],c=[];
    ex.forEach(function(e){c.push("images/profile."+e);});
    ex.forEach(function(e){c.push("images/profile/profile."+e);c.push("images/profile/1."+e);});
    for(var i=0;i<c.length;i++){
      var u=c[i];
      var ok=await new Promise(function(r){var t=new Image();t.onload=function(){r(true);};t.onerror=function(){r(false);};t.src=u;});
      if(ok){im.src=u;im.hidden=false;box.classList.add("has");return;}
    }
  })();
})();
