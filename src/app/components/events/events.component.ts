import { HttpClient } from '@angular/common/http';
import { Component, OnDestroy, OnInit, Renderer2 } from '@angular/core';
import { Subscription } from 'rxjs';
import { take } from 'rxjs/operators';
import { Gig } from 'src/app/interfaces/event';
import { DEFAULT_SITE_SETTINGS } from 'src/app/interfaces/site-settings';
import { StaticDataService } from 'src/app/services/static-data.service';
import { environment } from 'src/environments/environment';
import { FirestoreService } from '../../services/firestore.service';
import { SiteSettingsService } from '../../services/site-settings.service';
import { UtilityService } from 'src/app/services/util.general';

@Component({
  selector: 'app-events',
  templateUrl: './events.component.html',
  styleUrls: ['./events.component.scss']
})
export class EventsComponent implements OnInit, OnDestroy {
  gigs: Gig[] = [];
  gigsTitle = DEFAULT_SITE_SETTINGS.gigsTitle;
  primaryColorRgba = 'rgba(207,53,38,1)';
  widgetReady = false;
  private settingsSub?: Subscription;
  private scriptLoaded = false;

  constructor(
    private firestoreService: FirestoreService,
    private siteSettingsService: SiteSettingsService,
    private http: HttpClient,
    private utility: UtilityService,
    private renderer: Renderer2
  ) {}

  ngOnInit(): void {
    this.getGigs();

    this.settingsSub = this.siteSettingsService.settings$.subscribe((settings) => {
      this.gigsTitle = settings.gigsTitle || DEFAULT_SITE_SETTINGS.gigsTitle;
      this.primaryColorRgba = this.siteSettingsService.hexToRgba(settings.primaryColor, 1);
    });

    this.siteSettingsService.loaded$.pipe(take(1)).subscribe(() => {
      this.widgetReady = true;
      if (!this.scriptLoaded) {
        this.scriptLoaded = true;
        setTimeout(() => {
          const script = this.renderer.createElement('script');
          script.src = 'https://widget.bandsintown.com/main.min.js';
          script.charset = 'utf-8';
          this.renderer.appendChild(document.body, script);
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.settingsSub?.unsubscribe();
  }


  getGigs(){
    // this.http.get<Gig[]>(`${environment.apiUrl}/gigs`).subscribe(data => this.gigs = data);
    this.firestoreService.getGigs().subscribe(data=> this.gigs=data);
  }

  isAppleDevice(){
    return this.utility.isAppleDevice();
  }

  addToCalendarAuto(event: Gig) {
  if (this.isAppleDevice()) {
    const icsUrl = this.utility.generateICS(event);
    const icsContent = this.utility.generateICS(event);
     const blob = new Blob([icsContent], {
      type: 'text/calendar;charset=utf-8'
    });

    const url = URL.createObjectURL(blob);


    const a = document.createElement('a');
    a.href = url;
    a.download = this.utility.buildICSFilename(event);
    a.click();

    URL.revokeObjectURL(url);

    window.location.href = icsUrl;
  } else {
    const googleUrl = this.utility.addToCalendar(event, 'google');
    window.open(googleUrl, '_blank');
  }
}

splitGigDate(dateString:string){

  var stringAr=dateString.split("-");
  dateString=stringAr[2]+"/"+stringAr[1];
  return dateString;
}
}
