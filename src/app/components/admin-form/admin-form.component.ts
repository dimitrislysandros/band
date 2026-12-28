import { HttpClient } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { Gig } from 'src/app/interfaces/event';
import { Photo } from 'src/app/interfaces/photos';
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettings,
} from 'src/app/interfaces/site-settings';
import { FirestoreService } from 'src/app/services/firestore.service';
import { SiteSettingsService } from 'src/app/services/site-settings.service';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-admin-form',
  templateUrl: './admin-form.component.html',
  styleUrls: ['./admin-form.component.scss'],
})
export class AdminFormComponent implements OnInit, OnDestroy {
  gigs: Gig[] = [];
  photos: Photo[] = [];
  siteSettings: SiteSettings = { ...DEFAULT_SITE_SETTINGS };
  savedSettings: SiteSettings = { ...DEFAULT_SITE_SETTINGS };
  savingSettings = false;
  settingsMessage = '';
  settingsMessageType: 'success' | 'error' | '' = '';
  previewVideoEmbedUrl = '';
  previewVideoSafeUrl: SafeResourceUrl | null = null;
  private hasUnsavedChanges = false;
  private subs = new Subscription();

  newGig: Gig = {
    id: crypto.subtle.generateKey.toString(),
    city: '',
    openningBand: '',
    date: '',
    time: '',
    venue: '',
    bookUrl: '',
    mapUrl: '',
  };

  constructor(
    private fireStoreService: FirestoreService,
    private siteSettingsService: SiteSettingsService,
    private sanitizer: DomSanitizer,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.getEverything();
    this.subs.add(
      this.siteSettingsService.settings$.subscribe((settings) => {
        this.savedSettings = { ...settings };
        if (!this.hasUnsavedChanges) {
          this.siteSettings = { ...settings };
          this.updateVideoPreview();
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    // Restore the saved theme if the user leaves without saving
    this.siteSettingsService.applyTheme(this.savedSettings);
  }

  getEverything() {
    this.subs.add(
      this.fireStoreService.getGigs().subscribe((data) => (this.gigs = data))
    );
    this.subs.add(
      this.fireStoreService.getPhotos().subscribe((data) => (this.photos = data))
    );
  }

  onSettingsChange(): void {
    this.hasUnsavedChanges = true;
    this.settingsMessage = '';
    this.settingsMessageType = '';
    this.siteSettingsService.previewSettings(this.siteSettings);
    this.updateVideoPreview();
  }

  updateVideoPreview(): void {
    const normalized = this.siteSettingsService.normalizeVideoEmbedUrl(
      this.siteSettings.videoUrl
    );
    if (normalized !== this.previewVideoEmbedUrl) {
      this.previewVideoEmbedUrl = normalized;
      this.previewVideoSafeUrl = normalized
        ? this.sanitizer.bypassSecurityTrustResourceUrl(normalized)
        : null;
    }
  }

  async saveSiteSettings(): Promise<void> {
    this.savingSettings = true;
    this.settingsMessage = '';
    this.settingsMessageType = '';
    try {
      await this.siteSettingsService.saveSettings(this.siteSettings);
      this.savedSettings = { ...this.siteSettingsService.currentSettings };
      this.siteSettings = { ...this.savedSettings };
      this.hasUnsavedChanges = false;
      this.updateVideoPreview();
      this.settingsMessage = 'Site settings saved to Firestore!';
      this.settingsMessageType = 'success';
    } catch (err) {
      console.error('Failed to save site settings', err);
      this.settingsMessage =
        'Failed to save site settings. Check Firestore rules and connection.';
      this.settingsMessageType = 'error';
    } finally {
      this.savingSettings = false;
    }
  }

  revertSettings(): void {
    this.siteSettings = { ...this.savedSettings };
    this.hasUnsavedChanges = false;
    this.siteSettingsService.applyTheme(this.savedSettings);
    this.updateVideoPreview();
    this.settingsMessage = 'Reverted to last saved settings.';
    this.settingsMessageType = 'success';
  }

  resetToDefaults(): void {
    this.siteSettings = { ...DEFAULT_SITE_SETTINGS };
    this.hasUnsavedChanges = true;
    this.siteSettingsService.previewSettings(this.siteSettings);
    this.updateVideoPreview();
    this.settingsMessage =
      'Default values loaded into preview. Click "Save Site Settings" to apply permanently.';
    this.settingsMessageType = 'success';
  }

  addGig() {
    this.fireStoreService.addGig(this.newGig);
    this.newGig = {
      id: '',
      city: '',
      openningBand: '',
      date: '',
      time: '',
      venue: '',
      bookUrl: '',
      mapUrl: '',
      picture: '',
    };
  }

  updateGig(id: string, gig: any) {
    this.fireStoreService.updateGig(id, gig);
  }

  deleteGig(index: string) {
    this.fireStoreService.deleteGig(index);
  }

  isNewGigValid(): boolean {
    const g = this.newGig;
    return !!(g.city && g.date && g.time && g.venue && g.mapUrl);
  }

  saveEverything() {
    this.http.post(`${environment.apiUrl}/save-gigs`, this.gigs).subscribe(
      () => alert('Saved!'),
      (err) => console.error('Failed to save gigs', err)
    );
    this.http.post(`${environment.apiUrl}/save-photos`, this.photos).subscribe(
      () => alert('Saved!'),
      (err) => console.error('Failed to save photos', err)
    );
  }
}
