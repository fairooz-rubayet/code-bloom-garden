export class UI {
  constructor({ onBloomAgain, onToggleRotate, onResetCamera, onTogglePause, initialAutoRotate = true }) {
    this.onBloomAgain = onBloomAgain;
    this.onToggleRotate = onToggleRotate;
    this.onResetCamera = onResetCamera;
    this.onTogglePause = onTogglePause;

    this.statusText = document.getElementById('status-text');
    this.statusValue = document.getElementById('status-value');

    this.btnBloom = document.getElementById('btn-bloom');
    this.btnRotate = document.getElementById('btn-rotate');
    this.btnReset = document.getElementById('btn-reset');
    this.btnPause = document.getElementById('btn-pause');
    this.pauseLabel = document.getElementById('pause-label');
    this.pauseIcon = document.getElementById('pause-icon');

    this.autoRotate = !!initialAutoRotate;
    this.paused = false;

    this._bind();
    this._syncRotateButton();
    this._syncPauseButton();
  }

  _bind() {
    this.btnBloom.addEventListener('click', () => {
      // If paused, unpause when replaying so the bloom is visible
      if (this.paused) {
        this.paused = false;
        this._syncPauseButton();
        this.onTogglePause(false);
      }
      this.onBloomAgain();
      this._pulseButton(this.btnBloom);
    });

    this.btnRotate.addEventListener('click', () => {
      this.autoRotate = !this.autoRotate;
      this._syncRotateButton();
      this.onToggleRotate(this.autoRotate);
    });

    this.btnReset.addEventListener('click', () => {
      this.onResetCamera();
      this._pulseButton(this.btnReset);
    });

    this.btnPause.addEventListener('click', () => {
      this.paused = !this.paused;
      this._syncPauseButton();
      this.onTogglePause(this.paused);
    });
  }

  _syncRotateButton() {
    this.btnRotate.setAttribute('aria-pressed', String(this.autoRotate));
    this.btnRotate.title = this.autoRotate ? 'Turn off automatic rotation' : 'Turn on automatic rotation';
  }

  _syncPauseButton() {
    this.btnPause.setAttribute('aria-pressed', String(this.paused));
    this.pauseLabel.textContent = this.paused ? 'RESUME' : 'PAUSE';
    this.pauseIcon.innerHTML = this.paused ? '&#9654;' : '&#10074;&#10074;';
    this.btnPause.title = this.paused ? 'Resume the animation' : 'Pause the animation';
  }

  _pulseButton(btn) {
    btn.style.transform = 'translateY(1px)';
    setTimeout(() => { btn.style.transform = ''; }, 120);
  }

  setStatus(status) {
    // status: 'BLOOMING' | 'IN FULL BLOOM'
    this.statusText.textContent = status;
    if (status === 'IN FULL BLOOM') {
      this.statusValue.classList.add('bloomed');
    } else {
      this.statusValue.classList.remove('bloomed');
    }
  }
}
