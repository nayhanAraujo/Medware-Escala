// Instalação como app (PWA): registra o service worker, captura o prompt
// de instalação do Android/Chrome e orienta no iPhone (Safari).
(() => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  const button = document.getElementById('installApp');
  if (!button || standalone) return;

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    button.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    button.hidden = true;
  });

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIos) button.hidden = false;

  button.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice.catch(() => null);
      if (choice && choice.outcome === 'accepted') button.hidden = true;
      deferredPrompt = null;
      return;
    }
    if (isIos && window.MedwareDialogos) {
      await window.MedwareDialogos.avisar({
        titulo: 'Instalar no iPhone',
        mensagem:
          'Toque em Compartilhar na barra do Safari e depois em ' +
          '“Adicionar à Tela de Início”. O Medware Escala passa a abrir ' +
          'como app, com ícone próprio.',
      });
    }
  });
})();
