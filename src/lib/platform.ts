export interface PlatformMeta {
  name: string;
  color: string;
  short: string;
}

export function detectPlatformFromUrl(url: string): PlatformMeta | null {
  const lower = url.trim().toLowerCase();
  if (!lower) return null;
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return { name: 'YouTube', color: '#FF2D2D', short: 'YT' };
  }
  if (lower.includes('tiktok.com')) {
    return { name: 'TikTok', color: '#00F2EA', short: 'TT' };
  }
  if (lower.includes('instagram.com')) {
    return { name: 'Instagram', color: '#E1306C', short: 'IG' };
  }
  if (lower.includes('facebook.com') || lower.includes('fb.watch')) {
    return { name: 'Facebook', color: '#1877F2', short: 'FB' };
  }
  if (lower.includes('x.com') || lower.includes('twitter.com')) {
    return { name: 'X / Twitter', color: '#E5E7EB', short: 'X' };
  }
  if (lower.includes('twitch.tv')) {
    return { name: 'Twitch', color: '#9146FF', short: 'TW' };
  }
  if (lower.includes('reddit.com') || lower.includes('redd.it')) {
    return { name: 'Reddit', color: '#FF4500', short: 'RD' };
  }
  if (lower.includes('vimeo.com')) {
    return { name: 'Vimeo', color: '#1AB7EA', short: 'VM' };
  }
  if (lower.includes('soundcloud.com')) {
    return { name: 'SoundCloud', color: '#FF5500', short: 'SC' };
  }
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return { name: 'Web (1500+ sites)', color: '#E85D2A', short: 'WEB' };
  }
  return null;
}

export function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '--:--';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val >= 100 ? 0 : 1)} ${units[idx]}`;
}
