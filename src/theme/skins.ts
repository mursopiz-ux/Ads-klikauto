import type { AppSkinId } from '../types/publisher';

export interface SkinDefinition {
  id: AppSkinId;
  name: string;
  subtitle: string;
  lightAccentHex: string;
  darkAccentHex: string;
  swatchSurfaceHex: string;
  composePrimaryHex: string;
  prefersDark?: boolean;
}

export const MATERIAL_SKINS: SkinDefinition[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Blue',
    subtitle: 'Gelap atmosferik dengan gradien biru elektrik modern',
    lightAccentHex: '#2563eb',
    darkAccentHex: '#4f8df9',
    swatchSurfaceHex: '#0b1324',
    composePrimaryHex: '0xFF3B82F6',
    prefersDark: true,
  },
  {
    id: 'cobalt',
    name: 'Nordic Cobalt',
    subtitle: 'Biru editorial bersih dengan permukaan dingin modern',
    lightAccentHex: '#1a56db',
    darkAccentHex: '#60a5fa',
    swatchSurfaceHex: '#dbeafe',
    composePrimaryHex: '0xFF1A56DB',
  },
  {
    id: 'emerald',
    name: 'Emerald Sage',
    subtitle: 'Hijau zamrud segar dengan nuansa tenang untuk membaca',
    lightAccentHex: '#047857',
    darkAccentHex: '#34d399',
    swatchSurfaceHex: '#d1fae5',
    composePrimaryHex: '0xFF047857',
  },
  {
    id: 'amber',
    name: 'Terracotta Gold',
    subtitle: 'Hangat modern bergaya majalah digital kontemporer',
    lightAccentHex: '#b45309',
    darkAccentHex: '#fbbf24',
    swatchSurfaceHex: '#fef3c7',
    composePrimaryHex: '0xFFB45309',
  },
  {
    id: 'indigo',
    name: 'Midnight Violet',
    subtitle: 'Indigo studio elegan dengan kontras Material You tajam',
    lightAccentHex: '#4f46e5',
    darkAccentHex: '#818cf8',
    swatchSurfaceHex: '#e0e7ff',
    composePrimaryHex: '0xFF4F46E5',
  },
];

export function getSkinDefinition(skinId: AppSkinId): SkinDefinition {
  return MATERIAL_SKINS.find((s) => s.id === skinId) ?? MATERIAL_SKINS[0];
}
