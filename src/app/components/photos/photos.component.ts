import { Component, OnDestroy, OnInit } from '@angular/core';
import { Photo } from 'src/app/interfaces/photos';
import { StaticDataService } from 'src/app/services/static-data.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { FirestoreService } from 'src/app/services/firestore.service';
import { Firestore, collection, collectionData, addDoc } from '@angular/fire/firestore';
import { Observable, Subscription } from 'rxjs';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { SiteSettingsService } from 'src/app/services/site-settings.service';

@Component({
  selector: 'app-news',
  templateUrl: './photos.component.html',
  styleUrls: ['./photos.component.scss']
})
export class PhotosComponent implements OnInit, OnDestroy {
  panelOpenState=false;
  photos:Photo[]=[];
  isPhoneScreen:boolean=false;
  videoUrl: SafeResourceUrl | null = null;
  private lastNormalizedVideoUrl = '';
  private settingsSub?: Subscription;

  constructor(
    private fireStoreService:FirestoreService,
    private http: HttpClient,
    private sanitizer: DomSanitizer,
    private siteSettingsService: SiteSettingsService
  ) {}

  ngOnInit(): void {
    if(screen.width<=screen.height){
      this.isPhoneScreen=true;
    }
    this.getPhotos();
    this.settingsSub = this.siteSettingsService.settings$.subscribe((settings) => {
      const normalized = this.siteSettingsService.normalizeVideoEmbedUrl(settings.videoUrl);
      if (normalized !== this.lastNormalizedVideoUrl) {
        this.lastNormalizedVideoUrl = normalized;
        this.videoUrl = normalized
          ? this.sanitizer.bypassSecurityTrustResourceUrl(normalized)
          : null;
      }
    });
  }

  ngOnDestroy(): void {
    this.settingsSub?.unsubscribe();
  }

  getPhotos(){
    
    this.fireStoreService.getPhotos().subscribe(data=> this.photos=data);
    
  }
  
}
