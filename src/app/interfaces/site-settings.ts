export interface SiteSettings {
  pageTitle: string;
  gigsTitle: string;
  brandLogoUrl: string;
  backgroundImageUrl: string;
  videoUrl: string;
  ledMessage: string;
  ledLinkUrl: string;
  primaryColor: string;
  accentHoverColor: string;
  textColor: string;
  backgroundColor: string;
  gradientTopColor: string;
  gradientTopOpacity: number;
  overlayOpacity: number;
  vinyliUrl: string;
  discogsUrl: string;
  merchUrl: string;
  spotifyUrl: string;
  bandcampUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  deezerUrl: string;
  appleUrl: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  pageTitle: 'Jimmy Li',
  gigsTitle: 'GIGS',
  brandLogoUrl: 'https://i.imgur.com/zx5Tpf3.png',
  backgroundImageUrl: 'https://i.imgur.com/9BjYcYX.png',
  videoUrl:
    'https://www.youtube.com/embed/CYO8QIHtjMo?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&showinfo=0',
  ledMessage: 'JIMMYLIMUSIC.COM',
  ledLinkUrl: 'https://jimmylimusic.com',
  primaryColor: '#CF3526',
  accentHoverColor: '#FFFFFF',
  textColor: '#FFFFFF',
  backgroundColor: '#1a1b20',
  gradientTopColor: '#cbad31',
  gradientTopOpacity: 0.6,
  overlayOpacity: 0.7,
  vinyliUrl: 'https://vinyli.jimmylimusic.com/',
  discogsUrl: 'https://www.discogs.com/artist/14278564-Dimitris-Lysandros',
  merchUrl: 'https://jimmyli.bandcamp.com/merch',
  spotifyUrl:
    'https://open.spotify.com/artist/2i8mfaUGxOjEhbYBfBExgI?si=_zmgrD4yQ22x9uoiWyWIXg',
  bandcampUrl: 'https://jimmyli.bandcamp.com/track/to-the-front',
  youtubeUrl: 'https://www.youtube.com/channel/UCz2Nk9-tdoRRMHD8vlqu2Qg',
  instagramUrl: 'https://www.instagram.com/jimmy.li.music/',
  deezerUrl: 'https://www.deezer.com/us/artist/78864562',
  appleUrl: 'https://music.apple.com/us/artist/jimmy-li/1247695157',
};
