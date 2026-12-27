// Only fixed exhibition IDs and successful sharing actions can reach MINA.
(() => {
  'use strict';
  if (window.trackOneMinute) return;
  const museum = ['wait','flow','anticipation','count','overload','stillness',
                  'memory','choice','repetition','novelty','rhythm','synchrony'];
  const pages = new Map([
    ['/1minutes/', ['index','museum',museum]],
    ['/1minutes/index.html', ['index','museum',museum]],
    ['/1minutes/breath.html', ['breath','breath',['breath']]],
    ['/1minutes/frequency.html', ['frequency','frequency',Array.from({length:6},(_,i)=>'frequency_'+i)]],
    ['/1minutes/sensory.html', ['sensory','sensory',Array.from({length:8},(_,i)=>'sensory_'+i)]],
  ]);
  window.trackOneMinute = (name, params = {}) => {
    try {
      if (location.origin !== 'https://djnaoyaman.github.io' ||
          window['ga-disable-G-L3X8XHP35G'] || typeof window.minaTrack !== 'function') return;
      const page = pages.get(location.pathname);
      if (!page) return;
      const [item_id, experience_type, ids] = page;
      if (name === 'share') {
        const {method} = params;
        if (params.item_id !== item_id || params.content_type !== 'exhibition' ||
            (method !== 'native' && method !== 'copy_link')) return;
        window.minaTrack(name, {method, content_type:'exhibition', item_id});
      } else if (name === 'experience_start' || name === 'experience_complete') {
        const {content_id} = params;
        if (params.experience_type !== experience_type || !ids.includes(content_id)) return;
        window.minaTrack(name, {experience_type, content_id});
      }
    } catch { /* The experience stays usable if analytics is unavailable. */ }
  };
})();
