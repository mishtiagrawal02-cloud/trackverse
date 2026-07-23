/* Shared custom cursor — dot + trailing ring with hover/click states. */
(function(){
  const dot=document.createElement('div');dot.id='c-dot';document.body.appendChild(dot);
  const ring=document.createElement('div');ring.id='c-ring';document.body.appendChild(ring);
  let mx=0,my=0,rx=0,ry=0;
  document.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;});
  document.addEventListener('mousedown',()=>ring.classList.add('clk'));
  document.addEventListener('mouseup',()=>ring.classList.remove('clk'));
  function attachHover(el){
    el.addEventListener('mouseenter',()=>ring.classList.add('hov'));
    el.addEventListener('mouseleave',()=>ring.classList.remove('hov'));
  }
  window.attachCursorHover=attachHover;
  function refreshHoverTargets(){
    document.querySelectorAll('button,a,input,select,.ni,.chip,.row,.sc,.cal-day').forEach(attachHover);
  }
  window.refreshCursorTargets=refreshHoverTargets;
  document.addEventListener('DOMContentLoaded',refreshHoverTargets);
  (function anim(){
    dot.style.left=mx+'px';dot.style.top=my+'px';
    rx+=(mx-rx)*.13;ry+=(my-ry)*.13;
    ring.style.left=rx+'px';ring.style.top=ry+'px';
    requestAnimationFrame(anim);
  })();
})();
