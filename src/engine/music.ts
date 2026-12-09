// Background music player for Sunny Acres (switches smoothly between Menu theme and Farm playlist)

const MUSIC_MUTE_KEY = 'sunny_acres_music_muted_v1';

export type MusicScene = 'menu' | 'farm';

const SCENE_TRACKS: Record<MusicScene, string[]> = {
  menu: ['/assets/audio/menu-theme.mp3'],
  farm: ['/assets/audio/MorningDew.mp3'],
};

class MusicPlayer {
  private audio: HTMLAudioElement | null = null;
  private scene: MusicScene = 'menu';
  private trackIndex = 0;
  private unlocked = false;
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
      const tracks = SCENE_TRACKS[this.scene];
      const el = new Audio(tracks[0]);
      el.loop = tracks.length === 1;
      el.volume = 0.36;
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        const list = SCENE_TRACKS[this.scene];
        if (list.length > 1) {
          this.trackIndex = (this.trackIndex + 1) % list.length;
          el.src = list[this.trackIndex];
          if (!this.muted) {
            el.play().catch(() => {});
          }
        }
      });
      this.audio = el;
    }
    return this.audio;
  }

  /** Switch seamlessly between Menu music (menu-theme.mp3) and Farm music (MorningDew.mp3) */
  setScene(nextScene: MusicScene): void {
    if (this.scene === nextScene) return;
    this.scene = nextScene;
    this.trackIndex = 0;
    const el = this.ensureAudio();
    if (!el) return;
    const list = SCENE_TRACKS[nextScene];
    el.pause();
    el.src = list[0];
    el.loop = list.length === 1;
    el.currentTime = 0;
    if (this.unlocked && !this.muted) {
      el.play().catch(() => {});
    }
  }

  /** Call on any user click/interaction to start playback cleanly under browser autoplay rules */
  unlockAndPlay(): void {
    this.unlocked = true;
    if (this.muted) return;
    const el = this.ensureAudio();
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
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
        this.unlocked = true;
        el.play().catch(() => {});
      }
    }
    return this.muted;
  }
}

export const music = new MusicPlayer();
