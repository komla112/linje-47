(() => {
  const indicator = document.getElementById('offline-indicator');
  function updateConnection() {
    if (!indicator) return;
    if (indicator.dataset.failed==='true') return;
    if (!navigator.onLine) {
      indicator.textContent='Frakoblet. Priser og tilbud kan ha endret seg.';
      indicator.hidden=false;
    } else {
      indicator.hidden=indicator.dataset.cached!=='true';
    }
  }
  window.addEventListener('online',updateConnection);
  window.addEventListener('offline',updateConnection);
  updateConnection();

  const installer=document.getElementById('install-app');
  if (installer && !matchMedia('(display-mode: standalone)').matches) {
    let prompt;
    window.addEventListener('beforeinstallprompt',event=>{
      event.preventDefault(); prompt=event; installer.hidden=false;
    });
    window.addEventListener('appinstalled',()=>{
      prompt=null;installer.hidden=true;
    });
    installer.addEventListener('click',async()=>{
      if (!prompt) return;
      const available=prompt;
      prompt=null;
      installer.hidden=true;
      await available.prompt();
    });
  }

  if (window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(()=>{
      // Navigation and forms work when an offline worker is unavailable.
    });
  }
})();
