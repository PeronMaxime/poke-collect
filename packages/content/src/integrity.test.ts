import { describe, expect, it } from 'vitest';
import { forms } from '@poke/data';
import { contentIssues } from './integrity';
import type { GameContentData, Item, ItemEffect } from './schemas';
import { seedContent } from './seed';

/**
 * Contrôles de cohérence, un par un : le contenu de test est retouché à un endroit, et l'on vérifie
 * l'erreur ou l'alerte apparue (le filet d'ensemble est `integrity.golden.test.ts`).
 */

const key = (i: { severity: string; entity: string; entityId: string | null; message: string }) =>
  `${i.severity} ${i.entity}:${i.entityId ?? '-'} ${i.message}`;
const baseline = new Set(contentIssues(seedContent).map(key));

/** Erreurs et alertes nouvelles après la retouche, sous la forme « gravité entité:id message ». */
function newIssues(edit: (content: GameContentData) => void): string[] {
  const content = structuredClone(seedContent);
  edit(content);
  return contentIssues(content)
    .map(key)
    .filter((k) => !baseline.has(k));
}

const zone = (c: GameContentData, id: string) => c.zones.find((z) => z.id === id)!;
const trainer = (c: GameContentData, id: string) => c.trainers.find((t) => t.id === id)!;
const quest = (c: GameContentData, id: string) => c.quests.find((q) => q.id === id)!;
const item = (c: GameContentData, id: string) => c.items.find((i) => i.id === id)!;

describe('objets de quête', () => {
  it('signale un objet de quête vendu, revendable ou demandé par aucune étape', () => {
    const issues = newIssues((c) => {
      c.shopEntries[0]!.itemId = 'fragment-magnetique';
      item(c, 'fragment-magnetique').sellPrice = 10;
      quest(c, 'electhor').steps[1]!.condition = { type: 'questCompleted', questId: 'artikodin' };
    });
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^warning item:fragment-magnetique Objet de quête aussi obtenu ailleurs \(boutique/,
        ),
        'warning item:fragment-magnetique Objet de quête revendable : le joueur peut le vendre avant de rendre la quête',
        'warning item:fragment-magnetique Objet de quête demandé par aucune étape de quête',
      ]),
    );
  });

  it('signale un objet de quête donné en récompense ou au départ', () => {
    const issues = newIssues((c) => {
      c.balance.newPlayer.startingInventory.push({ itemId: 'fragment-magnetique', quantity: 1 });
      c.collections[0]!.rewards.items.push({ itemId: 'fragment-magnetique', quantity: 1 });
    });
    expect(issues).toEqual([
      expect.stringContaining('(inventaire de départ, collection « formes-pikachu »)'),
    ]);
  });
});

describe('objets à usage réservé', () => {
  it('signale une parcelle donnée hors de la boutique', () => {
    const issues = newIssues((c) => {
      c.lootTables[0]!.entries.push({ itemId: 'parcelle-ferme', chance: 0.1, min: 1, max: 1 });
    });
    expect(issues).toEqual([
      expect.stringMatching(
        /^warning item:parcelle-ferme Parcelle donnée hors de la boutique \(butin/,
      ),
    ]);
  });

  it('refuse une plante qui récolte moins au maximum qu’au minimum', () => {
    const issues = newIssues((c) => {
      const effect = item(c, 'razz-berry').effects.find((e) => e.type === 'berryPlant')!;
      if (effect.type === 'berryPlant') Object.assign(effect, { minYield: 5, maxYield: 2 });
    });
    expect(issues).toEqual([
      'error item:razz-berry Plante : récolte minimale (5) supérieure à la maximale (2)',
    ]);
  });
});

describe('talents et donjons', () => {
  it('refuse un type d’immunité inconnu', () => {
    const issues = newIssues((c) => {
      c.abilities.push({
        id: 'levitate',
        description: '',
        effects: [{ type: 'immunity', attackType: 'terre', heal: 0, conditions: [] }],
      });
    });
    expect(issues).toEqual(['error ability:levitate Type « terre » inconnu']);
  });

  it('signale une Méga-Gemme sans effet ou d’une autre espèce', () => {
    const issues = newIssues((c) => {
      c.dungeons[0]!.gemItemId = 'charizardite-x';
      c.dungeons[1]!.gemItemId = 'razz-berry';
    });
    expect(issues).toEqual([
      expect.stringMatching(
        /^warning dungeon:mega-florizarre .* ne fait pas méga-évoluer l’espèce du boss$/,
      ),
      expect.stringMatching(/^warning dungeon:mega-dracaufeu-x .* n’a pas l’effet Méga-Évolution/),
      // Sans sa gemme, Méga-Florizarre ne s'obtient plus : la collection le signale aussi.
      expect.stringMatching(
        /^warning collection:mega-kanto Introuvable en jeu .*: Méga-Florizarre$/,
      ),
    ]);
  });

  it('signale un objet de forme vers une forme Méga ou sans effet', () => {
    const item = (c: GameContentData, id: string) => c.items.find((i) => i.id === id)!;
    const issues = newIssues((c) => {
      item(c, 'blue-orb').effects = [{ type: 'formChange', formId: 10034 }];
      item(c, 'red-orb').effects = [];
    });
    expect(issues).toEqual([
      'error item:blue-orb Objet de forme : 10034 est une forme Méga (effet Méga-Évolution)',
      'warning item:red-orb Objet de forme sans effet « Changement de forme »',
      // Les deux Primo-Résurgences ne s'obtiennent plus : leurs collections le signalent.
      expect.stringMatching(
        /^warning collection:primo-kyogre Introuvable en jeu .*: Primo-Kyogre$/,
      ),
      expect.stringMatching(
        /^warning collection:primo-groudon Introuvable en jeu .*: Primo-Groudon$/,
      ),
    ]);
  });
});

describe('Plaques et Multi-Type', () => {
  const BONUS: ItemEffect = {
    type: 'heldBonus',
    bonus: 'typeDamage',
    attackType: 'fire',
    percent: 20,
  };
  const PLATE: Item = {
    museum: true,
    id: 'test-plate',
    name: 'Plaque d’essai',
    description: '',
    icon: null,
    category: 'heldItem',
    rarity: 'rare',
    sellPrice: null,
    effects: [BONUS, { type: 'typeChange', pokemonType: 'fire' }],
  };
  const arceusForm = (type: string) =>
    forms.find((f) => f.speciesId === 493 && f.types[0] === type)!.id;

  it('signale un type inconnu, ou une Plaque qui ne peut pas être tenue', () => {
    const issues = newIssues((c) => {
      c.items.push(
        {
          ...PLATE,
          id: 'p1',
          effects: [BONUS, { type: 'typeChange', pokemonType: 'feu' }],
        },
        {
          ...PLATE,
          id: 'p2',
          category: 'misc',
          effects: [{ type: 'typeChange', pokemonType: 'fire' }],
        },
      );
    });
    expect(issues).toEqual(
      expect.arrayContaining([
        'error item:p1 Plaque : type « feu » inconnu',
        'warning item:p2 Changement de type sans effet « Objet tenu à bonus »',
      ]),
    );
  });

  it('une Plaque obtenable rend trouvable la forme de son type d’Arceus', () => {
    const issues = newIssues((c) => {
      // Plaque Hydro sans source (les Strates Originelles du seed les donnent toutes).
      for (const t of c.lootTables)
        t.entries = t.entries.filter((e) => e.itemId !== 'splash-plate');
      c.lootTables[0]!.entries.push({ itemId: 'flame-plate', chance: 0.01, min: 1, max: 1 });
      c.abilities.push({
        id: 'multitype',
        description: '',
        effects: [{ type: 'heldItemType', conditions: [] }],
      });
      c.collections.push({
        id: 'arceus-test',
        order: 999,
        name: 'Arceus',
        description: '',
        speciesIds: [],
        rewards: structuredClone(c.collections[0]!.rewards),
        regionId: null,
        formIds: [arceusForm('fire'), arceusForm('water')],
      });
    });
    expect(issues.filter((i) => i.startsWith('warning collection:arceus-test'))).toEqual([
      expect.stringMatching(/Introuvable en jeu .*: Arceus Eau$/),
    ]);
  });
});

describe('quêtes de guilde', () => {
  const guildQuest = (c: GameContentData, id: string) => c.guildQuests.find((q) => q.id === id)!;

  it('le contenu de test débloque chaque quête avec la fonction dont dépend son objectif', () => {
    expect([...baseline].filter((k) => k.includes(' guildQuest:'))).toEqual([]);
  });

  it('signale une quête dont la condition diffère de celle de l’onglet de son objectif', () => {
    const issues = newIssues((c) => {
      // Les Donjons s'ouvrent plus tard : la quête de donjons sortirait trop tôt.
      c.balance.tabUnlocks = {
        ...c.balance.tabUnlocks,
        dungeons: { type: 'badgeCount', count: 2, regionId: 'kalos' },
      };
      // Une quête d'œufs sans condition, une quête de combats avec une condition.
      guildQuest(c, 'eclosions').unlock = { type: 'always' };
      guildQuest(c, 'combats').unlock = { type: 'regionUnlocked', regionId: 'hoenn' };
    });
    expect(issues).toEqual([
      expect.stringMatching(/^warning guildQuest:eclosions .*l’onglet « Pension »/),
      expect.stringMatching(/^warning guildQuest:combats .*ouvert d’office/),
      expect.stringMatching(/^warning guildQuest:donjons .*l’onglet « Donjons »/),
    ]);
  });

  it('compare les conditions sans tenir compte de l’ordre des clés', () => {
    const issues = newIssues((c) => {
      guildQuest(c, 'donjons').unlock = { regionId: 'kalos', count: 1, type: 'badgeCount' };
    });
    expect(issues).toEqual([]);
  });
});

describe('météo des zones', () => {
  it('signale une météo figée', () => {
    expect(newIssues((c) => (zone(c, 'route-1').weatherChangeChance = 0))).toEqual([
      'warning zone:route-1 Météo : météos réglées, mais aucune chance de changement : toujours temps clair',
    ]);
    expect(newIssues((c) => (zone(c, 'route-1').weathers = []))).toEqual([
      'warning zone:route-1 Météo : chance de changement, mais aucune météo autre que le temps clair : toujours temps clair',
    ]);
    expect(
      newIssues((c) => (zone(c, 'route-1').weathers = [{ weather: 'rain', weight: 1 }])),
    ).toEqual([
      'warning zone:route-1 Météo : le temps clair n’est pas dans la liste : après son premier changement, la zone n’y revient jamais',
    ]);
  });
});

describe('contenu désactivé', () => {
  it('signale une condition qui attend un dresseur désactivé', () => {
    const issues = newIssues((c) => (trainer(c, 'gamin-tom').enabled = false));
    expect(issues).toContain(
      'warning trainer:fillette-lise Condition de déblocage : dresseur « Tom » désactivé, elle ne se remplit plus pour qui ne l’a pas déjà remplie',
    );
  });

  it('signale une étape de quête dans une zone désactivée', () => {
    const issues = newIssues((c) => (zone(c, 'centrale').enabled = false));
    expect(issues).toContain(
      'warning quest:electhor Étape 2 : zone « centrale » désactivée : étape impossible',
    );
  });

  it('ne signale rien de ce qu’attend une région à venir', () => {
    const issues = newIssues((c) => {
      c.balance.tabUnlocks = {
        ...c.balance.tabUnlocks,
        dungeons: { type: 'badgeCount', count: 1, regionId: 'kalos' },
      };
    });
    expect(issues).toEqual([]);
  });
});

describe('dépendances en boucle', () => {
  it('refuse deux dresseurs qui s’attendent l’un l’autre', () => {
    const issues = newIssues((c) => {
      trainer(c, 'gamin-tom').unlock = { type: 'trainerDefeated', trainerId: 'fillette-lise' };
    });
    expect(issues).toEqual([
      expect.stringMatching(
        /^error trainer:(gamin-tom|fillette-lise) Dépendances en boucle entre dresseur « .* », dresseur « .* » : /,
      ),
    ]);
  });

  it('refuse une zone ouverte par une quête qui s’y joue avant', () => {
    const issues = newIssues((c) => {
      zone(c, 'centrale').unlock = { type: 'questCompleted', questId: 'electhor' };
    });
    expect(issues).toEqual([expect.stringContaining('Dépendances en boucle entre')]);
  });
});

describe('réglages de l’équilibrage', () => {
  it('signale les onglets et rubriques inconnus ou en double', () => {
    const issues = newIssues((c) => {
      c.balance.menu = { groups: [['pc', 'pc', 'casino']], titles: ['A', 'B'] };
      c.balance.bag = {
        tabs: [{ title: 'Tout', sections: ['ball', 'gemmes'] }],
        sectionTitles: { x: 'X' },
      };
      c.balance.tabUnlocks = { ...c.balance.tabUnlocks, casino: { type: 'always' } };
    });
    expect(issues).toEqual([
      'warning balance:- Menu : onglet(s) inconnu(s) ignoré(s) : « casino »',
      'warning balance:- Menu : onglet(s) placé(s) deux fois (seule la première place compte) : « pc »',
      'warning balance:- Menu : 1 titre(s) sans section',
      'warning balance:- Sac : rubrique(s) inconnue(s) ignorée(s) : « gemmes »',
      'warning balance:- Sac : titre(s) de rubrique(s) inconnue(s) ignoré(s) : « x »',
      'warning balance:- Onglets à débloquer : onglet(s) inconnu(s), condition sans effet : « casino »',
    ]);
  });

  it('signale des Bonbons moins chers à haut niveau et une zone ignorée', () => {
    const issues = newIssues((c) => {
      c.balance.transfer.candiesPerLevelStart = c.balance.transfer.candiesPerLevelEnd + 1;
      c.balance.expeditionCompletions![0]!.zoneId = 'route-1';
    });
    expect(issues).toEqual([
      'warning balance:- Bonbons : un niveau élevé coûte moins de Bonbons qu’un niveau bas (départ > arrivée)',
      'warning balance:region-complete Complétion de région : l’expédition choisie est ignorée',
    ]);
  });
});

describe('collections', () => {
  it('signale un Pokémon qu’aucune source ne donne', () => {
    const issues = newIssues((c) => c.collections[0]!.speciesIds.push(386));
    expect(issues).toEqual([]);
    const missing = newIssues((c) => c.collections[0]!.speciesIds.push(638));
    expect(missing).toEqual([
      expect.stringMatching(/^warning collection:formes-pikachu Introuvable en jeu .*Cobaltium/),
    ]);
  });

  it('signale un objet exposable au Musée qui n’agit que dans le sac', () => {
    const issues = newIssues((c) => {
      c.items.find((i) => i.id === 'shiny-charm')!.museum = true;
    });
    expect(issues).toEqual([
      'warning item:shiny-charm Exposable au Musée alors que son effet n’agit que dans le sac : l’exposer le retire',
    ]);
  });

  it('signale une page du Musée sans objet obtenable, ou d’objets que le joueur ne garde pas', () => {
    const issues = newIssues((c) => {
      c.balance.museum.pages.push({ category: 'quest', moneyPercent: 2 });
      c.balance.museum.pages.push({ category: 'misc', title: 'Bric-à-brac', moneyPercent: 2 });
      for (const t of c.lootTables) {
        t.entries = t.entries.filter(
          (e) => c.items.find((i) => i.id === e.itemId)?.category !== 'misc',
        );
      }
      c.shopEntries = c.shopEntries.filter(
        (e) => c.items.find((i) => i.id === e.itemId)?.category !== 'misc',
      );
    });
    expect(issues.filter((i) => i.includes('Musée'))).toEqual([
      'warning balance:- Musée : la page « Objets de quête » n’a aucun objet obtenable en jeu (elle ne se remplira jamais)',
      'warning balance:- Musée : la page « Objets de quête » demande des objets que le joueur rend, ouvre ou ne gagne qu’une fois (objets de quête, coffres, objets de forme)',
      'warning balance:- Musée : la page « Bric-à-brac » n’a aucun objet obtenable en jeu (elle ne se remplira jamais)',
    ]);
  });
});
