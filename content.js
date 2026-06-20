(() => {
  let tooltip = null;
  let hoverTimer = null;
  let currentWord = '';
  let settings = { mode: 'doubleclick', enabled: true };

  // Load settings from storage
  chrome.storage.sync.get({ mode: 'doubleclick', enabled: true }, (data) => {
    settings = data;
  });

  // Listen for settings changes from popup
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.mode) settings.mode = changes.mode.newValue;
    if (changes.enabled) settings.enabled = changes.enabled.newValue;
    if (!settings.enabled) removeTooltip();
  });

  // --- Tooltip creation ---
  function createTooltip(x, y) {
    removeTooltip();
    tooltip = document.createElement('div');
    tooltip.id = 'wd-tooltip';
    tooltip.innerHTML = `
      <div class="wd-header">
        <span class="wd-word"></span>
        <span class="wd-pos"></span>
        <button class="wd-close" title="Close">✕</button>
      </div>
      <div class="wd-body">
        <div class="wd-loading">
          <div class="wd-spinner"></div>
          <span>Looking up...</span>
        </div>
      </div>`;
    document.body.appendChild(tooltip);

    // Position tooltip near the word
    const tw = tooltip.offsetWidth || 280;
    const th = tooltip.offsetHeight || 120;
    let left = x + 10;
    let top = y + 18;
    if (left + tw > window.innerWidth - 16) left = x - tw - 10;
    if (top + th > window.innerHeight + window.scrollY - 16) top = y - th - 10;
    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';

    tooltip.querySelector('.wd-close').addEventListener('click', removeTooltip);
    return tooltip;
  }

  function removeTooltip() {
    if (tooltip) { tooltip.remove(); tooltip = null; }
  }

  function populateTooltip(data, word) {
    if (!tooltip) return;
    const header = tooltip.querySelector('.wd-header');
    const body = tooltip.querySelector('.wd-body');

    if (!data || data.length === 0) {
      header.querySelector('.wd-word').textContent = word;
      body.innerHTML = `<p class="wd-error">No definition found for "<strong>${word}</strong>".</p>`;
      return;
    }

    const entry = data[0];
    const meaning = entry.meanings?.[0];
    const def = meaning?.definitions?.[0];
    const phonetic = entry.phonetics?.find(p => p.text)?.text || '';
    const audio = entry.phonetics?.find(p => p.audio)?.audio || '';

    header.querySelector('.wd-word').textContent = entry.word;
    if (meaning?.partOfSpeech) {
      header.querySelector('.wd-pos').textContent = meaning.partOfSpeech;
    }

    let html = '';
    if (def?.definition) {
      html += `<p class="wd-definition">${def.definition}</p>`;
    }
    if (def?.example) {
      html += `<p class="wd-example">"${def.example}"</p>`;
    }
    if (phonetic || audio) {
      html += `<div class="wd-phonetic">`;
      if (audio) {
        html += `<button class="wd-play" title="Play pronunciation">🔊</button>`;
      }
      if (phonetic) {
        html += `<span class="wd-ipa">${phonetic}</span>`;
      }
      html += `</div>`;
    }

    body.innerHTML = html;

    if (audio) {
      const playBtn = body.querySelector('.wd-play');
      const audioEl = new Audio(audio);
      playBtn?.addEventListener('click', () => audioEl.play());
    }
  }

  async function fetchDefinition(word) {
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  function getWordFromEvent(e) {
    // Get word from selection (double-click) or pointer position (hover)
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      return selection.toString().trim().replace(/[^a-zA-Z'-]/g, '');
    }
    // Fallback: try to get word at caret from element text
    const el = e.target;
    if (!el || el === document.body || el === document.documentElement) return '';
    const text = el.innerText || el.textContent || '';
    if (!text) return '';
    // Find the word at approximate position by checking selection
    return '';
  }

  async function handleWord(word, x, y) {
    if (!word || word.length < 2 || word === currentWord) return;
    currentWord = word;
    createTooltip(x, y);
    if (tooltip) tooltip.querySelector('.wd-word').textContent = word;
    const data = await fetchDefinition(word);
    populateTooltip(data, word);
  }

  // --- Double-click handler ---
  document.addEventListener('dblclick', async (e) => {
    if (!settings.enabled || settings.mode !== 'doubleclick') return;
    if (e.target.closest('#wd-tooltip')) return;
    const selection = window.getSelection();
    const word = selection?.toString().trim().replace(/[^a-zA-Z'-]/g, '');
    if (!word || word.length < 2) return;
    await handleWord(word, e.pageX, e.pageY);
  });

  // --- Hover handler ---
  document.addEventListener('mouseover', (e) => {
    if (!settings.enabled || settings.mode !== 'hover') return;
    if (e.target.closest('#wd-tooltip')) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(async () => {
      const selection = window.getSelection();
      // Highlight word under cursor using caretRangeFromPoint
      let word = '';
      if (document.caretRangeFromPoint) {
        const range = document.caretRangeFromPoint(e.clientX, e.clientY);
        if (range) {
          range.expand('word');
          word = range.toString().trim().replace(/[^a-zA-Z'-]/g, '');
        }
      }
      if (!word || word.length < 2) return;
      await handleWord(word, e.pageX, e.pageY);
    }, 900);
  });

  document.addEventListener('mouseout', (e) => {
    if (!settings.enabled || settings.mode !== 'hover') return;
    clearTimeout(hoverTimer);
  });

  // Close tooltip on outside click
  document.addEventListener('mousedown', (e) => {
    if (tooltip && !tooltip.contains(e.target)) {
      removeTooltip();
      currentWord = '';
    }
  });

  // Close on scroll
  document.addEventListener('scroll', () => {
    removeTooltip();
    currentWord = '';
  }, { passive: true });
})();
