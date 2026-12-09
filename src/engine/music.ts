// Background music player for Sunny Acres (auto-starts on first user gesture, playlist-ready)

const MUSIC_MUTE_KEY = 'sunny_acres_music_muted_v1';

const TRACKS = ['/assets/audio/MorningDew.mp3'];

class MusicPlayer {
  private audio: HTMLAudioElement | null = null;
  private trackIndex = 0;
  private started = false;
  public muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUSIC_MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const el = new Audio(TRACKS[this.trackIndex]);
      el.loop = TRACKS.length === 1;
      el.volume = 0.36;
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        if (TRACKS.length > 1) {
          this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
          el.src = TRACKS[this.trackIndex];
          if (!this.muted) {
            el.play().catch(() => {});
          }
        }
      });
      this.audio = el;
    }
    return this.audio;
  }

  /** Call on any user click/interaction to start playback cleanly under browser autoplay rules */
  unlockAndPlay(): void {
    if (this.muted) return;
    const el = this.ensureAudio();
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => {
          this.started = true;
        })
        .catch(() => {});
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUSIC_MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    const el = this.ensureAudio();
    if (el) {
      if (this.muted) {
        el.pause();
      } else {
        el.play()
          .then(() => {
            this.started = true;
          })
          .catch(() => {});
      }
    }
    return this.muted;
  }

  isPlaying(): boolean {
    return Boolean(this.started && this.audio && !this.audio.paused && !this.muted);
  }
}

export const music = new MusicPlayer();
