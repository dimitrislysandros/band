import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { Photo } from 'src/app/interfaces/photos';
import { FirestoreService } from 'src/app/services/firestore.service';
import { SiteSettingsService } from 'src/app/services/site-settings.service';

interface YTPlayer {
  playVideo(): void;
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
  setVolume(volume: number): void;
  getVolume(): number;
  getCurrentTime(): number;
  getDuration(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  loadVideoById(options: { videoId: string; startSeconds?: number } | string): void;
  destroy(): void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onStateChange?: (event: { target: YTPlayer; data: number }) => void;
      };
    }
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

interface WindowWithYT extends Window {
  YT?: YTNamespace;
  onYouTubeIframeAPIReady?: () => void;
}

@Component({
  selector: 'app-news',
  templateUrl: './photos.component.html',
  styleUrls: ['./photos.component.scss'],
})
export class PhotosComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('ytPlayerHost') ytPlayerHost?: ElementRef<HTMLDivElement>;

  panelOpenState = false;
  photos: Photo[] = [];
  isPhoneScreen = false;

  ledMessage = '';
  ledLinkUrl = '';

  videoId: string | null = null;
  fallbackVideoUrl: SafeResourceUrl | null = null;
  volume = 100;
  isMuted = true;
  currentTime = 0;
  duration = 0;
  playerReady = false;

  private lastNormalizedVideoUrl = '';
  private settingsSub?: Subscription;
  private player?: YTPlayer;
  private progressTimer?: number;
  private viewReady = false;
  private isSeeking = false;
  private ytApiLoading = false;

  constructor(
    private fireStoreService: FirestoreService,
    private sanitizer: DomSanitizer,
    private siteSettingsService: SiteSettingsService,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    if (screen.width <= screen.height) {
      this.isPhoneScreen = true;
    }
    this.getPhotos();
    this.settingsSub = this.siteSettingsService.settings$.subscribe((settings) => {
      this.ledMessage = (settings.ledMessage || '').trim();
      this.ledLinkUrl = this.siteSettingsService.normalizeExternalUrl(
        settings.ledLinkUrl
      );

      const rawUrl = (settings.videoUrl || '').trim();
      const extractedId = this.siteSettingsService.extractYouTubeVideoId(rawUrl);

      if (extractedId) {
        const changed = extractedId !== this.videoId;
        this.videoId = extractedId;
        this.fallbackVideoUrl = null;
        this.lastNormalizedVideoUrl = rawUrl;

        if (changed && this.viewReady) {
          setTimeout(() => this.initOrUpdateYouTubePlayer());
        }
      } else {
        this.videoId = null;
        this.destroyPlayer();
        const normalized = this.siteSettingsService.normalizeVideoEmbedUrl(rawUrl);
        if (normalized !== this.lastNormalizedVideoUrl) {
          this.lastNormalizedVideoUrl = normalized;
          this.fallbackVideoUrl = normalized
            ? this.sanitizer.bypassSecurityTrustResourceUrl(normalized)
            : null;
        }
      }
    });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    if (this.videoId) {
      this.initOrUpdateYouTubePlayer();
    }
  }

  ngOnDestroy(): void {
    this.settingsSub?.unsubscribe();
    this.destroyPlayer();
  }

  getPhotos(): void {
    this.fireStoreService.getPhotos().subscribe((data) => (this.photos = data));
  }

  get progressPercent(): number {
    if (!this.duration || this.duration <= 0) {
      return 0;
    }
    return Math.min(100, Math.max(0, (this.currentTime / this.duration) * 100));
  }

  get volumeIconClass(): string {
    if (this.isMuted || this.volume <= 0) {
      return 'fa fa-volume-off';
    }
    if (this.volume < 50) {
      return 'fa fa-volume-down';
    }
    return 'fa fa-volume-up';
  }

  toggleMute(): void {
    if (!this.player) {
      return;
    }
    if (this.isMuted) {
      if (this.volume <= 0) {
        this.volume = 50;
        this.player.setVolume(this.volume);
      }
      this.player.unMute();
      this.isMuted = false;
    } else {
      this.player.mute();
      this.isMuted = true;
    }
    // Keep playback running
    this.player.playVideo();
  }

  onVolumeChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const nextVolume = Number(input.value);
    this.volume = nextVolume;
    if (!this.player) {
      return;
    }
    this.player.setVolume(nextVolume);
    if (nextVolume <= 0) {
      this.player.mute();
      this.isMuted = true;
    } else if (this.isMuted) {
      this.player.unMute();
      this.isMuted = false;
    }
  }

  onSeekStart(): void {
    this.isSeeking = true;
  }

  onSeekInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.currentTime = Number(input.value);
  }

  onSeekCommit(event: Event): void {
    const input = event.target as HTMLInputElement;
    const targetTime = Number(input.value);
    this.currentTime = targetTime;
    this.isSeeking = false;
    if (this.player) {
      this.player.seekTo(targetTime, true);
      this.player.playVideo();
    }
  }

  private initOrUpdateYouTubePlayer(): void {
    if (!this.videoId || !this.ytPlayerHost?.nativeElement) {
      return;
    }

    if (this.player) {
      this.player.loadVideoById({ videoId: this.videoId, startSeconds: 0 });
      this.currentTime = 0;
      return;
    }

    this.loadYouTubeApi(() => {
      if (!this.videoId || !this.ytPlayerHost?.nativeElement || this.player) {
        return;
      }
      const win = window as WindowWithYT;
      if (!win.YT?.Player) {
        return;
      }

      this.player = new win.YT.Player(this.ytPlayerHost.nativeElement, {
        videoId: this.videoId,
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
          disablekb: 1,
          fs: 0,
          playsinline: 1,
          loop: 1,
          playlist: this.videoId,
        },
        events: {
          onReady: (event) => {
            this.ngZone.run(() => {
              this.playerReady = true;
              event.target.mute();
              this.isMuted = true;
              event.target.setVolume(this.volume);
              this.duration = event.target.getDuration() || 0;
              event.target.playVideo();
              this.startProgressLoop();
            });
          },
          onStateChange: (event) => {
            this.ngZone.run(() => {
              const ytState = win.YT?.PlayerState;
              if (!ytState) {
                return;
              }
              if (event.data === ytState.PLAYING) {
                this.duration = event.target.getDuration() || this.duration;
                this.startProgressLoop();
              } else if (event.data === ytState.ENDED) {
                // Immediately restart to prevent suggested videos from appearing
                event.target.seekTo(0, true);
                event.target.playVideo();
              } else if (event.data === ytState.PAUSED) {
                // Keep looping cleanly without showing pause/suggested UI
                event.target.playVideo();
              }
            });
          },
        },
      });
    });
  }

  private loadYouTubeApi(callback: () => void): void {
    const win = window as WindowWithYT;
    if (win.YT?.Player) {
      callback();
      return;
    }

    const prevReady = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      this.ngZone.run(() => callback());
    };

    if (this.ytApiLoading) {
      return;
    }
    this.ytApiLoading = true;

    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }
  }

  private startProgressLoop(): void {
    if (this.progressTimer) {
      window.clearInterval(this.progressTimer);
    }
    this.progressTimer = window.setInterval(() => {
      if (!this.player || this.isSeeking) {
        return;
      }
      const duration = this.player.getDuration() || 0;
      const current = this.player.getCurrentTime() || 0;
      if (duration > 0) {
        this.duration = duration;
        // Loop just before the end so YouTube's end-screen suggestions never flash
        if (duration - current <= 0.35 && duration > 1) {
          this.player.seekTo(0, true);
          this.player.playVideo();
          this.currentTime = 0;
          return;
        }
      }
      this.currentTime = current;
    }, 200);
  }

  private destroyPlayer(): void {
    if (this.progressTimer) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = undefined;
    }
    if (this.player) {
      try {
        this.player.destroy();
      } catch {
        // Ignore teardown errors if DOM node already removed
      }
      this.player = undefined;
    }
    this.playerReady = false;
    this.currentTime = 0;
    this.duration = 0;
  }
}
