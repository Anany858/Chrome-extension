document.addEventListener('DOMContentLoaded', () => {
  const modeRadios = document.querySelectorAll('input[name="mode"]');
  const enabledToggle = document.getElementById('enabled-toggle');
  const labels = { doubleclick: document.getElementById('lbl-dblclick'), hover: document.getElementById('lbl-hover') };

  function updateLabels(mode) {
    Object.entries(labels).forEach(([k, el]) => {
      el.classList.toggle('selected', k === mode);
    });
  }

  // Load saved settings
  chrome.storage.sync.get({ mode: 'doubleclick', enabled: true }, (data) => {
    modeRadios.forEach(r => { if (r.value === data.mode) r.checked = true; });
    enabledToggle.checked = data.enabled;
    updateLabels(data.mode);
  });

  // Save mode
  modeRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      const mode = radio.value;
      chrome.storage.sync.set({ mode });
      updateLabels(mode);
    });
  });

  // Save enabled
  enabledToggle.addEventListener('change', () => {
    chrome.storage.sync.set({ enabled: enabledToggle.checked });
  });
});
