(() => {
  const installButton = document.querySelector('#installAppBtn');
  let pendingInstallPrompt = null;

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pendingInstallPrompt = event;
    if (installButton) installButton.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    pendingInstallPrompt = null;
    if (installButton) installButton.hidden = true;
    if (typeof toast === 'function') toast('NADIE has been installed');
  });

  installButton?.addEventListener('click', async () => {
    if (!pendingInstallPrompt) {
      if (typeof toast === 'function') toast('Use your browser menu to install NADIE');
      return;
    }
    pendingInstallPrompt.prompt();
    const choice = await pendingInstallPrompt.userChoice;
    pendingInstallPrompt = null;
    installButton.hidden = true;
    if (choice.outcome === 'accepted' && typeof toast === 'function') {
      toast('NADIE is being installed');
    }
  });

  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }
})();
