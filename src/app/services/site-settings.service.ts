import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettings,
} from '../interfaces/site-settings';
import { FirestoreService } from './firestore.service';

@Injectable({
  providedIn: 'root',
})
export class SiteSettingsService {
  private readonly settingsSubject = new BehaviorSubject<SiteSettings>({
    ...DEFAULT_SITE_SETTINGS,
  });
  readonly settings$: Observable<SiteSettings> =
    this.settingsSubject.asObservable();

  private loadedFromFirestore = false;
  private initialized = false;

  private readonly loadedSubject = new BehaviorSubject<boolean>(false);
  readonly loaded$: Observable<boolean> = this.loadedSubject.asObservable();

  constructor(private firestoreService: FirestoreService) {
    this.applyTheme(DEFAULT_SITE_SETTINGS);
    this.init();
  }

  get currentSettings(): SiteSettings {
    return this.settingsSubject.getValue();
  }

  init(): void {
    if (this.initialized) {
      return;
    }
    this.initialized = true;

    this.firestoreService.getSiteSettings().subscribe({
      next: (remote) => {
        const merged = this.mergeWithDefaults(remote);
        this.settingsSubject.next(merged);
        this.applyTheme(merged);
        this.loadedFromFirestore = true;
        this.loadedSubject.next(true);
      },
      error: (err) => {
        console.warn('Failed to load site settings from Firestore, using defaults.', err);
        if (!this.loadedFromFirestore) {
          this.loadedSubject.next(true);
        }
      },
    });
  }

  applyTheme(settings: SiteSettings): void {
    const root = document.documentElement.style;
    const merged = this.mergeWithDefaults(settings);

    root.setProperty('--red-main', merged.primaryColor);
    root.setProperty('--purple-main', merged.primaryColor);
    root.setProperty('--primary-color', merged.primaryColor);
    root.setProperty('--accent-hover', merged.accentHoverColor);
    root.setProperty('--text-color', merged.textColor);
    root.setProperty('--black-main', merged.backgroundColor);
    root.setProperty(
      '--bg-gradient-top',
      this.hexToRgba(merged.gradientTopColor, merged.gradientTopOpacity)
    );
    root.setProperty(
      '--bg-image-url',
      merged.backgroundImageUrl.trim()
        ? `url("${merged.backgroundImageUrl.trim().replace(/"/g, '%22')}")`
        : 'none'
    );
    root.setProperty('--bg-overlay-opacity', String(merged.overlayOpacity));

    if (merged.pageTitle.trim()) {
      document.title = merged.pageTitle.trim();
    }
  }

  previewSettings(settings: SiteSettings): void {
    this.applyTheme(settings);
  }

  async saveSettings(settings: SiteSettings): Promise<void> {
    const normalized: SiteSettings = {
      ...this.mergeWithDefaults(settings),
      videoUrl: settings.videoUrl.trim(),
      brandLogoUrl: settings.brandLogoUrl.trim(),
      backgroundImageUrl: settings.backgroundImageUrl.trim(),
    };
    await this.firestoreService.saveSiteSettings(normalized);
    this.settingsSubject.next(normalized);
    this.applyTheme(normalized);
  }

  mergeWithDefaults(partial?: Partial<SiteSettings> | null): SiteSettings {
    if (!partial) {
      return { ...DEFAULT_SITE_SETTINGS };
    }
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...partial,
      gradientTopOpacity: this.clampNumber(
        partial.gradientTopOpacity,
        0,
        1,
        DEFAULT_SITE_SETTINGS.gradientTopOpacity
      ),
      overlayOpacity: this.clampNumber(
        partial.overlayOpacity,
        0,
        1,
        DEFAULT_SITE_SETTINGS.overlayOpacity
      ),
    };
  }

  normalizeVideoEmbedUrl(rawUrl: string): string {
    const input = (rawUrl || '').trim();
    if (!input) {
      return '';
    }

    const defaultParams =
      'autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&showinfo=0';

    // Bare 11-character YouTube ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
      return `https://www.youtube.com/embed/${input}?${defaultParams}`;
    }

    try {
      const parsed = new URL(input);
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

      if (host === 'youtu.be') {
        const videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0];
        if (videoId) {
          return `https://www.youtube.com/embed/${videoId}?${defaultParams}`;
        }
      }

      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
        if (parsed.pathname === '/watch') {
          const videoId = parsed.searchParams.get('v');
          if (videoId) {
            return `https://www.youtube.com/embed/${videoId}?${defaultParams}`;
          }
        }
        if (parsed.pathname.startsWith('/shorts/')) {
          const videoId = parsed.pathname.replace('/shorts/', '').split('/')[0];
          if (videoId) {
            return `https://www.youtube.com/embed/${videoId}?${defaultParams}`;
          }
        }
        if (parsed.pathname.startsWith('/embed/')) {
          return parsed.search ? input : `${input}?${defaultParams}`;
        }
      }
    } catch {
      return input;
    }

    return input;
  }

  hexToRgba(hex: string, alpha: number): string {
    const clampedAlpha = this.clampNumber(alpha, 0, 1, 1);
    const cleaned = (hex || '').trim().replace(/^#/, '');

    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
      const r = parseInt(cleaned[0] + cleaned[0], 16);
      const g = parseInt(cleaned[1] + cleaned[1], 16);
      const b = parseInt(cleaned[2] + cleaned[2], 16);
      return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
    }

    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
      const r = parseInt(cleaned.slice(0, 2), 16);
      const g = parseInt(cleaned.slice(2, 4), 16);
      const b = parseInt(cleaned.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
    }

    return hex;
  }

  private clampNumber(
    value: unknown,
    min: number,
    max: number,
    fallback: number
  ): number {
    const num = typeof value === 'number' ? value : Number(value);
    if (Number.isNaN(num)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, num));
  }
}
