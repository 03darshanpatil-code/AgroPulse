import { LOCALE_MAP, LOCATIONS } from '../data/constants';
import type { Buyer, Language, LocationInfo, Unit } from '../types';

export function formatINR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value)}`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);
}

export function formatDate(date: string | undefined, language: Language = 'en'): string {
  if (!date) return '—';
  try {
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00`) : new Date(date);
    if (Number.isNaN(parsed.getTime())) return '—';
    return new Intl.DateTimeFormat(LOCALE_MAP[language] ?? 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return date;
  }
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function stripPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  if (digits.length > 10 && digits.startsWith('91')) return digits.slice(-10);
  return digits.slice(0, 10);
}

export function isValidPhone(value: string): boolean {
  return /^[6-9]\d{9}$/.test(stripPhone(value));
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function formatPhoneDisplay(value: string): string {
  const digits = stripPhone(value);
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  return value;
}

export function toWaNumber(value: string): string {
  const digits = stripPhone(value);
  if (digits.length === 10) return `91${digits}`;
  return value.replace(/\D/g, '');
}

export function telHref(value: string): string {
  const digits = stripPhone(value);
  if (digits.length === 10) return `tel:+91${digits}`;
  return `tel:${value.replace(/[^\d+]/g, '')}`;
}

export function waHref(value: string, text?: string): string {
  const base = `https://wa.me/${toWaNumber(value)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function toQuintals(quantity: number, unit: Unit): number {
  if (unit === 'kg') return quantity / 100;
  if (unit === 'tonne') return quantity * 10;
  return quantity;
}

export function getKnownLocation(village: string): LocationInfo | undefined {
  const target = village.trim().toLowerCase();
  return LOCATIONS.find((l) => l.name.toLowerCase() === target);
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function osmSearchLink(query: string): string {
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`;
}

export function osmLink(lat?: number, lng?: number, fallbackQuery?: string): string {
  if (lat !== undefined && lng !== undefined) {
    return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=14/${lat}/${lng}`;
  }
  return osmSearchLink(fallbackQuery || 'Bengaluru Rural, Karnataka, India');
}

export function osmEmbedUrl(lat?: number, lng?: number, fallbackQuery?: string): string {
  let centerLat = lat;
  let centerLng = lng;
  if (centerLat === undefined || centerLng === undefined) {
    const fallback = fallbackQuery ? getKnownLocation(fallbackQuery) : undefined;
    centerLat = fallback?.latitude ?? 13.1;
    centerLng = fallback?.longitude ?? 77.55;
  }
  const delta = 0.055;
  const bbox = [centerLng - delta, centerLat - delta * 0.72, centerLng + delta, centerLat + delta * 0.72]
    .map((n) => n.toFixed(5))
    .join('%2C');
  const marker =
    lat !== undefined && lng !== undefined ? `&marker=${lat.toFixed(5)}%2C${lng.toFixed(5)}` : '';
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik${marker}`;
}

export function buyerMapQuery(buyer: Buyer): string {
  return `${buyer.address}, ${buyer.village}, ${buyer.district}, ${buyer.state || 'Karnataka'}, India`;
}

export function todayISO(): string {
  return new Date().toISOString();
}

export function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isValidUnit(value: string): value is Unit {
  return value === 'kg' || value === 'quintal' || value === 'tonne';
}

export function perUnitKey(unit: Unit): string {
  if (unit === 'kg') return 'units.perKg';
  if (unit === 'tonne') return 'units.perTonne';
  return 'units.perQuintal';
}
