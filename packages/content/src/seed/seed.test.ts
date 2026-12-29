import { species } from '@poke/data';
import { describe, expect, it } from 'vitest';
import { contentIssues, findUsages, gameContentSchema } from '../integrity';
import { legendaryBattle } from '../schemas';
import type { Zone } from '../schemas';
import { QUEST_ZONE_STEPS } from './quests';
import { seedContent } from './index';
import { expansionRegions, formIdOf } from './expansion';
import {
  EXPEDITION_RULE_EXCEPTIONS,
  evolutionStage,
  evolvesOnlyWithItem,
  expeditionRuleIssues,
} from './expedition-rules';

/** Espèces des lots Pokémon du casino, qu’on n’obtient que là. */
const casinoSpecies = (): number[] =>
  seedContent.balance.casino.prizes.flatMap((p) =>
    p.reward.type === 'pokemon' ? [p.reward.speciesId] : [],
  );

/** Espèces obtenables : rencontres de toutes les régions (sans formes), fossiles, quêtes et casino, puis
 * leurs évolutions et leurs œufs (les bébés : Pichu, Azurill…), jusqu'à stabilité. */
function obtainableSpecies(): Set<number> {
  const obtainable = new Set([
    ...seedContent.zones.flatMap((z) =>
      z.encounters.filter((e) => !e.formId).map((e) => e.speciesId),
    ),
    ...seedContent.items.flatMap((i) =>
      i.effects.flatMap((e) => (e.type === 'fossil' ? [e.speciesId] : [])),
    ),
    ...seedContent.quests.flatMap((q) => q.rewards.pokemon.map((p) => p.speciesId)),
    ...casinoSpecies(),
  ]);
  const bySpecies = new Map(species.map((s) => [s.id, s]));
  const base = (id: number): number => {
    const from = bySpecies.get(id)?.evolvesFromSpeciesId;
    return from ? base(from) : id;
  };
  let size = 0;
  while (size !== obtainable.size) {
    size = obtainable.size;
    for (const s of species) {
      if (s.evolvesFromSpeciesId && obtainable.has(s.evolvesFromSpeciesId)) obtainable.add(s.id);
      if (obtainable.has(s.id) && !s.eggGroups.includes('no-eggs')) obtainable.add(base(s.id));
    }
  }
  return obtainable;
}

describe('seedContent', () => {
  it('respecte le schéma du contenu, sans erreur de cohérence', () => {
    expect(gameContentSchema.parse(seedContent)).toEqual(seedContent);
    expect(contentIssues(seedContent).filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('rend obtenables les 151 espèces de Kanto', () => {
    // Rencontres de Kanto (hors formes de l'Archipel Lointain), fossiles, quêtes et casino…
    const obtainable = new Set([
      ...seedContent.zones
        .filter((z) => z.regionId === 'kanto')
        .flatMap((z) => z.encounters.filter((e) => !e.formId).map((e) => e.speciesId)),
      ...seedContent.items.flatMap((i) =>
        i.effects.flatMap((e) => (e.type === 'fossil' ? [e.speciesId] : [])),
      ),
      ...seedContent.quests.flatMap((q) => q.rewards.pokemon.map((p) => p.speciesId)),
      ...casinoSpecies(),
    ]);
    // … puis leurs évolutions.
    for (const s of [...species].sort((a, b) => a.id - b.id)) {
      if (s.evolvesFromSpeciesId && obtainable.has(s.evolvesFromSpeciesId)) obtainable.add(s.id);
    }
    const kanto = seedContent.regions.find((r) => r.id === 'kanto')!.speciesIds;
    expect(kanto.filter((id) => !obtainable.has(id))).toEqual([]);
  });

  it('rend obtenables les 100 espèces de Johto', () => {
    const obtainable = obtainableSpecies();
    const johto = seedContent.regions.find((r) => r.id === 'johto')!;
    expect(johto.speciesIds).toHaveLength(100);
    expect(johto.speciesIds.filter((id) => !obtainable.has(id))).toEqual([]);
  });

  it('rend obtenables les 135 espèces de Hoenn', () => {
    const obtainable = obtainableSpecies();
    const hoenn = seedContent.regions.find((r) => r.id === 'hoenn')!;
    expect(hoenn.speciesIds).toHaveLength(135);
    expect(hoenn.enabled).toBe(true);
    expect(hoenn.speciesIds.filter((id) => !obtainable.has(id))).toEqual([]);
  });

  it('rend obtenables les 107 espèces de Sinnoh', () => {
    const obtainable = obtainableSpecies();
    const sinnoh = seedContent.regions.find((r) => r.id === 'sinnoh')!;
    expect(sinnoh.speciesIds).toHaveLength(107);
    expect(sinnoh.starterSpeciesIds).toEqual([387, 390, 393]);
    expect(sinnoh.enabled).toBe(true);
    expect(sinnoh.speciesIds.filter((id) => !obtainable.has(id))).toEqual([]);
  });

  it('rend obtenables les 156 espèces d’Unys', () => {
    const obtainable = obtainableSpecies();
    const unys = seedContent.regions.find((r) => r.id === 'unys')!;
    expect(unys.speciesIds).toHaveLength(156);
    expect(unys.starterSpeciesIds).toEqual([495, 498, 501]);
    expect(unys.enabled).toBe(true);
    expect(unys.speciesIds.filter((id) => !obtainable.has(id))).toEqual([]);
  });

  it('rend obtenables les 72 espèces de Kalos', () => {
    const obtainable = obtainableSpecies();
    const kalos = seedContent.regions.find((r) => r.id === 'kalos')!;
    expect(kalos.speciesIds).toHaveLength(72);
    expect(kalos.starterSpeciesIds).toEqual([650, 653, 656]);
    expect(kalos.enabled).toBe(true);
    expect(kalos.speciesIds.filter((id) => !obtainable.has(id))).toEqual([]);
  });

  it('ne compte que les badges de la région demandée', () => {
    const issues = contentIssues({
      ...seedContent,
      zones: seedContent.zones.map((z) =>
        z.id === 'route-32'
          ? { ...z, unlock: { type: 'badgeCount', count: 9, regionId: 'johto' } }
          : z,
      ),
    });
    expect(issues).toContainEqual(
      expect.objectContaining({
        severity: 'error',
        entityId: 'route-32',
        message: 'Condition de déblocage : 9 badge(s) requis, 8 existent dans cette région',
      }),
    );
  });

  it('alerte seulement pour les badges d’une région à venir, dont les arènes manquent', () => {
    const unys = seedContent.regions.find((r) => r.id === 'unys')!;
    const zone = seedContent.zones.find((z) => z.id === 'route-32')!;
    const withUnlock = (enabled: boolean) =>
      contentIssues({
        ...seedContent,
        regions: seedContent.regions.map((r) => (r.id === 'unys' ? { ...r, enabled } : r)),
        zones: seedContent.zones.map((z) =>
          z.id === zone.id
            ? { ...z, unlock: { type: 'badgeCount', count: 99, regionId: unys.id } }
            : z,
        ),
      }).filter((i) => i.entityId === zone.id && i.message.includes('badge(s) requis'));
    expect(withUnlock(false).map((i) => i.severity)).toEqual(['warning']);
    expect(withUnlock(true).map((i) => i.severity)).toEqual(['error']);
  });

  it('vérifie chaque brique d’une condition combinée', () => {
    const bad = structuredClone(seedContent);
    bad.zones.find((z) => z.id === 'dojo-karate')!.unlock = {
      type: 'allOf',
      conditions: [
        { type: 'badgeCount', count: 60 },
        { type: 'trainerDefeated', trainerId: 'personne' },
      ],
    };
    const messages = contentIssues(bad)
      .filter((i) => i.severity === 'error')
      .map((i) => `${i.entityId}: ${i.message}`);
    expect(messages).toEqual([
      'dojo-karate: Condition de déblocage : 60 badge(s) requis, 51 existent',
      'dojo-karate: Condition de déblocage : dresseur « personne » inconnu',
    ]);
    const single = {
      ...bad.zones[0]!,
      unlock: { type: 'allOf', conditions: [{ type: 'always' }] },
    };
    expect(gameContentSchema.safeParse({ ...seedContent, zones: [single] }).success).toBe(false);
  });

  it('refuse un identifiant de région invalide', () => {
    const bad = { ...seedContent, regions: [{ ...seedContent.regions[0]!, id: 'Kanto Région' }] };
    expect(gameContentSchema.safeParse(bad).success).toBe(false);
  });
});

describe('cohérence du contenu', () => {
  it('détecte les références cassées', () => {
    const bad = structuredClone(seedContent);
    bad.zones[0]!.lootTableId = 'inexistante';
    bad.zones[1]!.regionId = 'orre';
    bad.lootTables[0]!.entries.push({ itemId: 'objet-inconnu', chance: 1, min: 1, max: 1 });
    const errors = contentIssues(bad)
      .filter((i) => i.severity === 'error')
      .map((i) => `${i.entity}:${i.entityId}`);
    expect(errors).toEqual(
      expect.arrayContaining(['zone:route-1', 'zone:foret-de-jade', 'lootTable:butin-route']),
    );
    expect(gameContentSchema.safeParse(bad).success).toBe(false);
  });

  it('refuse une zone dont toutes les rencontres sont désactivées', () => {
    const bad = structuredClone(seedContent);
    bad.zones.find((z) => z.id === 'cap-azuria')!.encounters = [
      { speciesId: 129, weight: 1, minLevel: 5, maxLevel: 5 },
    ];
    bad.speciesOverrides.push({
      speciesId: 129,
      enabled: false,
      nameFr: null,
      habitat: null,
      rarity: null,
      breedable: null,
    });
    expect(contentIssues(bad)).toContainEqual(
      expect.objectContaining({ severity: 'error', entityId: 'cap-azuria' }),
    );
  });

  it('avertit pour un légendaire en rencontre classique', () => {
    const warn = structuredClone(seedContent);
    warn.zones[0]!.encounters.push({ speciesId: 150, weight: 1, minLevel: 70, maxLevel: 70 });
    expect(contentIssues(warn)).toContainEqual(
      expect.objectContaining({ severity: 'warning', entityId: 'route-1' }),
    );
  });

  it('vérifie les dresseurs', () => {
    const bad = structuredClone(seedContent);
    const tom = bad.trainers[0]!;
    tom.zoneId = 'zone-inconnue';
    tom.team[0]!.nature = 'grincheuse';
    tom.rules.requiredTypes = [{ type: 'fire', count: 1 }];
    tom.rules.forbiddenTypes = ['fire'];
    bad.trainers[1]!.unlock = { type: 'trainerDefeated', trainerId: 'personne' };
    bad.trainers[2]!.unlock = { type: 'badgeCount', count: 60 };
    const messages = contentIssues(bad)
      .filter((i) => i.severity === 'error' && i.entity === 'trainer')
      .map((i) => `${i.entityId}: ${i.message}`);
    expect(messages).toEqual([
      'gamin-tom: Zone « zone-inconnue » inconnue',
      'gamin-tom: Nature « grincheuse » inconnue',
      'gamin-tom: Un type est à la fois imposé et interdit',
      'fillette-lise: Condition de déblocage : dresseur « personne » inconnu',
      'scout-rick: Condition de déblocage : 60 badge(s) requis, 51 existent',
    ]);
    expect(
      gameContentSchema.safeParse({ ...seedContent, trainers: [{ ...tom, team: [] }] }).success,
    ).toBe(false);
  });

  it('refuse un niveau max inférieur au niveau min', () => {
    const bad = structuredClone(seedContent);
    bad.zones[0]!.encounters[0] = { speciesId: 19, weight: 1, minLevel: 9, maxLevel: 3 };
    expect(gameContentSchema.safeParse(bad).success).toBe(false);
  });

  it('liste les usages avant suppression', () => {
    // Les tables propres à chaque zone sont vérifiées à part.
    const sharedUsages = (id: string) =>
      findUsages(seedContent, 'item', id).filter((u) => !u.startsWith('Table de butin « Butin — '));
    expect(findUsages(seedContent, 'item', 'poke-ball')).toEqual(
      expect.arrayContaining([
        'Table de butin « Butin — Route 1 »',
        'Table de butin « Butin — Forêt de Jade »',
      ]),
    );
    expect(sharedUsages('poke-ball')).toEqual([
      'Équilibrage : inventaire de départ',
      'Table de butin « Butin de route »',
      'Table de butin « Butin de forêt »',
      'Table de butin « Butin de grotte »',
      'Table de butin « Butin de fouilles (Kanto) »',
      'Table de butin « Butin de fouilles (Hoenn) »',
      'Table de butin « Butin de fouilles (Sinnoh) »',
      'Table de butin « Butin de fouilles (Unys) »',
      'Table de butin « Butin de fouilles (Kalos) »',
      'Table de butin « Butin des berges »',
      'Article de boutique « poke-ball »',
      'Article de boutique « poke-ball-x10 »',
      'Lot de coffre « bronze-poke-ball-x100 »',
    ]);
    expect(findUsages(seedContent, 'lootTable', 'butin-mer')).toEqual([]);
    expect(findUsages(seedContent, 'lootTable', 'butin-zone-cap-azuria')).toEqual([
      'Zone « Cap Azuria »',
    ]);
    expect(seedContent.trainers.every((t) => !t.lootTableId && t.lootRolls === 0)).toBe(true);
    // Léo et Ondine dépendent du nombre de badges, pas de Pierre directement ; la Super Ball si.
    expect(findUsages(seedContent, 'trainer', 'pierre')).toEqual([
      'Condition de déblocage de « Article Super Ball (great-ball) »',
      'Condition de déblocage de « Lot de coffre Super Ball (bronze-great-ball-x50) »',
    ]);
    expect(findUsages(seedContent, 'trainer', 'gamin-tom')).toEqual([
      'Condition de déblocage de « Lise »',
    ]);
    expect(findUsages(seedContent, 'zone', 'route-1')).toEqual([
      'Dresseur « Tom »',
      'Dresseur « Lise »',
    ]);
    expect(sharedUsages('ultra-ball')).toEqual([
      'Table de butin « Butin des berges »',
      'Table de butin « Butin d’élite »',
      'Article de boutique « ultra-ball »',
      'Lot de coffre « bronze-ultra-ball-x20 »',
      'Lot de coffre « silver-ultra-ball-x20 »',
      'Lot de coffre « gold-ultra-ball-x20 »',
    ]);
    expect(findUsages(seedContent, 'item', 'shiny-charm')).toEqual([]);
    expect(findUsages(seedContent, 'shopCategory', 'elevage')).toEqual([
      'Article de boutique « everstone »',
      'Article de boutique « destiny-knot »',
    ]);
    expect(findUsages(seedContent, 'trainer', 'ondine')).toEqual([
      'Condition de déblocage de « Article Hyper Ball (ultra-ball) »',
      'Condition de déblocage de « Lot de coffre Hyper Ball (bronze-ultra-ball-x20) »',
      'Condition de déblocage de « Lot de coffre Hyper Ball (silver-ultra-ball-x20) »',
    ]);
    expect(findUsages(seedContent, 'trainer', 'quete-electhor-volt')).toEqual([
      'Condition de déblocage de « Quête L’oiseau de foudre, étape 3 »',
    ]);
    // Conditions combinées : chaque brique compte.
    expect(findUsages(seedContent, 'trainer', 'karateka-kiyo')).toEqual([
      'Condition de déblocage de « Dojo Karaté »',
    ]);
    expect(findUsages(seedContent, 'quest', 'sulfura')).toEqual([
      'Dresseur de quête « Pyros »',
      'Condition de « Mont Braise »',
      'Condition de « Quête Le Pokémon génétique, étape 2 »',
    ]);
  });

  it('vérifie la boutique', () => {
    const bad = structuredClone(seedContent);
    bad.shopEntries[0]!.itemId = 'objet-inconnu';
    bad.shopEntries[1]!.categoryId = 'soins';
    bad.shopEntries[2]!.unlock = { type: 'trainerDefeated', trainerId: 'personne' };
    bad.shopEntries.push({ ...bad.shopEntries[3]! });
    const messages = contentIssues(bad)
      .filter((i) => i.severity === 'error' && i.entity === 'shopEntry')
      .map((i) => `${i.entityId}: ${i.message}`);
    expect(messages).toEqual([
      'ultra-ball: Identifiant d’article de boutique en double',
      'poke-ball: Objet « objet-inconnu » inconnu',
      'poke-ball-x10: Catégorie « soins » inconnue',
      'great-ball: Condition de déblocage : dresseur « personne » inconnu',
    ]);
  });

  it('refuse des dates de disponibilité inversées', () => {
    const bad = structuredClone(seedContent);
    bad.shopEntries[0]!.availableFrom = '2026-10-10T00:00:00Z';
    bad.shopEntries[0]!.availableUntil = '2026-10-01T00:00:00Z';
    expect(gameContentSchema.safeParse(bad).success).toBe(false);
  });

  it('vérifie les évolutions', () => {
    const bad = structuredClone(seedContent);
    bad.evolutionOverrides[0]!.methods[0]!.itemId = 'pierre-inconnue';
    bad.evolutionOverrides.push({ ...bad.evolutionOverrides[1]! });
    bad.balance.evolution.tradeItemId = 'cable-inconnu';
    const messages = contentIssues(bad)
      .filter((i) => i.severity === 'error')
      .map((i) => `${i.entity}:${i.entityId}: ${i.message}`);
    expect(messages).toEqual(
      expect.arrayContaining([
        'evolutionOverride:281-475: Surcharge d’évolution en double',
        'evolutionOverride:108-463: Objet « pierre-inconnue » inconnu',
        'balance:null: Évolutions : objet de remplacement de l’échange « cable-inconnu » inconnu',
      ]),
    );
    expect(findUsages(seedContent, 'item', 'linking-cord')).toEqual([
      'Table de butin « Souterrains — Cœur de la Terre »',
      'Article de boutique « linking-cord »',
      'Équilibrage : objet qui remplace l’échange',
      'Évolution « 588-589 »',
      'Évolution « 616-617 »',
    ]);
    expect(findUsages(seedContent, 'item', 'dawn-stone')).toContain('Évolution « 281-475 »');
  });

  it('refuse une surcharge d’évolution mal identifiée ou sans méthode', () => {
    const bad = structuredClone(seedContent);
    bad.evolutionOverrides[0]!.id = '1-2';
    expect(gameContentSchema.safeParse(bad).success).toBe(false);
    const empty = structuredClone(seedContent);
    empty.evolutionOverrides[0]!.methods = [];
    expect(gameContentSchema.safeParse(empty).success).toBe(false);
    empty.evolutionOverrides[0]!.enabled = false;
    expect(gameContentSchema.safeParse(empty).success).toBe(true);
  });

  it('réserve les étapes de quête aux dresseurs de la quête', () => {
    // Aucun dresseur ordinaire (Champion…) dans les étapes du seed.
    for (const q of seedContent.quests) {
      for (const s of q.steps) {
        if (s.condition.type !== 'trainerDefeated') continue;
        const { trainerId } = s.condition;
        expect(seedContent.trainers.find((t) => t.id === trainerId)?.questId).toBe(q.id);
      }
    }
    const bad = structuredClone(seedContent);
    const electhor = bad.quests.find((q) => q.id === 'electhor')!;
    electhor.steps[2]!.condition = { type: 'trainerDefeated', trainerId: 'major-bob' };
    const volt = bad.trainers.find((t) => t.id === 'quete-electhor-volt')!;
    volt.repeatable = true;
    volt.badge = { name: 'Badge Volt', image: null };
    const issues = contentIssues(bad).map((i) => `${i.severity}:${i.entityId}: ${i.message}`);
    expect(issues).toEqual(
      expect.arrayContaining([
        'error:electhor: Étape 3 : « Major Bob » n’est pas un dresseur de cette quête',
        'warning:quete-electhor-volt: Aucune étape de la quête « L’oiseau de foudre » ne demande de le battre : il n’apparaîtra jamais',
        'error:quete-electhor-volt: Un dresseur de quête ne se bat qu’une fois',
        'error:quete-electhor-volt: Un dresseur de quête ne donne pas de badge',
      ]),
    );
    expect(findUsages(seedContent, 'quest', 'electhor')).toContain('Dresseur de quête « Volt »');
  });

  it('vérifie les collections', () => {
    const bad = structuredClone(seedContent);
    bad.collections[2]!.rewards.items.push({ itemId: 'objet-inconnu', quantity: 1 });
    bad.collections[0]!.speciesIds.push(9999);
    bad.collections[0]!.formIds.push(999_999);
    bad.collections[0]!.regionId = 'orre';
    bad.collections[1]!.rewards.expeditionSlots = 6;
    const issues = contentIssues(bad).map((i) => `${i.severity}:${i.entityId}: ${i.message}`);
    expect(issues).toEqual(
      expect.arrayContaining([
        `error:${bad.collections[2]!.id}: Récompense : objet « objet-inconnu » inconnu`,
        'error:formes-pikachu: Espèces inconnues : 9999',
        'error:formes-pikachu: Formes inconnues : 999999',
        'error:formes-pikachu: Région « orre » inconnue',
        'warning:null: Progression : 2 emplacement(s) d’expédition au-delà du maximum (sans effet)',
      ]),
    );
    expect(findUsages(seedContent, 'region', 'kanto')).toContain(
      'Condition de déblocage de « Emplacements d’expédition (+1) »',
    );
  });

  it('vérifie les formes des rencontres, dresseurs et récompenses', () => {
    const bad = structuredClone(seedContent);
    const alolanVulpix = formIdOf('vulpix-alola');
    bad.zones[0]!.encounters[0]!.formId = alolanVulpix; // Rattata
    bad.trainers[0]!.team[0]!.formId = 999_999;
    const messages = contentIssues(bad)
      .filter((i) => i.severity === 'error')
      .map((i) => `${i.entityId}: ${i.message}`);
    expect(messages).toEqual([
      expect.stringMatching(/^route-1: Goupix d.Alola n'est pas une forme de l'espèce 19$/),
      'gamin-tom: Forme 999999 inconnue',
    ]);
    // Le contenu de test utilise des formes régionales valides.
    expect(seedContent.zones.some((z) => z.encounters.some((e) => e.formId))).toBe(true);
  });

  it('vérifie les quêtes et leurs références', () => {
    const bad = structuredClone(seedContent);
    const artikodin = bad.quests.find((q) => q.id === 'artikodin');
    const electhor = bad.quests.find((q) => q.id === 'electhor');
    artikodin!.unlock = { type: 'questCompleted', questId: 'artikodin' };
    artikodin!.steps[0]!.condition = {
      type: 'catchPokemon',
      count: 3,
      pokemonType: 'water',
      speciesId: 25,
      zoneId: 'atlantide',
    };
    artikodin!.steps[2]!.condition = {
      type: 'expedition',
      zoneId: 'atlantide',
      count: 1,
      memberType: 'glace',
      memberCount: 2,
      minMemberPower: 0,
      speciesIds: [9999],
      weathers: [],
      timeOfDay: null,
    };
    artikodin!.steps[1]!.condition = {
      type: 'questItem',
      itemId: 'potion-magique',
      count: 1,
      zoneId: 'iles-ecume',
      chance: 5,
      memberType: null,
      memberCount: 0,
      minMemberPower: 0,
      speciesIds: [],
      weathers: [],
      timeOfDay: null,
    };
    artikodin!.rewards.pokemon.push({
      speciesId: 9999,
      level: 50,
      perfectIvs: 3,
      battle: legendaryBattle({ requiredTypes: [{ type: 'feu', count: 1 }] }),
      roaming: null,
    });
    electhor!.unlock = { type: 'questStepsDone', questId: 'sulfura', count: 6 };
    bad.items.find((i) => i.id === 'adamant-mint')!.effects = [{ type: 'mint', nature: 'grognon' }];
    const messages = contentIssues(bad)
      .filter((i) => i.severity === 'error')
      .map((i) => `${i.entityId}: ${i.message}`);
    expect(messages).toEqual(
      expect.arrayContaining([
        'artikodin: Condition de déblocage : la quête dépend d’elle-même',
        'artikodin: Étape 1 : zone « atlantide » inconnue',
        'artikodin: Étape 1 : Pikachu n’est pas du type demandé',
        'artikodin: Étape 3 : zone « atlantide » inconnue',
        'artikodin: Étape 3 : type « glace » inconnu',
        'artikodin: Étape 3 : espèce 9999 inconnue',
        'artikodin: Étape 2 : objet « potion-magique » inconnu',
        'artikodin: Récompense : espèce 9999 inconnue',
        'artikodin: Type « feu » inconnu',
        'electhor: Condition de déblocage : 6 étape(s) requise(s), la quête « L’oiseau de feu » en a 5',
        'adamant-mint: Aromate : nature « grognon » inconnue',
      ]),
    );
    expect(findUsages(seedContent, 'quest', 'mewtwo')).toEqual([
      'Dresseur de quête « Kessler »',
      'Condition de « Grotte Azurée »',
      'Condition de « Le Pokémon fabuleux »',
      'Condition de « L’oiseau aux pas de feu »',
      'Condition de « L’oiseau aux flammes sombres »',
    ]);
    expect(findUsages(seedContent, 'zone', 'iles-ecume')).toEqual([
      'Dresseur « Neige »',
      'Quête L’oiseau des glaces, étape 2',
      'Quête L’oiseau des glaces, étape 4',
      'Quête L’oiseau des glaces, étape 5',
    ]);
    expect(findUsages(seedContent, 'item', 'gold-bottle-cap')).toEqual([
      'Article de boutique « gold-bottle-cap »',
      'Quête « Le Pokémon génétique »',
      'Quête « Le Pokémon fabuleux »',
      'Quête « Le gardien des mers »',
      'Quête « L’oiseau arc-en-ciel »',
      'Quête « Le voyageur du temps »',
      'Quête « Le maître des océans »',
      'Quête « Le maître des continents »',
      'Quête « Le gardien du ciel »',
      'Quête « Le colosse originel »',
      'Quête « Le maître du temps »',
      'Quête « Le maître de l’espace »',
      'Quête « Le banni du monde »',
      'Quête « Le Pokémon Alpha »',
      'Quête « Le héros de l’idéal »',
      'Quête « Le héros de la vérité »',
      'Quête « Le dragon vide »',
      'Quête « L’arbre de vie »',
      'Quête « Le cocon de destruction »',
      'Quête « Le gardien de l’équilibre »',
      'Lot de coffre « gold-gold-bottle-cap »',
    ]);
  });
});

describe('quêtes légendaires', () => {
  it('ouvrent leur zone à l’étape prévue', () => {
    for (const [questId, { zoneId, count }] of Object.entries(QUEST_ZONE_STEPS)) {
      const zone = seedContent.zones.find((z) => z.id === zoneId)!;
      expect(zone.unlock).toEqual({ type: 'questStepsDone', questId, count });
      const quest = seedContent.quests.find((q) => q.id === questId)!;
      expect(count).toBeLessThan(quest.steps.length);
    }
  });

  it('racontent une histoire : chaque étape a son dénouement', () => {
    for (const quest of seedContent.quests) {
      for (const step of quest.steps) expect(step.outcome.length).toBeGreaterThan(20);
    }
  });

  it('ont des objets de quête invendables, trouvés pendant une seule étape', () => {
    const used = seedContent.quests.flatMap((q) =>
      q.steps.flatMap((s) => (s.condition.type === 'questItem' ? [s.condition.itemId] : [])),
    );
    expect(new Set(used).size).toBe(used.length);
    for (const item of seedContent.items.filter((i) => i.category === 'quest')) {
      expect(item.sellPrice).toBeNull();
      expect(used).toContain(item.id);
    }
  });
});

describe('Pokémon évolués en expédition', () => {
  // Les régions de test d'`expansion.ts` en sont exemptées ; une région qui reçoit son propre
  // fichier (comme Hoenn) passe sous ces règles.
  const handMade = seedContent.regions.filter((r) => !expansionRegions.some((x) => x.id === r.id));
  const zonesOf = (regionId: string) => seedContent.zones.filter((z) => z.regionId === regionId);

  it('suivent les règles dans chaque région écrite à la main', () => {
    expect(handMade.map((r) => r.id)).toEqual(
      expect.arrayContaining(['kanto', 'johto', 'hoenn', 'sinnoh', 'unys', 'kalos']),
    );
    for (const region of handMade) {
      expect(expeditionRuleIssues(region.id, zonesOf(region.id)), region.id).toEqual([]);
    }
  });

  it('n’ont que des exceptions encore utiles', () => {
    for (const x of EXPEDITION_RULE_EXCEPTIONS) {
      const zones = zonesOf(x.regionId).filter((z) =>
        z.encounters.some((e) => e.speciesId === x.speciesId && !e.formId),
      );
      expect(zones.length, `${x.regionId} ${x.speciesId}`).toBe(x.zones);
    }
  });

  it('comptent les stades sans les bébés et repèrent les évolutions par objet', () => {
    expect([10, 11, 12].map(evolutionStage)).toEqual([1, 2, 3]); // Chenipan, Chrysacier, Papilusion
    expect([143, 124, 25, 26].map(evolutionStage)).toEqual([1, 1, 1, 2]); // Ronflex, Lippoutou…
    expect([26, 65, 20, 17].map(evolvesOnlyWithItem)).toEqual([true, true, false, false]);
  });

  it('signalent une forme finale dans deux zones et un troisième stade', () => {
    const zone = (id: string, speciesIds: number[]): Zone => ({
      ...zonesOf('kanto')[0]!,
      id,
      encounters: speciesIds.map((speciesId) => ({
        speciesId,
        weight: 5,
        minLevel: 5,
        maxLevel: 9,
      })),
    });
    const issues = expeditionRuleIssues('test', [zone('a', [20, 17, 12]), zone('b', [20, 17])]);
    expect(issues).toEqual([
      'Papilusion (a) : troisième stade',
      'Rattatac : forme finale dans 2 zones (a, b)',
    ]);
  });
});
