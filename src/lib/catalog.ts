import { BannerSetting, GameItem, UpdateNoticeSetting } from './types';

export const GENERATED_ART = {
  heroBanner: '/src/assets/images/hero_cyber_arena_1798201048595.jpg',
  orbitalStrike: '/src/assets/images/game_orbital_strike_1798201050633.jpg',
  ironCrown: '/src/assets/images/game_iron_crown_1798201049667.jpg',
  neonDrift: '/src/assets/images/game_neon_drift_1798201051152.jpg',
  mythicAscent: '/src/assets/images/game_mythic_ascent_1798201050168.jpg',
  shadowValor: '/src/assets/images/game_shadow_valor_1798201050551.jpg',
} as const;

export const PRESET_ART_OPTIONS = [
  { label: 'Cyber Arena', url: GENERATED_ART.heroBanner },
  { label: 'Orbital Strike', url: GENERATED_ART.orbitalStrike },
  { label: 'Iron Crown', url: GENERATED_ART.ironCrown },
  { label: 'Neon Drift', url: GENERATED_ART.neonDrift },
  { label: 'Mythic Ascent', url: GENERATED_ART.mythicAscent },
  { label: 'Shadow Valor', url: GENERATED_ART.shadowValor },
];

export const DEFAULT_BANNER: BannerSetting = {
  badgeText: 'NEW SEASON',
  title: 'PLAY NOW: CYBER ARENA',
  subtitle: 'Season 1 Battle Pass & Rewards Live!',
  ctaLabel: 'INSTALL',
  imageUrl: GENERATED_ART.heroBanner,
  targetGameId: 'orbital-strike',
};

export const DEFAULT_UPDATE_NOTICE: UpdateNoticeSetting = {
  enabled: false,
  version: '2.1.0',
  title: 'New App Update Available',
  message: 'Faster downloads, smoother lobby transitions, and live squad chat updates.',
  downloadUrl: 'https://example.com/nexus-play-latest.apk',
};

export const STARTER_GAMES: GameItem[] = [
  {
    id: 'orbital-strike',
    title: 'ORBITAL STRIKE',
    subtitle: 'Squad shooter action',
    description:
      'Deploy with a four-player squad onto hostile alien ridges. Call down armored mech support, coordinate tactical plasma strikes, and secure extraction before the storm collapses.',
    genre: 'Shooter',
    releaseType: 'new',
    rating: 4.8,
    sizeLabel: '1.8 GB',
    version: '1.4.2',
    developer: 'Valkyrie Works',
    downloads: 18400,
    imageUrl: GENERATED_ART.orbitalStrike,
    downloadUrl: 'https://example.com/downloads/orbital-strike.apk',
    featured: true,
    isPreviewOnly: true,
  },
  {
    id: 'iron-crown',
    title: 'IRON CROWN',
    subtitle: 'Action RPG adventure',
    description:
      'Traverse a shattered kingdom beneath the astral tree. Master parries, forge rune-bound greatswords, and challenge towering citadel guardians across sunlit cliffs and fogbound ruins.',
    genre: 'RPG',
    releaseType: 'new',
    rating: 4.9,
    sizeLabel: '2.4 GB',
    version: '2.0.1',
    developer: 'Northgate Studios',
    downloads: 24910,
    imageUrl: GENERATED_ART.ironCrown,
    downloadUrl: 'https://example.com/downloads/iron-crown.apk',
    featured: true,
    isPreviewOnly: true,
  },
  {
    id: 'neon-drift',
    title: 'NEON DRIFT',
    subtitle: 'Open-world cyberpunk RPG',
    description:
      'Carve your legend through rain-soaked skyline alleys. Upgrade cybernetic rigs, hijack high-speed hover convoys, and take contracts across six glowing districts.',
    genre: 'Open World',
    releaseType: 'new',
    rating: 4.6,
    sizeLabel: '2.1 GB',
    version: '1.8.0',
    developer: 'Pulse Interactive',
    downloads: 15280,
    imageUrl: GENERATED_ART.neonDrift,
    downloadUrl: 'https://example.com/downloads/neon-drift.apk',
    featured: false,
    isPreviewOnly: true,
  },
  {
    id: 'mythic-ascent',
    title: 'MYTHIC ASCENT',
    subtitle: 'Mythic roguelike action',
    description:
      'Dash through ever-shifting underworld chambers wielding twin cyan and magenta blades. Combine ancient boons to shatter relentless bosses in lightning-fast runs.',
    genre: 'Action',
    releaseType: 'new',
    rating: 4.8,
    sizeLabel: '980 MB',
    version: '1.2.5',
    developer: 'Astra Guild',
    downloads: 12740,
    imageUrl: GENERATED_ART.mythicAscent,
    downloadUrl: 'https://example.com/downloads/mythic-ascent.apk',
    featured: false,
    isPreviewOnly: true,
  },
  {
    id: 'shadow-valor',
    title: 'SHADOW VALOR',
    subtitle: 'Tactical 5v5 arena FPS',
    description:
      'Precision gunplay meets crisp agent abilities in compact, competitive arenas. Climb ranked divisions with friends in fast 12-minute mobile matches.',
    genre: 'Esports',
    releaseType: 'old',
    rating: 4.7,
    sizeLabel: '1.3 GB',
    version: '3.2.0',
    developer: 'Apex Forge',
    downloads: 41200,
    imageUrl: GENERATED_ART.shadowValor,
    downloadUrl: 'https://example.com/downloads/shadow-valor.apk',
    featured: false,
    isPreviewOnly: true,
  },
  {
    id: 'cyber-arena',
    title: 'CYBER ARENA',
    subtitle: 'Fast squad battle royale',
    description:
      'Season 1 is live. Drop into the neon coliseum with custom loadouts, unlock exclusive battle pass skins, and outlast 60 rivals in thrilling squad showdowns.',
    genre: 'Battle Royale',
    releaseType: 'old',
    rating: 4.9,
    sizeLabel: '1.6 GB',
    version: '1.0.9',
    developer: 'Nexus Studio',
    downloads: 53400,
    imageUrl: GENERATED_ART.heroBanner,
    downloadUrl: 'https://example.com/downloads/cyber-arena.apk',
    featured: true,
    isPreviewOnly: true,
  },
];

export const ACHIEVEMENT_LIST = [
  { id: 'first_login', label: 'First Drop', detail: 'Joined Nexus Play' },
  { id: 'collector', label: 'Collector', detail: 'Installed 1+ game' },
  { id: 'squad_ready', label: 'Squad Ready', detail: 'Added a friend' },
  { id: 'daily_grinder', label: 'Coin Hunter', detail: 'Claimed daily coins' },
] as const;

export const EMOJI_PACK = [
  '🎮', '🔥', '⚡', '🏆', '💎', '🚀', '😎', '👑',
  '🎯', '💥', '🤝', '😂', '👏', '❤️', '🌟', '🛡️',
];
