/* Sparar sidorna i webbläsaren så att övningarna går att använda utan nät. Själva sparningen sköts av sw.js. */
(()=>{'use strict';
let ready=false;
const paint=()=>{for(const el of document.querySelectorAll('[data-offline]')){el.hidden=!ready;el.textContent=ready?'Övningarna är sparade i den här webbläsaren och fungerar även utan nät.':'';}};
window.StudyOffline={paint};
if(!('serviceWorker' in navigator))return;
navigator.serviceWorker.register(new URL('sw.js',document.currentScript.src)).catch(()=>{});
navigator.serviceWorker.ready.then(()=>{ready=true;paint();});
})();
