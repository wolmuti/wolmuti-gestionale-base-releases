(function(){
var C=window.wmDemo,b=document.querySelector('.wm-demo-btn');if(!C||!b||!window.HTMLDialogElement){if(b)b.parentNode.hidden=true;return}
var S=C.s,ix={},n=0,d,im,st,ti,ca,co,li,se,zb,zo=false,aperto=false;S.forEach(function(s,i){ix[s.k]=i});
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function bt(c,x,f){var e=el('button',c,x);e.type='button';e.addEventListener('click',f);return e}
function src(s){return C.u+s.k+'-'+C.g+'.webp'}
function lampo(){st.classList.remove('is-on');void st.offsetWidth;st.classList.add('is-on')}
function fai(){
d=el('dialog','wm-dm');d.setAttribute('aria-label',C.l.titolo);
var h=el('div','wm-dm-h');h.append(el('strong','',C.l.titolo),bt('wm-dm-x','×',function(){chiudi()}));h.lastChild.setAttribute('aria-label',C.l.chiudi);
var co1=el('div','wm-dm-b');li=el('nav','wm-dm-l');li.setAttribute('aria-label',C.l.schermate);
se=el('select','wm-dm-s');se.setAttribute('aria-label',C.l.schermate);
S.forEach(function(s,i){li.append(bt('',(i+1)+'. '+s.t,function(){vai(i)}));var o=el('option','',(i+1)+'. '+s.t);o.value=i;se.append(o)});
se.addEventListener('change',function(){vai(+se.value)});
var m=el('div','wm-dm-m'),q=el('div','wm-dm-q');st=el('div','wm-dm-st');im=el('img');im.decoding='async';st.append(im);q.append(st);
st.addEventListener('click',function(e){if(e.target===im)lampo()});
var p=el('div','wm-dm-p'),tx=el('div','wm-dm-t');ti=el('b');ca=el('p');tx.append(ti,ca);tx.setAttribute('aria-live','polite');
var na=el('div','wm-dm-n');co=el('span');na.append(bt('','← '+C.l.prima,function(){vai(n-1)}),co,bt('is-p',C.l.dopo+' →',function(){vai(n+1)}));p.append(tx,na);
zb=bt('wm-dm-g','',function(){zo=!zo;zoom()});var r=el('div','wm-dm-r');r.append(se,zb);m.append(r,q,p,el('small','',C.l.nota));co1.append(li,m);d.append(h,co1);document.body.append(d);
d.addEventListener('cancel',function(e){e.preventDefault();chiudi()});
d.addEventListener('click',function(e){if(e.target===d)chiudi()});
d.addEventListener('keydown',function(e){if(e.target===se)return;if(e.key==='ArrowRight')vai(n+1);if(e.key==='ArrowLeft')vai(n-1)});
var x0=null;q.addEventListener('touchstart',function(e){x0=e.touches.length===1&&q.scrollWidth<=q.clientWidth+2?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
q.addEventListener('touchend',function(e){if(!x0)return;var a=e.changedTouches[0].clientX-x0[0],y=e.changedTouches[0].clientY-x0[1];x0=null;if(Math.abs(a)>60&&Math.abs(a)>2*Math.abs(y))vai(a<0?n+1:n-1)},{passive:true});
}
function vai(i){n=(i+S.length)%S.length;var s=S[n];im.width=s.w;im.height=s.h;im.src=src(s);im.alt=s.t+'. '+s.c;st.style.maxWidth=s.w+'px';ti.textContent=s.t;ca.textContent=s.c;co.textContent=(n+1)+' / '+S.length;se.value=n;
Array.prototype.forEach.call(li.children,function(e,j){if(j===n){e.setAttribute('aria-current','true');if(li.scrollHeight>li.clientHeight)li.scrollTop=e.offsetTop-li.clientHeight/2}else e.removeAttribute('aria-current')});
Array.prototype.slice.call(st.querySelectorAll('button')).forEach(function(e){e.remove()});
s.s.forEach(function(z){if(z[5]&&z[5]!==C.g)return;var e=bt('wm-dm-z','',function(){vai(ix[z[4]])});e.style.cssText='left:'+z[0]+'%;top:'+z[1]+'%;width:'+z[2]+'%;height:'+z[3]+'%';e.setAttribute('aria-label',S[ix[z[4]]].t);e.title=S[ix[z[4]]].t;st.append(e)});
zoom();st.parentNode.scrollTop=0;st.parentNode.scrollLeft=0;lampo();new Image().src=src(S[(n+1)%S.length])}
function zoom(){st.style.width=zo?Math.min(S[n].w,Math.max(760,Math.round(st.parentNode.clientHeight*S[n].w/S[n].h)),1000)+'px':'';st.style.margin=zo?'0':'';zb.textContent=zo?C.l.intera:C.l.zoom}
function apri(da){if(!d)fai();if(aperto)return;aperto=true;zo=false;d.showModal();vai(0);document.documentElement.style.overflow='hidden';if(!da)history.pushState({wmDemo:1},'','#demo')}
function via(){if(!aperto)return;aperto=false;d.close();document.documentElement.style.overflow='';b.focus()}
function chiudi(){if(history.state&&history.state.wmDemo)history.back();else{via();if(location.hash==='#demo')history.replaceState(null,'',location.pathname+location.search)}}
b.addEventListener('click',function(){apri(false)});
window.addEventListener('popstate',function(){if(aperto&&location.hash!=='#demo')via();else if(!aperto&&location.hash==='#demo')apri(true)});
if(location.hash==='#demo')apri(true);
})();