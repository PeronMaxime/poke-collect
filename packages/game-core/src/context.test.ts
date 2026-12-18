import { describe, expect, it } from 'vitest';
import { baseShinyProbability, playableContent } from './context';
import { testContext } from './test-helpers';

describe('createGameContext', () => {
  const ctx = testContext();

  it('expose les régions et les zones du contenu', () => {
    expect(ctx.region('kanto')?.speciesIds).toHaveLength(151);
    // Régions suivantes : sans légendaires ni mythiques (réservés aux quêtes).
    expect(ctx.regions.map((r) => r.id)).toEqual([
      'kanto',
      'johto',
      'hoenn',
      'sinnoh',
      'unys',
      'kalos',
      'alola',
      'galar',
      'hisui',
      'paldea',
    ]);
    expect(ctx.region('johto')?.speciesIds).toHaveLength(100);
    expect(ctx.region('hoenn')?.speciesIds).toHaveLength(135);
    expect(ctx.region('orre')).toBeUndefined();
    expect(ctx.zones.map((z) => z.id)).toEqual([
      'route-1',
      'foret-de-jade',
      'route-3',
      'mont-selenite',
      'pont-pepite',
      'cap-azuria',
      'routes-5-6',
      'cave-taupiqueur',
      'routes-9-10',
      'tunnel-roche',
      'routes-7-8',
      'tour-pokemon',
      'routes-12-15',
      'piste-cyclable',
      'routes-maritimes',
      'manoir-pokemon',
      'route-23',
      'route-victoire',
      'reserve-chen',
      'ronflex-endormi',
      'parc-safari',
      'dojo-karate',
      'sylphe-sarl',
      'centrale',
      'iles-ecume',
      'mont-braise',
      'grotte-azuree',
      'ile-lointaine',
      'archipel-lointain',
      'route-29',
      'routes-30-31',
      'tour-chetiflor',
      'route-32',
      'caves-jumelles',
      'ruines-alpha',
      'puits-ramoloss',
      'bois-aux-chenes',
      'routes-34-35',
      'antre-noir',
      'routes-36-37',
      'tour-cendree',
      'routes-38-39',
      'routes-42-44',
      'mont-creuset',
      'routes-40-41',
      'phare-oliville',
      'lac-colere',
      'route-de-glace',
      'routes-45-46',
      'routes-26-27',
      'labo-orme',
      'arbre-etrange',
      'parc-naturel',
      'parc-safari-johto',
      'mont-argente',
      'tourb-iles',
      'tour-carillon',
      'autel-bois-aux-chenes',
      'route-101',
      'bois-clementi',
      'route-104',
      'route-116',
      'tunnel-merazon',
      'grotte-granite',
      'route-109',
      'route-110',
      'routes-117-118',
      'chemin-ardent',
      'routes-111-113',
      'mont-chimnee',
      'routes-114-115',
      'desert-hoenn',
      'new-lavandia',
      'routes-105-108',
      'routes-119-120',
      'mont-memoria',
      'grotte-trefonds',
      'route-victoire-hoenn',
      'routes-124-128',
      'labo-seko',
      'chutes-meteore',
      'epave-abandonnee',
      'parc-safari-hoenn',
      'zone-de-combat',
      'grotte-sous-marine',
      'grotte-originelle',
      'pilier-celeste',
      'ile-aurore',
      'route-201',
      'route-203',
      'entree-charbourg',
      'routes-204-205',
      'les-eoliennes',
      'foret-vestigion',
      'pre-floraville',
      'routes-206-207',
      'routes-208-209',
      'mont-couronne',
      'routes-210-215',
      'route-214',
      'route-212',
      'ruines-bonville',
      'vieux-chateau',
      'routes-218-220',
      'route-210-nord',
      'routes-216-217',
      'routes-221-222',
      'route-victoire-sinnoh',
      'route-223',
      'labo-sorbier',
      'grotte-egaree',
      'ile-de-fer',
      'grand-marais',
      'front-de-combat',
      'colonnes-lances',
      'mont-abrupt',
      'temple-frimapic',
      'monde-distorsion',
      'ile-nouvellune',
      'fleur-paradis',
      'route-1-unys',
      'friche-des-reves',
      'route-3-unys',
      'grotte-des-sources',
      'pont-sagiciel',
      'foret-d-empoigne',
      'entrepots-maillard',
      'route-4-unys',
      'quais-volucite',
      'desert-delassant',
      'chateau-enfoui',
      'route-5-unys',
      'route-16-unys',
      'route-6-unys',
      'entrepot-frigo',
      'cote-port-yoneuve',
      'grotte-electrolithe',
      'tour-celeste',
      'mont-fore',
      'route-8-unys',
      'tour-dragospire',
      'route-victoire-unys',
      'route-10-unys',
      'labo-keteleeria',
      'grotte-parsemille',
      'profondeurs-chateau-enfoui',
      'foret-des-illusions',
      'chateau-de-n',
      'ile-liberte',
      'sanctuaire-abondance',
      'grotte-abyssale',
      'labo-p2',
      'route-2-kalos',
      'tour-maitrise',
      'route-1-alola',
      'mont-lanakila',
      'route-1-galar',
      'terres-sauvages',
      'antre-dynamax',
      'plaine-obsidienne',
      'province-sud-paldea',
      'lac-salinas',
    ]);
    expect(ctx.quests.map((q) => q.id)).toEqual([
      'electhor',
      'artikodin',
      'sulfura',
      'mewtwo',
      'mew',
      'raikou',
      'entei',
      'suicune',
      'lugia',
      'ho-oh',
      'celebi',
      'latias',
      'latios',
      'regirock',
      'registeel',
      'regice',
      'kyogre',
      'groudon',
      'rayquaza',
      'jirachi',
      'deoxys',
      'primo-kyogre',
      'primo-groudon',
      'deoxys-attaque',
      'deoxys-defense',
      'deoxys-vitesse',
      'crefollet',
      'crehelf',
      'crefadet',
      'cresselia',
      'heatran',
      'regigigas',
      'manaphy',
      'phione',
      'dialga',
      'palkia',
      'giratina',
      'darkrai',
      'shaymin',
      'arceus',
      'dialga-originel',
      'palkia-originel',
      'giratina-originel',
      'shaymin-celeste',
      'motisma',
      'plaques-arceus',
      'cobalion',
      'terrakion',
      'virizion',
      'boreas',
      'fulguris',
      'demeteros',
      'zekrom',
      'reshiram',
      'kyurem',
      'victini',
      'keldeo',
      'meloetta',
      'genesect',
      'boreas-totemique',
      'fulguris-totemique',
      'demeteros-totemique',
      'kyurem-noir',
      'kyurem-blanc',
      'keldeo-decide',
      'genesect-modules',
      'artikodin-galar',
      'electhor-galar',
      'sulfura-galar',
    ]);
  });

  it('lit le taux shiny dans les réglages', () => {
    expect(baseShinyProbability(ctx)).toBe(1 / 4096);
  });

  it('applique les surcharges d’espèces', () => {
    const custom = testContext((c) => {
      c.speciesOverrides.push({
        speciesId: 19,
        enabled: false,
        nameFr: 'Ratounet',
        habitat: null,
        rarity: 'common',
        breedable: null,
      });
    });
    expect(custom.species(19)).toMatchObject({ nameFr: 'Ratounet', enabled: false });
    expect(custom.species(16)).toMatchObject({ nameFr: 'Roucool', enabled: true });
    expect(custom.species(9999)).toBeUndefined();
  });

  it('trouve les effets des objets', () => {
    expect(ctx.itemEffect('great-ball', 'ball')?.catchMultiplier).toBe(1.5);
    expect(ctx.itemEffect('razz-berry', 'ball')).toBeUndefined();
    expect(ctx.itemEffect('razz-berry', 'captureBoost')?.multiplier).toBe(1.5);
  });
});

describe('playableContent', () => {
  it('ne garde que Kanto, Johto, Hoenn, Sinnoh et Unys avec le seed (autres régions désactivées)', () => {
    const { content } = testContext();
    const playable = playableContent(content);
    const open = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unys'];
    expect(playable.regions.map((r) => r.id)).toEqual(open);
    expect(playable.zones.every((z) => open.includes(z.regionId))).toBe(true);
    expect(playable.zones.length).toBeGreaterThan(0);
    expect(playable.trainers.every((t) => open.includes(t.regionId))).toBe(true);
    expect(
      playable.collections.every((c) => c.regionId === null || open.includes(c.regionId)),
    ).toBe(true);
    expect(content.zones.some((z) => z.regionId === 'unys')).toBe(true);
  });

  it('retire les zones, dresseurs et quêtes désactivés un par un', () => {
    const { content } = testContext((c) => {
      c.zones.find((z) => z.id === 'route-1')!.enabled = false;
      c.trainers[0]!.enabled = false;
      c.quests[0]!.enabled = false;
    });
    const playable = playableContent(content);
    expect(playable.zones.map((z) => z.id)).not.toContain('route-1');
    expect(playable.trainers.map((t) => t.id)).not.toContain(content.trainers[0]!.id);
    expect(playable.quests.map((q) => q.id)).not.toContain(content.quests[0]!.id);
    expect(playable.zones.map((z) => z.id)).toContain('foret-de-jade');
  });
});
