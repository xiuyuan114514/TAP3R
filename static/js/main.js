// TAP3R project page: scene selectors, update-rule tabs, math rendering.
document.addEventListener('DOMContentLoaded', () => {
  // KaTeX (auto-render): $...$ inline, $$...$$ display
  const renderMath = () => {
    if (window.renderMathInElement) {
      renderMathInElement(document.body, {
        delimiters: [{left: '$$', right: '$$', display: true}, {left: '$', right: '$', display: false}],
        throwOnError: false,
      });
    } else { setTimeout(renderMath, 100); }
  };
  renderMath();

  // scene selectors: <div class="scene-tabs" data-target="<video id>" data-src=".../{scene}.mp4" [data-rates=".../{scene}.json"]>
  document.querySelectorAll('.scene-tabs').forEach(group => {
    const video = document.getElementById(group.dataset.target);
    group.querySelectorAll('.scene-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        group.querySelectorAll('.scene-tab').forEach(t => t.classList.remove('is-active'));
        tab.classList.add('is-active');
        const scene = tab.dataset.scene;
        video.src = group.dataset.src.replace('{scene}', scene);
        video.load();
        video.play().catch(() => {});
        // captions tied to a tab: <p class="caption" data-for="..."> next to the group's video; tabs without data-caption show "default"
        const key = tab.dataset.caption || 'default';
        group.parentNode.querySelectorAll('.caption[data-for]').forEach(c => { c.style.display = c.dataset.for === key ? '' : 'none'; });
        if (group.dataset.rates) {
          document.dispatchEvent(new CustomEvent('rates-scene', {detail: {url: group.dataset.rates.replace('{scene}', scene), video}}));
        }
      });
    });
  });

  // update-rule tabs
  document.querySelectorAll('.rule-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.rule-tab').forEach(t => t.classList.toggle('is-active', t === tab));
      document.querySelectorAll('.rule-panel').forEach(p => p.classList.toggle('is-active', p.dataset.k === tab.dataset.k));
    });
  });
});
