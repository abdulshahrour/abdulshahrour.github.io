(() => {
  const demo = document.getElementById('replay-demo');
  if (!demo) return;
  const find = query => demo.querySelector(query);
  const motion = find('#motion'), save = find('#save'), history = find('#history');
  const signal = find('#signal'), snapshot = find('#snapshot');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Four amplitude samples per second. This display never opens an audio input.
  const rate = 4, span = 180 * rate;
  let seed = 46;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function sample(t) {
    const phrase = .28 + .72 * Math.sin(t / 35) ** 2;
    const attack = .5 + .5 * Math.exp(-(t % 6) / 2);
    const level = t % 111 > 103 ? .03 : phrase * attack;
    return Math.round(2 + 56 * level * (.37 + .63 * random()));
  }
  function wave(samples) {
    let d = 'M0 60';
    for (let i = 0; i < samples.length; i++) d += 'L' + i + ' ' + (60 - samples[i]);
    for (let i = samples.length - 1; i >= 0; i--) d += 'L' + i + ' ' + (60 + samples[i]);
    return d + 'Z';
  }
  // Keep a short lookahead so translation requires no per-frame path rebuild.
  const margin = 32;
  const samples = Array.from({length: span + margin + 1}, (_, i) => sample(i));
  let offset = 0, next = samples.length, count = 0;
  let running = !reduced.matches, visible = true, frame = 0, last = 0;
  signal.setAttribute('d', wave(samples));
  function animate(now) {
    if (last) offset += Math.min(250, now - last) * rate / 1000;
    last = now;
    if (offset >= margin) {
      samples.splice(0, margin);
      for (let i = 0; i < margin; i++) samples.push(sample(next++));
      offset -= margin;
      signal.setAttribute('d', wave(samples));
    }
    signal.setAttribute('transform', 'translate(' + -offset + ' 0)');
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    motion.textContent = running ? 'Pause' : 'Play';
    if (running && visible && !document.hidden) frame = requestAnimationFrame(animate);
  }
  function select() {
    const seconds = +history.value, width = seconds * rate;
    find('#window').setAttribute('x', span - width);
    find('#window').setAttribute('width', width);
    find('#cut').setAttribute('d', 'M' + (span - width) + ' 0V120');
    find('#duration').textContent = seconds + ' s';
    history.setAttribute('aria-valuetext', seconds + ' seconds');
    save.textContent = 'Clip last ' + seconds + ' s';
  }
  function capture() {
    const seconds = +history.value, width = seconds * rate;
    const start = span - width + offset;
    const clip = samples.slice(Math.floor(start), Math.ceil(start + width) + 1);
    snapshot.setAttribute('d', wave(clip));
    snapshot.ownerSVGElement.setAttribute('viewBox', (start % 1) + ' 0 ' + width + ' 120');
    find('.snap').hidden = false;
    find('#clip-length').textContent = seconds + ' s';
    find('#receipt').textContent = 'Demo clip ' + (++count) + ' · ' + seconds + ' s';
  }
  motion.addEventListener('click', () => { running = !running; sync(); });
  history.addEventListener('input', select);
  save.addEventListener('click', capture);
  reduced.addEventListener('change', () => { if (reduced.matches) { running = false; sync(); } });
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(demo);
  }
  motion.disabled = history.disabled = save.disabled = false;
  select();
  sync();
})();
