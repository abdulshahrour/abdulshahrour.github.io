(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const page = document.body.dataset.page;
  if(page === 'index') {
    const legacy = {archer:'archer',forklift:'forklift',replay:'replay',takeback:'replay',about:'about',contact:'contact'};
    const redirect = () => {
      const key = location.hash.slice(1);
      if(Object.prototype.hasOwnProperty.call(legacy,key)) location.replace(legacy[key]+'.html');
    };
    const cinema=one('#cinema');
    if(cinema?.showModal){
      const player=cinema.querySelector('video');
      const [chapters,file]=cinema.querySelectorAll('a');
      for(const link of all('.film')){
        link.setAttribute('aria-haspopup','dialog');
        link.addEventListener('click',e=>{
          if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
          e.preventDefault();
          const article=link.closest('article');
          const title=article.querySelector('h3').textContent;
          one('#film-title').textContent=title;
          player.setAttribute('aria-label',title+' assembly');
          player.poster=article.id==='project-archer'?'images/lever.webp':'images/forklift.webp';
          chapters.href=link.href;
          file.href=player.src=article.id.slice(8)+'.mp4';
          cinema.showModal();
          player.play().catch(()=>{});
        });
      }
      cinema.querySelector('button').onclick=()=>cinema.close();
      cinema.addEventListener('click',e=>{
        if(e.target!==cinema)return;
        const r=cinema.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cinema.close();
      });
      function resetMovie(){
        player.pause();
        player.removeAttribute('src');
        player.load();
      }
      cinema.addEventListener('close',resetMovie);
      addEventListener('pagehide',()=>{if(cinema.open){cinema.close();resetMovie()}});
    }
    redirect();
    addEventListener('hashchange',redirect);
  }
  const copy = one('#copy');
  if(copy && navigator.clipboard) {
    copy.hidden=false;
    let timer;
    copy.onclick=async()=>{
      const a=one('.inline a');
      try {
        await navigator.clipboard.writeText(a.getAttribute('href').slice(7));
        copy.textContent='Copied ✓';
      } catch {
        const range=document.createRange();
        range.setStart(a.firstChild,0);
        range.setEnd(a.firstChild,a.getAttribute('href').length-7);
        const selection=getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent='Email selected';
      }
      clearTimeout(timer);
      timer=setTimeout(()=>copy.textContent='Copy email',2400);
    };
  }
  function switcher(group,choose) {
    const buttons=Array.from(group.querySelectorAll('button'));
    group.hidden=false;
    function show(i,focus=false) {
      i=(i+buttons.length)%buttons.length;
      buttons.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
      choose(buttons[i],i);
      if(focus)buttons[i].focus();
    }
    buttons.forEach((el,i)=>{
      el.onclick=()=>show(i);
      el.onkeydown=e=>{
        if(['ArrowLeft','ArrowRight'].includes(e.key)){
          e.preventDefault();
          show(i+(e.key==='ArrowLeft'?-1:1),true);
        }
      };
    });
    show(0);
    return show;
  }
  if(one('.stack')) {
    const stack=one('.stack'),input=one('.adjust input');
    one('.adjust').hidden=false;
    const split=()=>{
      stack.style.setProperty('--split',input.valueAsNumber/100);
      input.setAttribute('aria-valuetext',input.value+'% separated');
    };
    input.oninput=split;split();
    const select=switcher(one('.parts'),el=>{
      stack.classList.toggle('inspecting',el.dataset.piece!=='all');
      all('.stack img').forEach(img=>img.classList.toggle('active',img.classList.contains(el.dataset.piece)));
      one('#measure').textContent=el.dataset.description;
    });
    input.addEventListener('input',()=>{if(stack.classList.contains('inspecting'))select(0)});
  }
  if(one('.drive')) {
    const drive=one('.drive'), handle=one('.drive input');
    const update=()=>{
      drive.style.setProperty('--reveal',handle.value+'%');
      handle.setAttribute('aria-valuetext',handle.value+'% of the internal view visible');
    };
    handle.disabled=false;
    handle.addEventListener('input',update);
    update();
  }
  if(one('.gallery')) {
    const d=one('dialog'),pane=one('.pane'),image=one('.pane img'),mag=one('#mag');
    let index=0;
    function magnify(active) {
      pane.classList.toggle('zoom',active);
      mag.textContent=active?'Fit view':'Zoom in';
      if(active) {
        const key=image.getAttribute('src').split('/').pop().split('.')[0];
        const position={lever:.83,fins:.73,assembled:.5,cradle:.55,side:.62,exploded:.58,gearing:.62,forklift:.61};
        pane.scrollLeft=pane.scrollWidth*(position[key]||.5)-pane.clientWidth/2;
        pane.scrollTop=(pane.scrollHeight-pane.clientHeight)/2;
      }
    }
    function enlarge(){
      if(typeof d.showModal!=='function'){window.open(one('#view').src,'_blank','noopener');return}
      d.showModal();
      magnify(innerWidth<740);
    }
    const show=switcher(one('.gallery'),(b,i)=>{
      index=i;
      for(const img of [one('#view'),image]){
        img.src=b.dataset.src;
        img.alt=b.dataset.description;
        img.classList.toggle('lifted',b.dataset.src.endsWith('assembled.webp'));
      }
      one('.frame figcaption').textContent=b.dataset.description;
      one('dialog p').textContent=b.textContent+' · '+b.dataset.description;
      if(d.open)magnify(pane.classList.contains('zoom'));
    });
    image.addEventListener('load',()=>{if(d.open&&pane.classList.contains('zoom'))magnify(true)});
    one('#zoom').onclick=enlarge;
    mag.onclick=image.onclick=()=>magnify(!pane.classList.contains('zoom'));
    one('#prev').onclick=()=>show(index-1);
    one('#next').onclick=()=>show(index+1);
    one('#close').onclick=()=>d.close();
    d.onkeydown=e=>{
      if(e.target===pane && pane.classList.contains('zoom'))return;
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();
        show(index+(e.key==='ArrowRight'?1:-1));
      }
    };
  }
})();
