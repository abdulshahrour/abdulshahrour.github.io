(() => {
  for (const film of document.querySelectorAll('[data-film]')) {
    const video = film.querySelector('video')
    const row = film.querySelector('.chapters')
    const buttons = [...row.querySelectorAll('button')]
    const status = film.querySelector('.track')
    const outline = film.querySelector('details')
    if (!video.play || !buttons.length) continue

    let pending = null
    let current = null
    let request = 0

    function display(button, refresh = false) {
      if (current !== button) {
        if (current) current.removeAttribute('aria-current')
        current = button
        current.setAttribute('aria-current', 'true')
      } else if (!refresh) return
      if (status.textContent !== current.dataset.note) status.textContent = current.dataset.note
    }

    function sync() {
      if (pending || video.error) return
      let active = buttons[0]
      for (const button of buttons) {
        if (Number(button.dataset.start) > video.currentTime) break
        active = button
      }
      display(active)
    }

    function seek() {
      if (!pending || video.readyState < 1) return
      try {
        video.currentTime = Number(pending.dataset.start)
        pending = null
      } catch {
        // Some WebKit versions expose metadata before they allow seeking.
        if (video.readyState >= 3) {
          pending = null
          current?.removeAttribute('aria-current')
          current = null
          status.textContent = 'Use the video timeline or open the MP4 to skip ahead.'
          outline.hidden = false
        }
      }
    }

    function unavailable() {
      request++
      pending = null
      row.hidden = true
      outline.hidden = false
      status.textContent = 'Video unavailable here. Try Open MP4 or read the chapter descriptions.'
    }

    for (const button of buttons) {
      button.addEventListener('click', () => {
        if (video.getBoundingClientRect().top < 0) video.scrollIntoView({block:'nearest'})
        const id = ++request
        pending = button
        display(button, true)
        seek()
        // Keep play() inside the gesture even when Safari delays metadata.
        const started = video.play()
        if (started) started.catch(error => {
          if (id !== request || error.name === 'AbortError') return
          if (video.error || error.name === 'NotSupportedError') unavailable()
          else status.textContent = 'Press Play on the video to start this chapter.'
        })
      })
    }
    video.addEventListener('loadedmetadata', seek)
    video.addEventListener('canplay', seek)
    video.addEventListener('playing', () => {
      if (current && !video.error) display(current, true)
    })
    for (const event of ['timeupdate', 'seeked', 'ended']) video.addEventListener(event, sync)
    video.addEventListener('error', unavailable)
    status.hidden = false
    if (video.error) unavailable()
    else {
      outline.hidden = true
      row.hidden = false
      sync()
    }
  }
})()
