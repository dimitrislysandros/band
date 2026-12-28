import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettings,
} from 'src/app/interfaces/site-settings';
import { SiteSettingsService } from 'src/app/services/site-settings.service';

@Component({
  selector: 'app-navbar-left',
  templateUrl: './navbar-left.component.html',
  styleUrls: ['./navbar-left.component.scss']
})
export class NavbarLeftComponent implements OnInit, OnDestroy {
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
