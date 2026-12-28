import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { DEFAULT_SITE_SETTINGS } from 'src/app/interfaces/site-settings';
import { SiteSettingsService } from 'src/app/services/site-settings.service';

@Component({
  selector: 'app-footer-right',
  templateUrl: './footer-right.component.html',
  styleUrls: ['./footer-right.component.scss']
})
export class FooterRightComponent implements OnInit, OnDestroy {
  urls = {
    spotify: DEFAULT_SITE_SETTINGS.spotifyUrl,
    youtube: DEFAULT_SITE_SETTINGS.youtubeUrl,
    apple: DEFAULT_SITE_SETTINGS.appleUrl,
    instagram: DEFAULT_SITE_SETTINGS.instagramUrl,
    itunes: DEFAULT_SITE_SETTINGS.appleUrl,
    deezer: DEFAULT_SITE_SETTINGS.deezerUrl,
    soundcloud: 'https://soundcloud.com/user-191606160',
    bandcamp: DEFAULT_SITE_SETTINGS.bandcampUrl,
  };

  private sub?: Subscription;

  constructor(private siteSettingsService: SiteSettingsService) {}

  ngOnInit(): void {
    this.sub = this.siteSettingsService.settings$.subscribe((settings) => {
      this.urls = {
        ...this.urls,
        spotify: settings.spotifyUrl,
        youtube: settings.youtubeUrl,
        apple: settings.appleUrl,
        instagram: settings.instagramUrl,
        deezer: settings.deezerUrl,
        bandcamp: settings.bandcampUrl,
      };
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}
