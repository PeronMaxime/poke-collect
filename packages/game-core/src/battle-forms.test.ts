import { describe, expect, it } from 'vitest';
import type { GameAbility, TrainerPokemon, Weather } from '@poke/content';
import {
  buildCombatSetup,
  enemyFighters,
  fighterInForm,
  hasBattleForms,
  reachedBattleForms,
  simulateDungeon,
} from './dungeon';
import type { DungeonCommand, DungeonEvent, DungeonMove, DungeonSetup } from './dungeon';
import type { TeamMember } from './expedition';
import { member, testContext } from './test-helpers';

const STANCE_CHANGE: GameAbility = {
  id: 'stance-change',
  description: '',
  effects: [{ type: 'stanceChange', conditions: [] }],
};

const ctx = testContext((c) => {
  c.abilities.push(STANCE_CHANGE);
});

const CASTFORM = 351;
const DARMANITAN = 555;
const MELOETTA = 648;
const AEGISLASH = 681;
const RAINY = 10014;
const ZEN = 10017;
const PIROUETTE = 10018;
const BLADE = 10026;

/** Combat d'une équipe contre des adversaires, sous une météo donnée. */
function combat(
  team: (TeamMember & { move?: DungeonMove })[],
  enemies: TrainerPokemon[],
  weather: Weather | null = null,
  seed = 7,
  context = ctx,
): DungeonSetup {
  return buildCombatSetup(
    context,
    {
      activity: 'dungeon',
      enemies: enemyFighters(context, enemies, 31),
      timeLimitMs: 120_000,
      weather,
    },
    team.map((m) => ({ ...m, move: m.move ?? null })),
    seed,
  );
}

const opponent = (speciesId: number, level: number): TrainerPokemon => ({
  speciesId,
  formId: null,
  level,
  iv: null,
  nature: null,
});

const formEvents = (setup: DungeonSetup, commands: DungeonCommand[] = []) =>
  simulateDungeon(setup, commands, null, setup.timeLimitMs).events.filter(
    (e): e is DungeonEvent & { kind: 'form' } => e.kind === 'form',
  );

describe('formes de combat', () => {
  it('ne concernent que Morphéo, Ceriflor, Darumacho (normal et de Galar), Meloetta et Exagide', () => {
    expect(hasBattleForms(CASTFORM, null)).toBe(true);
    expect(hasBattleForms(421, null)).toBe(true);
    expect(hasBattleForms(DARMANITAN, null)).toBe(true);
    expect(hasBattleForms(DARMANITAN, 10177)).toBe(true);
    expect(hasBattleForms(MELOETTA, null)).toBe(true);
    expect(hasBattleForms(AEGISLASH, null)).toBe(true);
    expect(hasBattleForms(25, null)).toBe(false);
  });

  it('Morphéo prend la forme de la météo dès son entrée, avec ses types et son attaque', () => {
    const setup = combat([member('a', CASTFORM, 50)], [opponent(19, 5)], 'rain');
    expect(formEvents(setup)).toEqual([
      expect.objectContaining({ side: 'player', index: 0, formId: RAINY, atMs: 0 }),
    ]);
    const state = simulateDungeon(setup, [], null, 0).state;
    const shown = fighterInForm(setup, state, 'player', 0)!;
    expect(shown.formId).toBe(RAINY);
    expect(shown.types).toEqual(['water']);
    expect(shown.attackType).toBe('water');
    expect(reachedBattleForms(setup, [], null)).toEqual([
      { member: 0, speciesId: CASTFORM, formId: RAINY, isShiny: false },
    ]);
  });

  it('Morphéo garde sa forme par temps clair ou dans le sable', () => {
    for (const weather of [null, 'sand'] as const) {
      const setup = combat([member('a', CASTFORM, 50)], [opponent(19, 5)], weather);
      expect(formEvents(setup)).toEqual([]);
      expect(reachedBattleForms(setup, [], null)).toEqual([]);
    }
  });

  it('un adversaire change aussi de forme, sans compter pour le joueur', () => {
    const setup = combat([member('a', 6, 80)], [opponent(CASTFORM, 5)], 'rain');
    expect(formEvents(setup)).toEqual([
      expect.objectContaining({ side: 'enemy', index: 0, formId: RAINY }),
    ]);
    expect(reachedBattleForms(setup, [], null)).toEqual([]);
  });

  describe('Mode Transe de Darumacho', () => {
    const strongFoe = [opponent(150, 70)];

    it('sous la moitié de ses PV, avec le talent : Feu/Psy et statistiques de la forme', () => {
      const setup = combat(
        [member('a', DARMANITAN, 60, { ability: 'zen-mode' })],
        strongFoe,
        null,
        3,
      );
      const [first] = formEvents(setup);
      expect(first).toMatchObject({ side: 'player', formId: ZEN });
      const zen = fighterInForm(setup, { forms: [1], enemyForm: 0, enemyIndex: 0 }, 'player', 0)!;
      expect(zen.types).toEqual(['fire', 'psychic']);
      expect(zen.stats['special-attack']).toBeGreaterThan(setup.team[0]!.stats['special-attack']);
      // Attaque physique en forme normale, spéciale en Transe (meilleure statistique de la forme).
      expect(setup.team[0]!.category).toBe('physical');
      expect(zen.category).toBe('special');
      expect(reachedBattleForms(setup, [], null)).toEqual([
        { member: 0, speciesId: DARMANITAN, formId: ZEN, isShiny: false },
      ]);
    });

    it('sans le talent Mode Transe, il ne change jamais de forme', () => {
      const setup = combat([member('a', DARMANITAN, 60)], strongFoe, null, 3);
      expect(formEvents(setup)).toEqual([]);
    });

    it('reprend sa forme normale soigné au-dessus de la moitié de ses PV', () => {
      const setup = combat(
        [member('a', DARMANITAN, 60, { ability: 'zen-mode' })],
        strongFoe,
        null,
        3,
      );
      const [zen] = formEvents(setup);
      const heal: DungeonCommand = { atMs: zen!.atMs + 1, itemId: 'sitrus-berry', heal: 1 };
      const events = formEvents(setup, [heal]);
      expect(events[0]).toMatchObject({ formId: ZEN });
      expect(events[1]).toMatchObject({ formId: null, atMs: heal.atMs });
    });
  });

  describe('Meloetta', () => {
    it('change de forme en attaquant (Chant ↔ Danse), Psy devenant Combat', () => {
      const setup = combat(
        [{ ...member('a', MELOETTA, 70), move: { type: 'psychic', category: 'special' } }],
        [opponent(143, 70), opponent(143, 70), opponent(143, 70)],
      );
      const events = formEvents(setup).filter((e) => e.side === 'player');
      expect(events.length).toBeGreaterThan(1);
      expect(events[0]).toMatchObject({ formId: PIROUETTE });
      expect(events[1]).toMatchObject({ formId: null });
      const dance = fighterInForm(setup, { forms: [1], enemyForm: 0, enemyIndex: 0 }, 'player', 0)!;
      expect(dance.types).toEqual(['normal', 'fighting']);
      expect(dance.attackType).toBe('fighting');
      expect(dance.category).toBe('physical');
      expect(reachedBattleForms(setup, [], null)).toEqual([
        { member: 0, speciesId: MELOETTA, formId: PIROUETTE, isShiny: false },
      ]);
    });

    it('une attaque Normal reste Normal en Danse', () => {
      const setup = combat(
        [{ ...member('a', MELOETTA, 70), move: { type: 'normal', category: 'special' } }],
        [opponent(143, 70)],
      );
      const dance = fighterInForm(setup, { forms: [1], enemyForm: 0, enemyIndex: 0 }, 'player', 0)!;
      expect(dance.attackType).toBe('normal');
    });

    it('reprend sa forme Chant en quittant le terrain', () => {
      const setup = combat(
        [
          { ...member('a', MELOETTA, 70), move: { type: 'psychic', category: 'special' } },
          member('b', 143, 70),
        ],
        [opponent(143, 70)],
      );
      const [dance] = formEvents(setup);
      const recall: DungeonCommand = { atMs: dance!.atMs + 1, member: 1 };
      const { state } = simulateDungeon(setup, [recall], null, recall.atMs);
      expect(state.forms).toEqual([0, 0]);
    });
  });

  describe('Déclic Tactique d’Exagide', () => {
    const aegislash = (level = 70) => member('a', AEGISLASH, level, { ability: 'stance-change' });

    it('Assaut après une attaque reçue, Parade après une attaque lancée', () => {
      const setup = combat([aegislash()], [opponent(143, 70), opponent(143, 70)]);
      const { events } = simulateDungeon(setup, [], null, setup.timeLimitMs);
      // Rejoue les attaques : la forme ne change que si Exagide n'est pas déjà dans la bonne.
      const expected: { atMs: number; formId: number | null }[] = [];
      let formId: number | null = null;
      for (const e of events) {
        if (e.kind !== 'attack') continue;
        const next = e.side === 'enemy' ? BLADE : null;
        if (next === formId || (e.side === 'enemy' && e.ko)) continue;
        formId = next;
        expected.push({ atMs: e.atMs, formId });
      }
      expect(expected.length).toBeGreaterThan(2);
      expect(formEvents(setup).map(({ atMs, formId }) => ({ atMs, formId }))).toEqual(expected);
      expect(expected[0]!.formId).toBe(BLADE);
      expect(reachedBattleForms(setup, [], null)).toEqual([
        { member: 0, speciesId: AEGISLASH, formId: BLADE, isShiny: false },
      ]);
    });

    it('se bat avec les statistiques de la forme prise', () => {
      const setup = combat([aegislash()], [opponent(143, 70)]);
      const inForm = (form: number) =>
        fighterInForm(setup, { forms: [form], enemyForm: 0, enemyIndex: 0 }, 'player', 0)!.stats;
      expect(inForm(1).attack).toBeGreaterThan(2 * inForm(0).attack);
      expect(inForm(1).defense).toBeLessThan(inForm(0).defense / 2);

      // Même coup, même jet de dégâts : bien plus fort en Assaut qu'en restant en Parade.
      const frozen: DungeonSetup = {
        ...setup,
        team: setup.team.map(({ battleForms: _, ...f }) => f),
      };
      const attacks = (s: DungeonSetup) =>
        simulateDungeon(s, [], null, s.timeLimitMs).events.filter((e) => e.kind === 'attack');
      const [first] = formEvents(setup);
      const strike = (s: DungeonSetup) =>
        attacks(s).find((e) => e.side === 'player' && e.atMs > first!.atMs)!.damage;
      expect(strike(setup)).toBeGreaterThan(1.5 * strike(frozen));
    });

    it('sans le talent, il ne change jamais de forme', () => {
      const setup = combat([member('a', AEGISLASH, 70)], [opponent(143, 70)]);
      expect(formEvents(setup)).toEqual([]);
      expect(reachedBattleForms(setup, [], null)).toEqual([]);
    });

    it('un Exagide adverse a le talent de son espèce', () => {
      const withEnemyAbilities = testContext((c) => {
        c.abilities.push(STANCE_CHANGE);
        c.balance.combat.enemyAbilities = true;
      });
      const setup = combat(
        [member('a', 143, 70)],
        [opponent(AEGISLASH, 70)],
        null,
        7,
        withEnemyAbilities,
      );
      const [first] = formEvents(setup);
      expect(first).toMatchObject({ side: 'enemy', formId: BLADE });
    });

    it('le Gaz Inhibiteur en face l’empêche de changer de forme', () => {
      const setup = combat([aegislash()], [opponent(143, 70)]);
      const enemies = setup.enemies.map((f) => ({
        ...f,
        traits: { ...setup.team[0]!.traits!, stanceChange: false, suppressAbility: true },
      }));
      expect(formEvents({ ...setup, enemies })).toEqual([]);
    });
  });
});
