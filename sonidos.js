/* SONIDOS v1: clic, guardado, error e ingreso (sintetizados, sin archivos). Botón 🔊 para silenciar. */
(function(){
if(window.NBSound)return;
var AC=window.AudioContext||window.webkitAudioContext,ctx=null,on=true;
try{on=localStorage.getItem('nb_snd')!=='0'}catch(e){}
function c(){if(!AC)return null;if(!ctx){try{ctx=new AC()}catch(e){return null}}if(ctx.state==='suspended'){try{ctx.resume()}catch(e){}}return ctx}
function tono(f,t0,d,tipo,v){var a=c();if(!a)return;var o=a.createOscillator(),g=a.createGain(),t=a.currentTime+t0;
 o.type=tipo||'sine';o.frequency.value=f;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v||0.12,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
 o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+0.02)}
function vib(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
var last={};
function play(n){if(!on)return;var now=Date.now();if(last[n]&&now-last[n]<(n==='click'?40:250))return;last[n]=now;
 if(n==='click'){tono(1100,0,0.035,'square',0.025)}
 else if(n==='ok'){tono(740,0,0.09,'sine',0.1)}
 else if(n==='save'){tono(660,0,0.1,'sine',0.12);tono(880,0.1,0.16,'sine',0.12);vib(25)}
 else if(n==='err'){tono(220,0,0.16,'sawtooth',0.1);tono(170,0.19,0.22,'sawtooth',0.1);vib([90,60,90])}
 else if(n==='in'){tono(523,0,0.1,'sine',0.11);tono(659,0.1,0.1,'sine',0.11);tono(784,0.2,0.2,'sine',0.11)}}
window.NBSound={play:play,set:function(v){on=!!v;try{localStorage.setItem('nb_snd',on?'1':'0')}catch(e){}paint()},get on(){return on}};
var ERR=/error|no se pudo|no pudo|falta|inv[aá]lid|incorrect|bloquead|⛔|🟠|denegad|rechaz|sin se[ñn]al|no hay|elegí|ingresá|completá|m[ií]nimo|ya existe|fall/i,
    SAV=/guardad|sellad|subid|cread|registrad|actualizad|enviad|alta|copiad|✅|💾|confirmad|habilitad/i;
function porMsg(m,err){m=String(m||'');return err||ERR.test(m)&&!SAV.test(m)?'err':(SAV.test(m)?'save':'ok')}
function wrap(){
 var ow=window.alert;window.alert=function(m){play(porMsg(m));return ow.apply(this,arguments)};
 if(typeof window.toast==='function'&&!window.toast.__s){var ot=window.toast;window.toast=function(m,e){play(porMsg(m,e));return ot.apply(this,arguments)};window.toast.__s=1}
 if(typeof window.showToast==='function'&&!window.showToast.__s){var os=window.showToast;window.showToast=function(m,t){play(porMsg(m,/err|danger|warn|red/i.test(String(t||''))));return os.apply(this,arguments)};window.showToast.__s=1}
}
function oculto(el){return !el||el.hidden||el.classList.contains('hid')||el.classList.contains('hidden')||getComputedStyle(el).display==='none'}
function observa(){
 ['le','lm'].forEach(function(id){var e=document.getElementById(id);if(!e)return;
  new MutationObserver(function(){if((e.textContent||'').trim())play('err')}).observe(e,{childList:true,characterData:true,subtree:true})});
 var l=document.getElementById('lock');if(l){var was=!oculto(l);
  new MutationObserver(function(){var now=!oculto(l);if(was&&!now)play('in');was=now}).observe(l,{attributes:true,attributeFilter:['hidden','class','style']})}}
var b=null;
function paint(){if(b)b.textContent=on?'🔊':'🔇'}
function boton(){b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Sonidos');
 b.style.cssText='position:fixed;left:6px;bottom:6px;z-index:2147483000;width:30px;height:30px;border-radius:50%;border:0;background:#0006;color:#fff;font-size:15px;line-height:30px;padding:0;opacity:.55';
 b.className='no-print';b.onclick=function(ev){ev.stopPropagation();window.NBSound.set(!on);if(on)play('ok')};
 var st=document.createElement('style');st.textContent='@media print{.no-print{display:none!important}}';document.head.appendChild(st);document.body.appendChild(b);paint()}
function init(){wrap();observa();boton();
 document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('button,a,summary,select,[onclick],.tabs *,label')&&e.target!==b)play('click')},true)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
