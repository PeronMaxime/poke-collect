import { describe, expect, it } from 'vitest';
import { attackDamage, simulateDungeon } from './dungeon';
import type { DungeonFighter, DungeonSetup } from './dungeon';
import { applyTeamXp } from './expedition';
import { applyItemToPokemon } from './endgame';
import {
  heldBonusEffect,
  canHoldItem,
  heldBonusPercent,
  heldCopiesForLevel,
  heldHappinessGain,
  heldItemMaxLevel,
  heldItemType,
  heldTypeForm,
  heldMoneyMultiplier,
  heldTypeFormId,
  heldUpgradeCost,
  heldXpGain,
  takesHeldItemType,
  withHeldItem,
} from './held-items';
import { speciesForms } from '@poke/data';
import { createRng } from './rng';
import { member, testContext } from './test-helpers';

const ctx = testContext();
const settings = ctx.balance.combat;

function fighter(extra: Partial<DungeonFighter> = {}): DungeonFighter {
  return {
    speciesId: 19,
    formId: null,
    level: 50,
    isShiny: false,
    types: ['normal'],
    stats: {
      hp: 100,
      attack: 100,
      defense: 100,
      'special-attack': 100,
      'special-defense': 100,
      speed: 100,
    },
    maxHp: 100,
    attackType: 'normal',
    category: 'physical',
    ...extra,
  };
}

const MAX = { level: 5 };

describe('objets tenus : niveaux', () => {
  it('cinq niveaux, 20 exemplaires en tout pour le dernier', () => {
    expect(heldItemMaxLevel(ctx)).toBe(5);
    expect([1, 2, 3, 4].map((l) => heldUpgradeCost(ctx, l))).toEqual([2, 4, 5, 8]);
    expect(heldUpgradeCost(ctx, 5)).toBeNull();
    expect([1, 2, 3, 4, 5].map((l) => heldCopiesForLevel(ctx, l))).toEqual([1, 3, 7, 12, 20]);
  });

  it('une part égale du bonus par niveau, plafonnée au niveau maximal', () => {
    const charcoal = heldBonusEffect(ctx, 'charcoal')!;
    expect([1, 2, 3, 4, 5, 9].map((l) => heldBonusPercent(ctx, charcoal, l))).toEqual([
      4, 8, 12, 16, 20, 20,
    ]);
    expect(heldBonusEffect(ctx, 'poke-ball')).toBeUndefined();
  });

  it('la Peau Métal est aussi l’objet de type Acier', () => {
    expect(heldBonusEffect(ctx, 'metal-coat')).toMatchObject({
      bonus: 'typeDamage',
      attackType: 'steel',
    });
  });
});

describe('objets tenus : combat', () => {
  it('un objet de type renforce les attaques de son type seulement', () => {
    const holder = withHeldItem(ctx, fighter(), { itemId: 'charcoal', ...MAX });
    const plain = fighter();
    const fire = attackDamage(settings, plain, fighter(), 'fire', 0.5).damage;
    expect(attackDamage(settings, holder, fighter(), 'fire', 0.5).damage).toBe(
      Math.floor(fire * 1.2),
    );
    expect(attackDamage(settings, holder, fighter(), 'water', 0.5).damage).toBe(
      attackDamage(settings, plain, fighter(), 'water', 0.5).damage,
    );
  });

  it('Bandeau Muscle : attaques physiques ; Ceinture Pro : super efficaces', () => {
    const band = withHeldItem(ctx, fighter(), { itemId: 'muscle-band', ...MAX });
    const special = withHeldItem(ctx, fighter({ category: 'special' }), {
      itemId: 'muscle-band',
      ...MAX,
    });
    const base = attackDamage(settings, fighter(), fighter(), 'normal', 0.5).damage;
    expect(attackDamage(settings, band, fighter(), 'normal', 0.5).damage).toBeGreaterThan(base);
    expect(attackDamage(settings, special, fighter(), 'normal', 0.5).damage).toBe(
      attackDamage(settings, fighter({ category: 'special' }), fighter(), 'normal', 0.5).damage,
    );
    const belt = withHeldItem(ctx, fighter(), { itemId: 'expert-belt', ...MAX });
    const grass = fighter({ types: ['grass'] });
    expect(attackDamage(settings, belt, grass, 'fire', 0.5).damage).toBeGreaterThan(
      attackDamage(settings, fighter(), grass, 'fire', 0.5).damage,
    );
    expect(attackDamage(settings, belt, fighter(), 'normal', 0.5).damage).toBe(base);
  });

  it('Vive Griffe : Vitesse dans les statistiques', () => {
    expect(withHeldItem(ctx, fighter(), { itemId: 'quick-claw', level: 1 }).stats.speed).toBe(104);
    expect(withHeldItem(ctx, fighter(), { itemId: 'quick-claw', ...MAX }).stats.speed).toBe(120);
  });

  it('Lentilscope : des points de critique en plus', () => {
    const lens = withHeldItem(ctx, fighter(), { itemId: 'scope-lens', ...MAX });
    expect(lens.held?.critChance).toBeCloseTo(0.2);
    // Avec 100 points en plus, chaque coup est critique.
    const sure = { ...lens, held: { ...lens.held!, critChance: 1 } };
    const tough = fighter({ maxHp: 100_000 });
    const { attacks, ...rest } = settings;
    const setup = {
      team: [sure],
      enemies: [tough],
      settings: { ...rest, attacks },
      timeLimitMs: 30_000,
      seed: 7,
    } as DungeonSetup;
    const hits = simulateDungeon(setup, [], null, 30_000).events.filter(
      (e) => e.kind === 'attack' && e.side === 'player',
    );
    expect(hits.length).toBeGreaterThan(3);
    expect(hits.every((e) => e.kind === 'attack' && e.critical)).toBe(true);
  });

  it('Restes : 1/16 des PV au niveau maximal, une part égale par niveau, toutes les 5 s', () => {
    expect(withHeldItem(ctx, fighter(), { itemId: 'leftovers', ...MAX }).held?.regen).toEqual({
      fraction: 0.0625,
      everyMs: 5000,
    });
    expect(
      withHeldItem(ctx, fighter(), { itemId: 'leftovers', level: 1 }).held?.regen?.fraction,
    ).toBeCloseTo(0.0125);
  });

  it('Restes : le porteur blessé récupère des PV aux multiples de 5 s, rien à pleins PV', () => {
    const holder = withHeldItem(
      ctx,
      fighter({ maxHp: 1600, stats: { ...fighter().stats, defense: 400 } }),
      { itemId: 'leftovers', ...MAX },
    );
    const { attacks, ...rest } = settings;
    const setup = (enemyAttack: number) =>
      ({
        team: [holder],
        enemies: [fighter({ maxHp: 100_000, stats: { ...fighter().stats, attack: enemyAttack } })],
        settings: { ...rest, attacks },
        timeLimitMs: 30_000,
        seed: 3,
      }) as DungeonSetup;

    const { events, state } = simulateDungeon(setup(100), [], null, 30_000);
    const heals = events.filter((e) => e.kind === 'held');
    expect(heals.length).toBeGreaterThan(2);
    for (const e of heals) {
      expect(e).toMatchObject({ side: 'player', index: 0, itemId: 'leftovers' });
      expect(e.atMs % 5000).toBe(0);
      expect(e.kind === 'held' && e.amount).toBeLessThanOrEqual(100);
    }
    // PV : pleins, moins les dégâts reçus, plus les soins.
    const taken = events
      .filter((e) => e.kind === 'attack' && e.side === 'enemy')
      .reduce((sum, e) => sum + (e.kind === 'attack' ? e.damage : 0), 0);
    const healed = heals.reduce((sum, e) => sum + (e.kind === 'held' ? e.amount : 0), 0);
    expect(state.hp[0]).toBe(Math.max(0, 1600 - taken + healed));

    // Un adversaire sans Attaque l'égratigne à peine : le soin s'arrête à ses PV max (à 30 s, le
    // soin passe après les attaques du même instant).
    const scratch = simulateDungeon(setup(0), [], null, 30_000);
    const small = scratch.events.filter((e) => e.kind === 'held');
    expect(small.length).toBeGreaterThan(0);
    expect(small.every((e) => e.kind === 'held' && e.amount < 100)).toBe(true);
    expect(scratch.state.hp[0]).toBe(1600);
  });

  it('un objet sans bonus ne change pas le combattant', () => {
    const f = fighter();
    expect(withHeldItem(ctx, f, { itemId: 'poke-ball', level: 1 })).toBe(f);
    expect(withHeldItem(ctx, f, null)).toBe(f);
  });
});

describe('objets tenus : progression', () => {
  it('Œuf Chance : XP × 1,5 au niveau maximal', () => {
    const egg = member('a', 25, 10, { heldItem: { itemId: 'lucky-egg', ...MAX } });
    expect(heldXpGain(ctx, egg, 100)).toBe(150);
    const [withEgg, without] = applyTeamXp(ctx, [egg, member('b', 25, 10)], 100, 0);
    expect(withEgg!.xpGained).toBe(150);
    expect(without!.xpGained).toBe(100);
  });

  it('Grelot Zen : gains de bonheur × 3, pertes inchangées', () => {
    const bell = member('a', 25, 10, { heldItem: { itemId: 'soothe-bell', ...MAX } });
    expect(heldHappinessGain(ctx, bell, 5)).toBe(15);
    expect(heldHappinessGain(ctx, bell, -5)).toBe(-5);
    expect(applyTeamXp(ctx, [bell], 0, 5)[0]!.happinessAfter).toBe(85);
    const berry = ctx.content.items.find((i) => i.effects.some((e) => e.type === 'happiness'))!;
    const amount = ctx.itemEffect(berry.id, 'happiness')!.amount;
    const result = applyItemToPokemon(
      ctx,
      { ...bell, originalNature: bell.nature },
      berry.id,
      {},
      createRng(1),
    );
    expect(result).toEqual({ patch: { happiness: Math.min(255, 70 + amount * 3) } });
  });

  it('Pièce Rune : la meilleure de l’équipe, sans cumul', () => {
    const team = [
      member('a', 25, 10, { heldItem: { itemId: 'amulet-coin', ...MAX } }),
      member('b', 25, 10, { heldItem: { itemId: 'amulet-coin', level: 1 } }),
      member('c', 25, 10),
    ];
    expect(heldMoneyMultiplier(ctx, team)).toBe(1.5);
    expect(heldMoneyMultiplier(ctx, [member('c', 25, 10)])).toBe(1);
  });
});

describe('objets tenus : objets de type', () => {
  const RAICHU = 26;
  const RAICHU_ALOLA = speciesForms(RAICHU).find((f) => f.name === 'raichu-alola')!.id;
  const CHARIZARD_MEGA_X = speciesForms(6).find((f) => f.name === 'charizard-mega-x')!.id;

  it('un objet de type ne va qu’à un Pokémon de ce type', () => {
    expect(canHoldItem(ctx, { speciesId: 6 }, 'charcoal')).toBe(true);
    expect(canHoldItem(ctx, { speciesId: 6 }, 'sharp-beak')).toBe(true);
    expect(canHoldItem(ctx, { speciesId: 25 }, 'charcoal')).toBe(false);
    expect(canHoldItem(ctx, { speciesId: 25 }, 'magnet')).toBe(true);
    expect(canHoldItem(ctx, { speciesId: 25 }, 'metal-coat')).toBe(false);
  });

  it('les objets sans type vont à tous', () => {
    expect(canHoldItem(ctx, { speciesId: 25 }, 'quick-claw')).toBe(true);
    expect(canHoldItem(ctx, { speciesId: 25 }, 'lucky-egg')).toBe(true);
  });

  it('une forme régionale compte ses types ; une Méga-Évolution, ceux de son espèce', () => {
    expect(canHoldItem(ctx, { speciesId: RAICHU }, 'twisted-spoon')).toBe(false);
    expect(canHoldItem(ctx, { speciesId: RAICHU, formId: RAICHU_ALOLA }, 'twisted-spoon')).toBe(
      true,
    );
    const megaX = { speciesId: 6, formId: CHARIZARD_MEGA_X, megaStone: 'charizardite-x' };
    expect(canHoldItem(ctx, megaX, 'dragon-fang')).toBe(false);
    expect(canHoldItem(ctx, megaX, 'charcoal')).toBe(true);
  });
});

describe('objets tenus : Multi-Type', () => {
  const ARCEUS = 493;
  const ARCEUS_FIRE = speciesForms(ARCEUS).find((f) => f.name === 'arceus-fire')!.id;
  // Les Plaques sont dans le seed ; Multi-Type réduit à sa brique.
  const plates = testContext((c) => {
    c.abilities = [
      ...c.abilities.filter((a) => a.id !== 'multitype'),
      { id: 'multitype', description: '', effects: [{ type: 'heldItemType', conditions: [] }] },
    ];
  });
  const arceus = (extra: Partial<Parameters<typeof heldTypeFormId>[1]> = {}) => ({
    speciesId: ARCEUS,
    formId: null,
    ability: 'multitype',
    megaStone: null,
    heldItem: { itemId: 'flame-plate', level: 1 },
    ...extra,
  });

  it('la Plaque donne son type à Arceus : forme Arceus Feu', () => {
    expect(heldItemType(plates, 'flame-plate')).toBe('fire');
    expect(heldItemType(plates, 'charcoal')).toBeUndefined();
    expect(takesHeldItemType(plates, arceus())).toBe(true);
    expect(heldTypeFormId(plates, arceus())).toBe(ARCEUS_FIRE);
    expect(plates.species(ARCEUS, ARCEUS_FIRE)?.types).toEqual(['fire']);
  });

  it('forme que donne une Plaque (portrait des quêtes) : Plaque Feu → Arceus Feu', () => {
    expect(heldTypeForm(plates, 'flame-plate')?.id).toBe(ARCEUS_FIRE);
    expect(heldTypeForm(plates, 'charcoal')).toBeUndefined();
    // Sans la brique dans le contenu, aucune espèce ne prend le type de la Plaque.
    expect(heldTypeForm(ctx, 'flame-plate')).toBeUndefined();
  });

  it('sans Plaque (ou avec un objet sans type), Arceus reprend sa forme normale', () => {
    expect(heldTypeFormId(plates, arceus({ formId: ARCEUS_FIRE, heldItem: null }))).toBeNull();
    const charcoal = { itemId: 'charcoal', level: 1 };
    expect(heldTypeFormId(plates, arceus({ formId: ARCEUS_FIRE, heldItem: charcoal }))).toBeNull();
  });

  it('seul Arceus tient une Plaque, même sans son talent ; les autres objets vont à tous', () => {
    expect(canHoldItem(plates, { speciesId: ARCEUS }, 'flame-plate')).toBe(true);
    expect(canHoldItem(plates, { speciesId: 6 }, 'flame-plate')).toBe(false);
    expect(canHoldItem(plates, { speciesId: 6 }, 'charcoal')).toBe(true);
    expect(canHoldItem(plates, { speciesId: ARCEUS }, 'poke-ball')).toBe(false);
    // Arceus Feu reste Normal pour les objets de type : sa forme part avec la Plaque.
    expect(canHoldItem(plates, { speciesId: ARCEUS, formId: ARCEUS_FIRE }, 'charcoal')).toBe(false);
    expect(canHoldItem(plates, { speciesId: ARCEUS, formId: ARCEUS_FIRE }, 'silk-scarf')).toBe(
      true,
    );
    // Sans la brique dans le contenu, personne ne tient de Plaque.
    expect(canHoldItem(ctx, { speciesId: ARCEUS }, 'flame-plate')).toBe(false);
  });

  it('sans le talent, ou pour un autre Pokémon, la forme ne bouge pas', () => {
    expect(heldTypeFormId(plates, arceus({ ability: '' }))).toBeUndefined();
    expect(heldTypeFormId(plates, arceus({ speciesId: 25, ability: 'static' }))).toBeUndefined();
    expect(heldTypeFormId(plates, arceus({ megaStone: 'blue-orb' }))).toBeUndefined();
  });
});
