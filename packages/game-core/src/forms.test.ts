import { describe, expect, it } from 'vitest';
import { forms } from '@poke/data';
import type { Zone } from '@poke/content';
import { checkBreedingPair, resolveEgg } from './breeding';
import { dungeonTypeEffectiveness } from './dungeon';
import { evolutionGender, evolutionOptions, evolvePokemon } from './evolution';
import { resolveExpedition } from './expedition';
import { canEvolveInForm, counterpartFormId } from './forms';
import { generatePokemon, pokemonPower } from './pokemon';
import { createRng } from './rng';
import { member, testContext } from './test-helpers';

const formId = (name: string) => forms.find((f) => f.name === name)!.id;

describe('formes alternatives et régionales', () => {
  const ctx = testContext();
  const alolanVulpix = formId('vulpix-alola');

  it('applique les types, statistiques et talents de la forme', () => {
    const vulpix = ctx.species(37)!;
    const alolan = ctx.species(37, alolanVulpix)!;
    expect(vulpix.types).toEqual(['fire']);
    expect(alolan.types).toEqual(['ice']);
    expect(alolan.form?.formName).toBe('alola');
    expect(alolan.nameFr).toMatch(/Alola/);
    expect(alolan.captureRate).toBe(vulpix.captureRate);
    // Une forme d'une autre espèce est ignorée.
    expect(ctx.species(25, alolanVulpix)?.form).toBeNull();
  });

  it('génère un Pokémon dans la forme demandée', () => {
    const p = generatePokemon(ctx, createRng(1), 37, 10, {
      shinyProbability: 0,
      formId: alolanVulpix,
    });
    expect(p.formId).toBe(alolanVulpix);
    expect(ctx.species(37, alolanVulpix)!.abilities.map((a) => a.name)).toContain(p.ability);
    // Sans forme : mêmes tirages, forme par défaut.
    const plain = generatePokemon(ctx, createRng(1), 37, 10, { shinyProbability: 0 });
    expect(plain.formId).toBeNull();
    expect(plain.ivs).toEqual(p.ivs);
  });

  it('tient compte de la forme pour la PE et les types en combat', () => {
    const geodude = member('a', 74, 30);
    const alolan = { ...geodude, formId: formId('geodude-alola') };
    expect(pokemonPower(ctx.species(74, alolan.formId)!, alolan)).toBe(
      pokemonPower(ctx.species(74)!, geodude),
    );
    // Racaillou d'Alola (Roche/Électrik) face à Léviator (Eau/Vol).
    const gyarados = ctx.species(130)!.types;
    const best = (types: readonly string[]) =>
      Math.max(...types.map((t) => dungeonTypeEffectiveness(t, gyarados)));
    expect(best(ctx.species(74, alolan.formId)!.types)).toBeGreaterThan(
      best(ctx.species(74)!.types),
    );
  });

  it('rencontre la forme indiquée par la zone', () => {
    const zone: Zone = {
      ...ctx.zone('route-1')!,
      encounters: [{ speciesId: 37, formId: alolanVulpix, weight: 1, minLevel: 5, maxLevel: 5 }],
    };
    const result = resolveExpedition(ctx, {
      seed: 3,
      zone,
      elapsedMinutes: 60,
      team: [member('a', 1, 20)],
      pity: {},
      balls: { itemId: 'poke-ball', quantity: 99 },
      berries: null,
    });
    expect(result.encounters.length).toBeGreaterThan(0);
    for (const e of result.encounters) {
      expect(e.formId).toBe(alolanVulpix);
      if (e.pokemon) expect(e.pokemon.formId).toBe(alolanVulpix);
    }
  });

  it('transmet la forme le long de la lignée', () => {
    expect(counterpartFormId(19, formId('rattata-alola'), 20)).toBe(formId('raticate-alola'));
    expect(counterpartFormId(26, formId('raichu-alola'), 172)).toBeNull();
    expect(counterpartFormId(19, null, 20)).toBeNull();
    // Miaouss de Galar n'évolue pas en Persian mais en Berserkatt ; Miaouss d'Alola, en Persian.
    expect(canEvolveInForm(formId('meowth-galar'), 53)).toBe(false);
    expect(canEvolveInForm(formId('meowth-alola'), 53)).toBe(true);
    expect(evolutionOptions(ctx, 52, formId('meowth-galar')).map((o) => o.toSpeciesId)).toEqual([
      863,
    ]);
    expect(evolutionOptions(ctx, 52).map((o) => o.toSpeciesId)).toEqual([53]);

    const rattata = {
      ...member('r', 19, 25, { ability: 'hustle' }),
      formId: formId('rattata-alola'),
    };
    const raticate = evolvePokemon(ctx, rattata, 20);
    expect(raticate.formId).toBe(formId('raticate-alola'));
    expect(ctx.species(20, raticate.formId)!.abilities.map((a) => a.name)).toContain(
      raticate.ability,
    );
  });

  it('applique les conditions PokéAPI propres à une forme', () => {
    // Miaouss d'Alola évolue par le bonheur (et non au niveau 28) en Persian d'Alola.
    const [alolan] = evolutionOptions(ctx, 52, formId('meowth-alola'));
    expect(alolan).toMatchObject({ toSpeciesId: 53, toFormId: formId('persian-alola') });
    expect(alolan!.methods.every((m) => m.minLevel === null && m.minHappiness !== null)).toBe(true);
    // Pikachu évolue au choix en Raichu ou en Raichu d'Alola.
    const raichus = evolutionOptions(ctx, 25).map((o) => [o.toSpeciesId, o.toFormId]);
    expect(raichus).toEqual([
      [26, null],
      [26, formId('raichu-alola')],
    ]);
    const pikachu = { ...member('p', 25, 30), formId: null };
    expect(evolvePokemon(ctx, pikachu, 26, formId('raichu-alola')).formId).toBe(
      formId('raichu-alola'),
    );
  });

  it('ne fait pas évoluer les Méga-Évolutions ni les Gigamax, garde les formes d’apparence', () => {
    expect(evolutionOptions(ctx, 25, formId('pikachu-gmax'))).toEqual([]);
    expect(canEvolveInForm(formId('pikachu-gmax'), 26)).toBe(false);
    // Sancoki Orient → Tritosor Orient (même suffixe).
    const [east] = evolutionOptions(ctx, 422, formId('shellos-east'));
    expect(east).toMatchObject({ toSpeciesId: 423, toFormId: formId('gastrodon-east') });
  });

  it('garde le motif de Lépidonille jusqu’à Prismillon, celui des formes par défaut compris', () => {
    const evolved = (speciesId: number, form: string | null) =>
      evolutionOptions(ctx, speciesId, form === null ? null : formId(form)).map((o) => o.toFormId);
    // Par défaut : Blizzard pour Lépidonille et Pérégrain, Floraison pour Prismillon.
    expect(evolved(664, null)).toEqual([null]);
    expect(evolved(665, null)).toEqual([formId('vivillon-icy-snow')]);
    expect(evolved(665, 'spewpa-meadow')).toEqual([null]);
    expect(evolved(665, 'spewpa-tundra')).toEqual([formId('vivillon-tundra')]);
    const eggForm = (motherForm: string | null) => {
      const mother = { speciesId: 666, gender: 'female' as const };
      const check = checkBreedingPair(
        ctx,
        { ...mother, formId: motherForm === null ? null : formId(motherForm) },
        { speciesId: 666, gender: 'male' },
      );
      return check.ok && check.eggFormId;
    };
    expect(eggForm(null)).toBe(formId('scatterbug-meadow'));
    expect(eggForm('vivillon-icy-snow')).toBeNull();
  });

  it('pond un œuf de la forme régionale de la mère', () => {
    const mother = { speciesId: 38, formId: formId('ninetales-alola'), gender: 'female' as const };
    const check = checkBreedingPair(ctx, mother, { speciesId: 58, gender: 'male' });
    expect(check).toMatchObject({ ok: true, eggSpeciesId: 37, eggFormId: alolanVulpix });

    const parent = (p: Partial<ReturnType<typeof member>>) => ({
      ...member('p', 38, 30, p),
      heldItemId: null,
    });
    const child = resolveEgg(ctx, {
      seed: 5,
      speciesId: 37,
      formId: alolanVulpix,
      parents: [
        parent({ formId: formId('ninetales-alola'), gender: 'female' }),
        parent({ speciesId: 58, gender: 'male' }),
      ],
      motherIndex: 0,
    });
    expect(child.formId).toBe(alolanVulpix);
  });
});

describe('formes et évolutions selon le sexe', () => {
  const ctx = testContext();
  const frillishFemale = formId('frillish-female');
  const jellicentFemale = formId('jellicent-female');

  it('donne à un Viskuse sauvage la forme de son sexe', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const p = generatePokemon(ctx, createRng(seed), 592, 20, { shinyProbability: 0 });
      expect(p.formId).toBe(p.gender === 'female' ? frillishFemale : null);
    }
    // La forme femelle demandée par une zone donne une femelle.
    const pink = generatePokemon(ctx, createRng(3), 592, 20, {
      shinyProbability: 0,
      formId: frillishFemale,
    });
    expect(pink).toMatchObject({ gender: 'female', formId: frillishFemale });
  });

  it('fait évoluer Viskuse en Moyade de son sexe, quelle que soit sa forme', () => {
    const targets = (form: number | null, gender: 'male' | 'female') =>
      evolutionOptions(ctx, 592, form, gender).map((o) => o.toFormId);
    expect(targets(frillishFemale, 'male')).toEqual([null]);
    expect(targets(null, 'female')).toEqual([jellicentFemale]);
    expect(targets(frillishFemale, 'female')).toEqual([jellicentFemale]);
  });

  it('fait évoluer Cheniti femelle en Cheniselle de sa cape, mâle en Papilord', () => {
    expect(evolutionGender(412, 413)).toBe('female');
    expect(evolutionGender(412, 414)).toBe('male');
    expect(evolutionGender(592, 593)).toBeNull();
    const sandy = formId('burmy-sandy');
    const female = evolutionOptions(ctx, 412, sandy, 'female');
    expect(female.map((o) => [o.toSpeciesId, o.toFormId])).toEqual([
      [413, formId('wormadam-sandy')],
    ]);
    const male = evolutionOptions(ctx, 412, sandy, 'male');
    expect(male.map((o) => o.toSpeciesId)).toEqual([414]);
    // Sans sexe (Wiki, Pokédex) : les deux évolutions.
    expect(evolutionOptions(ctx, 412, sandy).map((o) => o.toSpeciesId)).toHaveLength(2);
  });

  it('fait éclore un œuf dans la forme du sexe du petit', () => {
    const mother = { speciesId: 593, formId: jellicentFemale, gender: 'female' as const };
    const check = checkBreedingPair(ctx, mother, { speciesId: 593, gender: 'male' });
    expect(check).toMatchObject({ ok: true, eggSpeciesId: 592, eggFormId: null });

    const parent = (p: Partial<ReturnType<typeof member>>) => ({
      ...member('p', 593, 40, p),
      heldItemId: null,
    });
    for (let seed = 1; seed <= 20; seed++) {
      // Œuf pondu en forme femelle avant la règle : le petit prend quand même la forme de son sexe.
      const child = resolveEgg(ctx, {
        seed,
        speciesId: 592,
        formId: frillishFemale,
        parents: [
          parent({ formId: jellicentFemale, gender: 'female' }),
          parent({ gender: 'male' }),
        ],
        motherIndex: 0,
      });
      expect(child.formId).toBe(child.gender === 'female' ? frillishFemale : null);
    }
  });
});
