import { describe, expect, it } from 'vitest';
import type { AbilityEffect, AbilityParam, GameAbility } from '@poke/content';
import {
  canDig,
  digBonuses,
  digCount,
  digPreview,
  digRoute,
  digStops,
  isValidDigDuration,
  isValidDigRoute,
  minDigMinutes,
  noDigBonuses,
  openTierIds,
  resolveDig,
  undergroundLevels,
  undergroundZones,
  zoneDigCounts,
  zoneIndexAt,
} from './underground';
import { formIdByName } from './forms';
import { testContext } from './test-helpers';

const ctx = testContext();
/** Équipe de `n` Pokémon sans bonus de talent. */
const team = (n: number) => noDigBonuses(n);
const ALL_TIERS = ['galeries', 'profondeurs', 'coeur'];
/** Seconde zone ouverte à tous de chaque palier, à choisir à la place de celle par défaut. */
const [GROTTE, CAVERNES, FAILLE] = ['grotte-cristalline', 'cavernes-oubliees', 'faille-magmatique'];
/** Zones ouvertes sans aucune quête, dans l'ordre des paliers. */
const OPEN_TIERS = ['galeries', GROTTE, 'profondeurs', CAVERNES, 'coeur', FAILLE];
const noProgress = {
  caughtSpeciesIds: new Set<number>(),
  defeatedTrainerIds: new Set<string>(),
  eggsHatched: 0,
};

describe('Souterrains', () => {
  it('n’accepte que les Pokémon du type exigé, forme comprise', () => {
    expect(canDig(ctx, { speciesId: 50 })).toBe(true); // Taupiqueur
    expect(canDig(ctx, { speciesId: 27 })).toBe(true); // Sabelette
    expect(canDig(ctx, { speciesId: 25 })).toBe(false); // Pikachu
    // Sabelette d'Alola : Glace et Acier, pas Sol.
    const alolan = formIdByName(27, 'sandshrew-alola');
    expect(alolan).toBeTypeOf('number');
    expect(canDig(ctx, { speciesId: 27, formId: alolan })).toBe(false);
  });

  it('borne la durée choisie', () => {
    expect(isValidDigDuration(ctx, 60, [])).toBe(true);
    expect(isValidDigDuration(ctx, 1440, [])).toBe(true);
    expect(isValidDigDuration(ctx, 59, [])).toBe(false);
    expect(isValidDigDuration(ctx, 1441, [])).toBe(false);
    expect(isValidDigDuration(ctx, 90.5, [])).toBe(false);
  });

  it('compte un coup de pioche par Pokémon et par heure entière', () => {
    expect(digCount(ctx, 60, team(1))).toBe(1);
    expect(digCount(ctx, 119, team(3))).toBe(3);
    expect(digCount(ctx, 480, team(3))).toBe(24);
  });

  it('découpe la fouille en zones, une par palier, de la minute 0 à la durée maximale', () => {
    const zones = undergroundZones(ctx.balance.underground);
    expect(zones.map((z) => [z.tiers.map((t) => t.id), z.from, z.to])).toEqual([
      [['galeries'], 0, 120],
      [['profondeurs'], 120, 600],
      [['coeur'], 600, 1440],
    ]);
    expect(zoneIndexAt(zones, 0)).toBe(0);
    expect(zoneIndexAt(zones, 119)).toBe(0);
    expect(zoneIndexAt(zones, 120)).toBe(1);
    expect(zoneIndexAt(zones, 5000)).toBe(2);
  });

  it('ajoute une étape vide avant le premier palier, une zone par palier sur le parcours', () => {
    const tier = (id: string, level: number, minMinutes: number) => ({
      id,
      name: id,
      level,
      minMinutes,
      lootTableId: id,
    });
    const settings = {
      maxMinutes: 1440,
      tiers: [tier('b', 1, 240), tier('a', 1, 240), tier('tard', 2, 1440)],
    };
    const steps = (route?: string[]) =>
      undergroundZones(settings, 0, route).map((z) => [z.tiers.map((t) => t.id), z.from, z.to]);
    // Par défaut, la première zone du palier ; l'autre si le parcours la choisit.
    expect(steps()).toEqual([
      [[], 0, 240],
      [['b'], 240, 1440],
    ]);
    expect(steps(['a'])).toEqual([
      [[], 0, 240],
      [['a'], 240, 1440],
    ]);
    expect(undergroundLevels(settings).map((l) => [l.level, l.minMinutes, l.tiers.length])).toEqual(
      [
        [1, 240, 2],
        [2, 1440, 1],
      ],
    );
  });

  it('donne chaque coup de pioche dans la zone où sont les Pokémon à ce moment', () => {
    // Coups de pioche aux minutes 0, 60 (Galeries), 120 à 540 (Profondeurs), 600… (Cœur).
    expect(zoneDigCounts(ctx, 60, team(1))).toEqual([1, 0, 0]);
    expect(zoneDigCounts(ctx, 120, team(1))).toEqual([2, 0, 0]);
    expect(zoneDigCounts(ctx, 600, team(3))).toEqual([6, 24, 0]);
    expect(zoneDigCounts(ctx, 1440, team(3))).toEqual([6, 24, 42]);
    expect(zoneDigCounts(ctx, 1440, team(0))).toEqual([0, 0, 0]);
  });

  it('ouvre un palier selon sa condition', () => {
    const gated = testContext((c) => {
      c.balance.underground.tiers.find((t) => t.id === 'coeur')!.unlock = {
        type: 'eggsHatched',
        count: 3,
      };
    });
    expect(openTierIds(gated, noProgress)).toEqual([
      'galeries',
      GROTTE,
      'profondeurs',
      CAVERNES,
      FAILLE,
    ]);
    expect(openTierIds(gated, { ...noProgress, eggsHatched: 3 })).toEqual(OPEN_TIERS);
  });

  it('tire le butin à partir de la graine, dans les seules zones traversées', () => {
    const plan = { seed: 7, minutes: 1440, bonuses: team(3), tierIds: ALL_TIERS };
    const loot = resolveDig(ctx, plan);
    expect(resolveDig(ctx, plan)).toEqual(loot);
    expect(loot.length).toBeGreaterThan(0);

    const short = { ...plan, minutes: 120 };
    const firstTier = new Set(
      ctx.lootTable('butin-souterrains-galeries')!.entries.map((e) => e.itemId),
    );
    for (let seed = 0; seed < 50; seed++) {
      for (const s of resolveDig(ctx, { ...short, seed }))
        expect(firstTier.has(s.itemId)).toBe(true);
    }
  });

  it('ne tire plus dans une zone une fois les Pokémon descendus plus bas', () => {
    const core = new Set(ctx.lootTable('butin-souterrains-coeur')!.entries.map((e) => e.itemId));
    const upper = new Set(
      ['butin-souterrains-galeries', 'butin-souterrains-profondeurs'].flatMap((id) =>
        ctx.lootTable(id)!.entries.map((e) => e.itemId),
      ),
    );
    let coreFound = 0;
    for (let seed = 0; seed < 100; seed++) {
      // Galeries fermées : rien n'y est trouvé, même pendant les deux premières heures.
      for (const s of resolveDig(ctx, {
        seed,
        minutes: 1440,
        bonuses: team(3),
        tierIds: ['coeur'],
      })) {
        expect(core.has(s.itemId)).toBe(true);
        coreFound += s.quantity;
      }
      // Dix heures : Galeries puis Profondeurs, jamais le Cœur de la Terre.
      for (const s of resolveDig(ctx, {
        seed,
        minutes: 600,
        bonuses: team(3),
        tierIds: ALL_TIERS,
      })) {
        expect(upper.has(s.itemId)).toBe(true);
      }
    }
    expect(coreFound).toBeGreaterThan(0);
  });

  it('rapporte plus d’objets quand la fouille dure plus longtemps', () => {
    const total = (minutes: number) => {
      let n = 0;
      for (let seed = 0; seed < 200; seed++) {
        for (const s of resolveDig(ctx, { seed, minutes, bonuses: team(3), tierIds: ALL_TIERS })) {
          n += s.quantity;
        }
      }
      return n;
    };
    expect(total(1440)).toBeGreaterThan(total(120) * 3);
  });

  it('donne la chance de trouver chaque objet au moins une fois', () => {
    const preview = digPreview(ctx, 240, team(2), ALL_TIERS);
    expect(preview.map((p) => [p.tier.id, p.reached, p.digs])).toEqual([
      ['galeries', true, 4],
      ['profondeurs', true, 4],
      ['coeur', false, 0],
    ]);
    // 4 coups de pioche dans les Galeries, à 2 % chacun.
    expect(preview[0]!.items[0]!.probability).toBeCloseTo(1 - 0.98 ** 4);
    expect(preview[2]!.items.every((i) => i.probability === 0)).toBe(true);
  });
});

describe('Souterrains : talents', () => {
  const talents = testContext((c) => {
    const set = (id: string, effects: GameAbility['effects']) => {
      c.abilities = [...c.abilities.filter((a) => a.id !== id), { id, description: '', effects }];
    };
    const mod = (param: AbilityParam, value: number, scope: 'self' | 'team'): AbilityEffect => ({
      type: 'modifier',
      param,
      value,
      scope,
      conditions: [],
    });
    set('arena-trap', [mod('digRate', 50, 'self')]);
    set('sand-rush', [mod('digDescent', 50, 'team')]);
    set('solid-rock', [{ type: 'keepDigOnRecall', conditions: [] }]);
  });
  const holder = (ability: string) => ({ speciesId: 50, formId: null, ability });

  it('donne la cadence à son seul porteur, et additionne les descentes', () => {
    const bonuses = digBonuses(talents, [
      holder('arena-trap'),
      holder('sand-rush'),
      holder('sand-rush'),
    ]);
    expect(bonuses).toEqual({ rates: [50, 0, 0], descent: 100, keepOnRecall: false });
    expect(digBonuses(talents, [holder('solid-rock')]).keepOnRecall).toBe(true);
    expect(digBonuses(talents, [holder('static')])).toEqual(noDigBonuses(1));
  });

  it('donne plus de coups de pioche au Pokémon plus rapide', () => {
    // +50 % : un coup de pioche toutes les 40 min (40, 80, 120 dans les Galeries).
    const fast = { ...team(2), rates: [50, 0] };
    expect(digCount(ctx, 120, fast)).toBe(3 + 2);
    expect(zoneDigCounts(ctx, 240, fast)).toEqual([3 + 2, 3 + 2, 0]);
    // Un coup de pioche ne compte qu'au bout de son intervalle.
    expect(digCount(ctx, 119, { ...team(1), rates: [50] })).toBe(2);
  });

  it('fait atteindre chaque zone plus tôt, arrondi à la minute supérieure', () => {
    const span = (descent: number) =>
      undergroundZones(ctx.balance.underground, descent).map((z) => [z.from, z.to]);
    expect(span(50)).toEqual([
      [0, 80],
      [80, 400],
      [400, 1440],
    ]);
    expect(span(10)).toEqual([
      [0, 110],
      [110, 546],
      [546, 1440],
    ]);
    // Trois Ruée Sable (+150 %) : le Cœur de la Terre dès 4 h.
    expect(span(150)[2]).toEqual([240, 1440]);
    // Une zone atteinte trop tard pour la durée maximale disparaît ; plus vite, elle revient.
    const late = {
      maxMinutes: 600,
      tiers: [
        { id: 'a', name: 'a', level: 1, minMinutes: 0, lootTableId: 'a' },
        { id: 'b', name: 'b', level: 2, minMinutes: 800, lootTableId: 'b' },
      ],
    };
    expect(undergroundZones(late)).toHaveLength(1);
    expect(undergroundZones(late, 100)).toHaveLength(2);
  });

  it('arrête l’ascenseur à chaque coup de pioche de l’équipe, sans tenir compte de la descente', () => {
    const hours = Array.from({ length: 24 }, (_, i) => (i + 1) * 60);
    expect(digStops(ctx, [])).toEqual(hours);
    expect(digStops(ctx, [0, 0])).toEqual(hours);
    // +50 % : toutes les 40 min, dès 40 min (avant la durée minimale d'une heure).
    const fast = digStops(ctx, [50]);
    expect(fast.slice(0, 4)).toEqual([40, 80, 120, 160]);
    expect(fast.at(-1)).toBe(1440);
    // Piège Sable (+33 %, 45,1 min) : la plus courte durée entière qui compte chaque coup, sans
    // arrêt à 1 h ni à 24 h, où aucun coup ne tombe.
    const trap = digStops(ctx, [33]);
    expect(trap.slice(0, 4)).toEqual([46, 91, 136, 181]);
    expect(trap).not.toContain(60);
    expect(trap.at(-1)).toBe(1399);
    for (const m of trap) {
      expect(digCount(ctx, m, { ...team(1), rates: [33] })).toBe(
        digCount(ctx, m - 1, { ...team(1), rates: [33] }) + 1,
      );
    }
    // Deux cadences : les arrêts des deux, une seule fois chacun.
    expect(digStops(ctx, [0, 50]).slice(0, 5)).toEqual([40, 60, 80, 120, 160]);
  });

  it('avance la durée la plus courte au premier coup de pioche du plus rapide', () => {
    expect(minDigMinutes(ctx, [])).toBe(60);
    expect(minDigMinutes(ctx, [0, 33])).toBe(46);
    expect(isValidDigDuration(ctx, 46, [0, 33])).toBe(true);
    expect(isValidDigDuration(ctx, 45, [0, 33])).toBe(false);
    expect(isValidDigDuration(ctx, 46, [])).toBe(false);
    expect(isValidDigDuration(ctx, 1441, [33])).toBe(false);
  });

  it('compte un coup de pioche dans la zone atteinte avant qu’il tombe', () => {
    // Ruée Sable (+50 %) : Profondeurs à 80 min, Cœur de la Terre à 400.
    const rush = { ...team(1), descent: 50 };
    expect(zoneDigCounts(ctx, 120, rush)).toEqual([1, 1, 0]);
    expect(zoneDigCounts(ctx, 180, rush)).toEqual([1, 2, 0]);
    expect(zoneDigCounts(ctx, 420, rush)).toEqual([1, 5, 1]);
    // Sans descente, un coup qui tombe pile à l'entrée d'une zone compte dans la précédente.
    expect(zoneDigCounts(ctx, 180, team(1))).toEqual([2, 1, 0]);
  });

  it('tire dans le Cœur de la Terre plus tôt avec la descente', () => {
    const core = new Set(ctx.lootTable('butin-souterrains-coeur')!.entries.map((e) => e.itemId));
    // Zones à 48 et 240 min : aucun coup ne tombe dans les Galeries, traversées en 48 min.
    const deep = { ...team(3), descent: 150 };
    expect(zoneDigCounts(ctx, 600, deep)).toEqual([0, 3 * 4, 3 * 6]);
    let coreFound = 0;
    for (let seed = 0; seed < 100; seed++) {
      for (const s of resolveDig(ctx, { seed, minutes: 600, bonuses: deep, tierIds: ALL_TIERS })) {
        if (core.has(s.itemId)) coreFound += s.quantity;
      }
    }
    expect(coreFound).toBeGreaterThan(0);
  });

  describe('parcours : une zone par palier (Strates Originelles au palier 3)', () => {
    const STRATES = 'strates-originelles';
    const plates = new Set(
      ctx.lootTable('butin-souterrains-strates')!.entries.map((e) => e.itemId),
    );
    // Objets du seul Cœur de la Terre (la Peau Métal est aussi dans les Profondeurs).
    const shallower = new Set(
      ['butin-souterrains-galeries', 'butin-souterrains-profondeurs'].flatMap((id) =>
        ctx.lootTable(id)!.entries.map((e) => e.itemId),
      ),
    );
    const core = new Set(
      ctx
        .lootTable('butin-souterrains-coeur')!
        .entries.map((e) => e.itemId)
        .filter((id) => !shallower.has(id)),
    );

    it('prend le Cœur de la Terre par défaut, les Strates quand le parcours les choisit', () => {
      const settings = ctx.balance.underground;
      expect(undergroundLevels(settings).map((l) => l.tiers.map((t) => t.id))).toEqual([
        ['galeries', GROTTE],
        ['profondeurs', CAVERNES, 'laboratoire-charon'],
        ['coeur', FAILLE, STRATES, 'atelier-plasma', 'nid-cellules'],
      ]);
      expect(digRoute(settings).map((t) => t.id)).toEqual(ALL_TIERS);
      expect(digRoute(settings, [STRATES]).map((t) => t.id)).toEqual([
        'galeries',
        'profondeurs',
        STRATES,
      ]);
      // Parcours complet ou zone inconnue : chaque palier sans choix connu prend sa zone par défaut.
      expect(digRoute(settings, ['galeries', 'profondeurs', 'coeur']).map((t) => t.id)).toEqual(
        ALL_TIERS,
      );
      expect(digRoute(settings, ['inconnue']).map((t) => t.id)).toEqual(ALL_TIERS);
      const zones = undergroundZones(settings, 0, [STRATES]);
      expect(zones.map((z) => [z.tiers.map((t) => t.id), z.from, z.to])).toEqual([
        [['galeries'], 0, 120],
        [['profondeurs'], 120, 600],
        [[STRATES], 600, 1440],
      ]);
      expect(zoneDigCounts(ctx, 1440, team(3), [STRATES])).toEqual([6, 24, 42]);
    });

    it('n’accepte que des zones ouvertes (ou par défaut), une par palier', () => {
      const open = [...ALL_TIERS, STRATES];
      expect(isValidDigRoute(ctx, [], ALL_TIERS)).toBe(true);
      expect(isValidDigRoute(ctx, ['galeries', 'profondeurs', 'coeur'], ALL_TIERS)).toBe(true);
      expect(isValidDigRoute(ctx, [STRATES], ALL_TIERS)).toBe(false);
      expect(isValidDigRoute(ctx, ['galeries', STRATES], open)).toBe(true);
      // Deux zones du même palier, ou une zone inconnue : refusé.
      expect(isValidDigRoute(ctx, ['coeur', STRATES], open)).toBe(false);
      expect(isValidDigRoute(ctx, ['inconnue'], ['inconnue'])).toBe(false);
      // La zone par défaut se traverse même fermée (elle ne rapporte alors rien).
      expect(isValidDigRoute(ctx, ['coeur'], ['galeries'])).toBe(true);
    });

    it('ouvre les Strates avec la quête des Plaques d’Arceus', () => {
      const done = new Map([['plaques-arceus', ctx.quest('plaques-arceus')!.steps.length]]);
      expect(openTierIds(ctx, noProgress)).toEqual(OPEN_TIERS);
      expect(openTierIds(ctx, { ...noProgress, questSteps: done })).toEqual([
        ...OPEN_TIERS,
        STRATES,
      ]);
    });

    it('tire les Plaques au lieu des objets du Cœur de la Terre', () => {
      const open = [...ALL_TIERS, STRATES];
      let platesFound = 0;
      for (let seed = 0; seed < 50; seed++) {
        const plan = { seed, minutes: 1440, bonuses: team(3), tierIds: open };
        for (const s of resolveDig(ctx, { ...plan, route: [STRATES] })) {
          expect(core.has(s.itemId)).toBe(false);
          if (plates.has(s.itemId)) platesFound += s.quantity;
        }
        // Sans les choisir, rien des Strates ; choisies mais fermées au départ, rien non plus.
        for (const s of resolveDig(ctx, plan)) expect(plates.has(s.itemId)).toBe(false);
        const closed = { ...plan, tierIds: ALL_TIERS, route: [STRATES] };
        for (const s of resolveDig(ctx, closed)) {
          expect(core.has(s.itemId) || plates.has(s.itemId)).toBe(false);
        }
      }
      expect(platesFound).toBeGreaterThan(0);
      expect(plates.size).toBe(17);
    });

    it('montre dans l’aperçu les zones du parcours choisi', () => {
      const open = [...ALL_TIERS, STRATES];
      const ids = (route: string[]) =>
        digPreview(ctx, 1440, team(3), open, route).map((p) => p.tier.id);
      expect(ids([])).toEqual(ALL_TIERS);
      expect(ids([STRATES])).toEqual(['galeries', 'profondeurs', STRATES]);
      const strates = digPreview(ctx, 1440, team(3), open, [STRATES])[2]!;
      expect(strates.digs).toBe(42);
      expect(strates.items).toHaveLength(17);
    });
  });

  describe('Laboratoire de Charon : les appareils de Motisma au palier 2', () => {
    const LAB = 'laboratoire-charon';
    const appliances = new Set(
      ctx.lootTable('butin-souterrains-labo-charon')!.entries.map((e) => e.itemId),
    );
    const open = [...ALL_TIERS, LAB];

    it('s’ouvre avec la quête des appareils de Motisma, qui ne donne plus d’appareil', () => {
      const quest = ctx.quest('motisma')!;
      expect(quest.rewards.items).toEqual([]);
      expect(quest.rewards.currency).toBe(0);
      const done = new Map([['motisma', quest.steps.length]]);
      expect(openTierIds(ctx, { ...noProgress, questSteps: done })).toEqual([
        'galeries',
        GROTTE,
        'profondeurs',
        CAVERNES,
        LAB,
        'coeur',
        FAILLE,
      ]);
      expect(appliances).toEqual(
        new Set(['micro-ondes', 'lave-linge', 'refrigerateur', 'ventilateur', 'tondeuse']),
      );
    });

    it('remplace les Profondeurs dans le parcours, avec la même durée', () => {
      const settings = ctx.balance.underground;
      expect(digRoute(settings, [LAB]).map((t) => t.id)).toEqual(['galeries', LAB, 'coeur']);
      expect(isValidDigRoute(ctx, [LAB], ALL_TIERS)).toBe(false);
      expect(isValidDigRoute(ctx, [LAB], open)).toBe(true);
      expect(isValidDigRoute(ctx, ['profondeurs', LAB], open)).toBe(false);
      const lab = digPreview(ctx, 1440, team(3), open, [LAB])[1]!;
      expect(lab.digs).toBe(24);
      expect(lab.items).toHaveLength(5);
    });

    it('tire les appareils au lieu des objets tenus, seulement quand on le choisit', () => {
      let found = 0;
      for (let seed = 0; seed < 50; seed++) {
        const plan = { seed, minutes: 1440, bonuses: team(3), tierIds: open };
        for (const s of resolveDig(ctx, { ...plan, route: [LAB] })) {
          if (appliances.has(s.itemId)) found += s.quantity;
        }
        for (const s of resolveDig(ctx, plan)) expect(appliances.has(s.itemId)).toBe(false);
        const closed = { ...plan, tierIds: ALL_TIERS, route: [LAB] };
        for (const s of resolveDig(ctx, closed)) expect(appliances.has(s.itemId)).toBe(false);
      }
      expect(found).toBeGreaterThan(0);
    });
  });

  describe('Atelier Plasma : les Modules de Genesect au palier 3', () => {
    const WORKSHOP = 'atelier-plasma';
    const drives = new Set(
      ctx.lootTable('butin-souterrains-atelier-plasma')!.entries.map((e) => e.itemId),
    );
    const open = [...ALL_TIERS, WORKSHOP];

    it('s’ouvre avec la quête des Modules de Genesect, qui ne donne plus de module', () => {
      const quest = ctx.quest('genesect-modules')!;
      expect(quest.rewards.items).toEqual([]);
      expect(quest.rewards.currency).toBe(0);
      const done = new Map([['genesect-modules', quest.steps.length]]);
      expect(openTierIds(ctx, { ...noProgress, questSteps: done })).toEqual([
        ...OPEN_TIERS,
        WORKSHOP,
      ]);
      expect(drives).toEqual(new Set(['douse-drive', 'shock-drive', 'burn-drive', 'chill-drive']));
    });

    it('remplace le Cœur de la Terre dans le parcours, avec la même durée', () => {
      const settings = ctx.balance.underground;
      expect(digRoute(settings, [WORKSHOP]).map((t) => t.id)).toEqual([
        'galeries',
        'profondeurs',
        WORKSHOP,
      ]);
      expect(isValidDigRoute(ctx, [WORKSHOP], ALL_TIERS)).toBe(false);
      expect(isValidDigRoute(ctx, [WORKSHOP], open)).toBe(true);
      expect(isValidDigRoute(ctx, ['coeur', WORKSHOP], open)).toBe(false);
      const workshop = digPreview(ctx, 1440, team(3), open, [WORKSHOP])[2]!;
      expect(workshop.digs).toBe(42);
      expect(workshop.items).toHaveLength(4);
    });

    it('tire les Modules seulement quand on le choisit, et ouvert', () => {
      let found = 0;
      for (let seed = 0; seed < 50; seed++) {
        const plan = { seed, minutes: 1440, bonuses: team(3), tierIds: open };
        for (const s of resolveDig(ctx, { ...plan, route: [WORKSHOP] })) {
          if (drives.has(s.itemId)) found += s.quantity;
        }
        for (const s of resolveDig(ctx, plan)) expect(drives.has(s.itemId)).toBe(false);
        const closed = { ...plan, tierIds: ALL_TIERS, route: [WORKSHOP] };
        for (const s of resolveDig(ctx, closed)) expect(drives.has(s.itemId)).toBe(false);
      }
      expect(found).toBeGreaterThan(0);
    });
  });

  it('donne le même butin qu’avant les talents quand il n’y a aucun bonus', () => {
    const plan = { seed: 42, minutes: 1440, bonuses: team(3), tierIds: ALL_TIERS };
    const sameRates = { ...plan, bonuses: { ...team(3), keepOnRecall: true } };
    expect(resolveDig(ctx, sameRates)).toEqual(resolveDig(ctx, plan));
  });
});

describe('Souterrains : artefacts et fossiles mêlés aux zones', () => {
  const tableOf = (tierId: string) =>
    ctx.lootTable(ctx.balance.underground.tiers.find((t) => t.id === tierId)!.lootTableId)!;
  const levelOf = (tierId: string) =>
    ctx.balance.underground.tiers.find((t) => t.id === tierId)!.level;
  /**
   * Zones où se trouve chaque objet d'une catégorie (ou d'un effet), toutes zones confondues ; avec
   * `extras`, butins supplémentaires compris.
   */
  const zonesOf = (keep: (itemId: string) => boolean, extras = false) => {
    const zones = new Map<string, string[]>();
    for (const tier of ctx.balance.underground.tiers) {
      const tables = [
        tableOf(tier.id),
        ...(extras ? (tier.extraLoot ?? []).map((e) => ctx.lootTable(e.lootTableId)!) : []),
      ];
      for (const e of tables.flatMap((t) => t.entries)) {
        if (keep(e.itemId)) zones.set(e.itemId, [...(zones.get(e.itemId) ?? []), tier.id]);
      }
    }
    return zones;
  };

  it('n’a plus de zone réservée aux artefacts ou aux fossiles', () => {
    for (const tier of ctx.balance.underground.tiers) {
      const categories = new Set(tableOf(tier.id).entries.map((e) => ctx.item(e.itemId)?.category));
      expect([...categories]).not.toEqual(['artifact']);
      expect([...categories]).not.toEqual(['fossil']);
    }
  });

  it('place chaque artefact dans une seule zone ouverte à tous, plus profond s’il est plus cher', () => {
    const artifacts = ctx.content.items.filter((i) => i.category === 'artifact');
    const zones = zonesOf((id) => ctx.item(id)?.category === 'artifact');
    expect(zones.size).toBe(artifacts.length);
    const maxPrice = [0, 0, 0, 0];
    const minPrice = [Infinity, Infinity, Infinity, Infinity];
    for (const [id, [tierId, ...rest]] of zones) {
      expect(rest).toEqual([]);
      expect(OPEN_TIERS).toContain(tierId);
      const level = levelOf(tierId!);
      const price = ctx.item(id)!.sellPrice ?? 0;
      maxPrice[level] = Math.max(maxPrice[level]!, price);
      minPrice[level] = Math.min(minPrice[level]!, price);
    }
    expect(maxPrice[1]).toBeLessThanOrEqual(minPrice[2]!);
    expect(maxPrice[2]).toBeLessThanOrEqual(minPrice[3]!);
  });

  it('place les fossiles courants au palier 1, les rares au palier 2', () => {
    const fossils = ctx.content.items.filter((i) => i.effects.some((e) => e.type === 'fossil'));
    const zones = zonesOf((id) => fossils.some((f) => f.id === id), true);
    expect(zones.size).toBe(fossils.length);
    for (const [, tierIds] of zones) {
      expect(tierIds).toHaveLength(1);
      expect(OPEN_TIERS).toContain(tierIds[0]);
      expect([1, 2]).toContain(levelOf(tierIds[0]!));
    }
    expect(levelOf(zones.get('old-amber')![0]!)).toBe(2);
  });

  it('ne donne les fossiles d’Unys qu’une fois Unys débloquée', () => {
    const unys = (tierIds: string[]) =>
      digPreview(ctx, 1440, team(3), tierIds)
        .flatMap((z) => z.items.map((i) => i.itemId))
        .filter((id) => id === 'cover-fossil' || id === 'plume-fossil');
    const base = ['galeries', 'profondeurs', 'coeur'];
    expect(unys(base)).toEqual([]);
    expect(unys([...base, 'profondeurs-unys'])).toEqual(['cover-fossil']);
    expect(openTierIds(ctx, noProgress)).toEqual(OPEN_TIERS);
    const opened = { ...noProgress, openedRegionIds: new Set(['unys']) };
    expect(openTierIds(ctx, opened)).toEqual([
      ...OPEN_TIERS,
      'profondeurs-unys',
      'cavernes-oubliees-unys',
    ]);
    // Même règle pour ceux de Kalos.
    const kalos = { ...noProgress, openedRegionIds: new Set(['kalos']) };
    expect(openTierIds(ctx, kalos)).toEqual([
      ...OPEN_TIERS,
      'galeries-kalos',
      'grotte-cristalline-kalos',
      'profondeurs-kalos',
      'cavernes-oubliees-kalos',
    ]);
    const plan = { seed: 7, minutes: 1440, bonuses: team(3), tierIds: base };
    const found = (tierIds: string[]) =>
      Array.from({ length: 40 }, (_, s) => resolveDig(ctx, { ...plan, seed: s, tierIds }))
        .flat()
        .some((stack) => stack.itemId === 'cover-fossil');
    expect(found(base)).toBe(false);
    expect(found([...base, 'profondeurs-unys'])).toBe(true);
  });

  it('ne donne le Sachet Senteur et le Chantibonbon qu’une fois Kalos débloquée', () => {
    const held = (tierIds: string[], route: string[]) =>
      digPreview(ctx, 1440, team(3), tierIds, route)
        .flatMap((z) => z.items.map((i) => i.itemId))
        .filter((id) => id === 'sachet' || id === 'whipped-dream');
    const kalos = openTierIds(ctx, { ...noProgress, openedRegionIds: new Set(['kalos']) });
    expect(held(OPEN_TIERS, ['galeries'])).toEqual([]);
    expect(held(OPEN_TIERS, [GROTTE])).toEqual([]);
    expect(held(kalos, ['galeries'])).toEqual(['sachet']);
    expect(held(kalos, [GROTTE])).toEqual(['whipped-dream']);
  });

  it('sépare les pierres de Kanto des autres, les objets de type des autres objets tenus', () => {
    const stones = (tierId: string) =>
      tableOf(tierId)
        .entries.map((e) => e.itemId)
        .filter((id) => id.endsWith('-stone'));
    expect(stones('galeries')).toEqual([
      'fire-stone',
      'water-stone',
      'thunder-stone',
      'leaf-stone',
      'moon-stone',
    ]);
    expect(stones(GROTTE)).toHaveLength(5);
    const typeBonus = (tierId: string) =>
      tableOf(tierId).entries.filter((e) =>
        ctx.item(e.itemId)?.effects.some((x) => x.type === 'heldBonus' && x.bonus === 'typeDamage'),
      ).length;
    expect(typeBonus('profondeurs')).toBe(18);
    expect(typeBonus(CAVERNES)).toBe(0);
    expect(tableOf(CAVERNES).entries.map((e) => e.itemId)).toContain('odd-keystone');
  });

  it('se choisit au départ comme toute zone, pour les deux premières heures au palier 1', () => {
    expect(isValidDigRoute(ctx, [GROTTE, CAVERNES, FAILLE], OPEN_TIERS)).toBe(true);
    expect(digRoute(ctx.balance.underground, [GROTTE]).map((t) => t.id)).toEqual([
      GROTTE,
      'profondeurs',
      'coeur',
    ]);
    const [grotte] = digPreview(ctx, 1440, team(3), OPEN_TIERS, [GROTTE]);
    expect(grotte!.tier.id).toBe(GROTTE);
    expect(grotte!.digs).toBe(6);
  });
});
