import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettings,
} from './interfaces/site-settings';
import { SiteSettingsService } from './services/site-settings.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'band';
  settings: SiteSettings = { ...DEFAULT_SITE_SETTINGS };
  private sub?: Subscription;

  constructor(private siteSettingsService: SiteSettingsService) {}

  ngOnInit(): void {
    this.sub = this.siteSettingsService.settings$.subscribe((settings) => {
      this.settings = settings;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}
