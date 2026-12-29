// Calculs du skill « equilibrage » : revenus et dépenses des trois monnaies (Poké Dollars, jetons du
// casino, Points Combat) à la fin de chaque région, pour des profils de joueur réglables. Fonctions
// pures : le contenu entre, des chiffres sortent ; rien n'est lu ni écrit ici. Les règles viennent de
// `game-core`, jamais recopiées.
import {
  arenaStakes,
  battleCooldownMinutes,
  coinsPrice,
  createGameContext,
  digPreview,
  dungeonCooldownMinutes,
  expeditionPlan,
  facilityPlaces,
  heldBonusEffect,
  isPrizeUnlocked,
  isTabUnlocked,
  isZoneUnlocked,
  museumPages,
  NO_CLAIMS,
  noDigBonuses,
  openTierIds,
  playableContent,
  playerBonuses,
  shopEntryStatus,
  slotReturnRate,
  spinSlots,
} from '../../../packages/game-core/src/index.ts';

const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Valeur du milieu d'une liste (0 si elle est vide). */
function median(list) {
  const sorted = [...list].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length === 0) return 0;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Catégories que le joueur garde pour jouer : leur revente ne compte pas comme un revenu. */
const CONSUMABLES = new Set(['ball', 'berry']);

/**
 * Étapes de progression : une par région active. L'étape « johto » est un joueur qui a tout fini
 * jusqu'à Johto (Pokédex, dresseurs, quêtes) sans avoir ouvert la région suivante.
 */
export function buildStages(content) {
  const regions = content.regions.filter((r) => r.enabled).sort((a, b) => a.order - b.order);
  return regions.map((region, i) => {
    const open = new Set(regions.slice(0, i + 1).map((r) => r.id));
    const ctx = createGameContext(
      playableContent({
        ...content,
        versionId: 0,
        regions: content.regions.map((r) => ({ ...r, enabled: open.has(r.id) })),
      }),
    );
    const progress = {
      caughtSpeciesIds: new Set(ctx.regions.flatMap((r) => r.speciesIds)),
      defeatedTrainerIds: new Set(ctx.trainers.map((t) => t.id)),
      eggsHatched: 100_000,
      questSteps: new Map(ctx.quests.map((q) => [q.id, q.steps.length])),
    };
    return { id: region.id, name: region.name, ctx, progress };
  });
}

/**
 * Argent par jour d'activités à temps de recharge (dresseurs, donjons) : le joueur prend toujours
 * les plus payantes, chacune une fois par connexion au plus, et pas plus que sa recharge le permet.
 */
function moneyPerDay(activities, perVisit, profile, awakeHours) {
  let left = profile.connexions * perVisit;
  let total = 0;
  for (const { money, cooldown } of [...activities].sort((a, b) => b.money - a.money)) {
    if (left <= 0) break;
    const repeats = cooldown > 0 ? Math.floor((awakeHours * 60) / cooldown) + 1 : Infinity;
    const fights = Math.min(left, profile.connexions, repeats);
    total += fights * money;
    left -= fights;
  }
  return total * profile.tauxVictoire;
}

/** Multiplicateur d'argent des combats d'un joueur qui a tout : collections, Musée et Pièce Rune. */
function maxMoneyMultiplier({ ctx }) {
  const bonuses = playerBonuses(ctx, {
    collectionIds: new Set(ctx.content.collections.map((c) => c.id)),
    questIds: new Set(ctx.quests.map((q) => q.id)),
    museumPages: new Set(museumPages(ctx).map((p) => p.category)),
  });
  const coins = ctx.content.items
    .map((i) => heldBonusEffect(ctx, i.id))
    .filter((e) => e?.bonus === 'money')
    .map((e) => e.percent);
  return bonuses.money * (1 + Math.max(0, ...coins) / 100);
}

/** Moyenne d'un tirage dans une table : `value(objet)` × chance × quantité moyenne. */
function rollValue(ctx, tableId, value) {
  const table = tableId ? ctx.lootTable(tableId) : undefined;
  return sum(
    (table?.entries ?? []).map((e) => {
      const item = ctx.item(e.itemId);
      return item ? value(item) * e.chance * ((e.min + e.max) / 2) : 0;
    }),
  );
}

const resale = (item) => (CONSUMABLES.has(item.category) ? 0 : (item.sellPrice ?? 0));
const isBall = (item) => (item.category === 'ball' ? 1 : 0);

/** Expéditions d'une journée : rencontres, Balls trouvées et revente du butin (zone médiane, meilleure zone). */
function expeditionDay({ ctx, progress }, profile) {
  const slots = facilityPlaces(ctx, 'expedition', progress);
  const runs = slots * profile.connexions;
  const minutes = Math.min(
    (profile.heuresExpedition * 60) / profile.connexions,
    ctx.balance.expeditions.maxDurationMinutes,
  );
  const plan = expeditionPlan(ctx, minutes);
  const zones = ctx.zones.filter((z) => isZoneUnlocked(ctx, z, progress));
  const perZone = (value) =>
    zones.map((z) => rollValue(ctx, z.lootTableId, value) * plan.lootRolls * runs);
  const resales = perZone(resale);
  return {
    emplacements: slots,
    rencontres: plan.encounters * runs,
    ballsTrouvees: median(perZone(isBall)),
    revente: median(resales),
    reventeMeilleure: Math.max(0, ...resales),
  };
}

/** Revente d'une journée de fouille : une seule fouille, équipe complète, la meilleure zone de chaque palier. */
function digDay({ ctx, progress }, profile) {
  if (!isTabUnlocked(ctx, 'underground', progress)) return 0;
  const { underground } = ctx.balance;
  const open = openTierIds(ctx, progress);
  const minutes = Math.min(Math.round(profile.heuresFouille * 60), underground.maxMinutes);
  const best = new Map();
  for (const tier of underground.tiers.filter((t) => open.includes(t.id))) {
    const bonuses = noDigBonuses(underground.maxTeamSize);
    const preview = digPreview(ctx, minutes, bonuses, open, [tier.id]);
    const digs = preview.find((p) => p.tier.id === tier.id)?.digs ?? 0;
    const tables = [
      tier.lootTableId,
      ...(tier.extraLoot ?? []).filter((e) => open.includes(e.id)).map((e) => e.lootTableId),
    ];
    const value = digs * sum(tables.map((id) => rollValue(ctx, id, resale)));
    best.set(tier.level, Math.max(best.get(tier.level) ?? 0, value));
  }
  return sum([...best.values()]);
}

/** Revente des baies : une récolte par connexion et par parcelle, une baie gardée pour replanter. */
function farmDay({ ctx, progress }, profile) {
  if (!isTabUnlocked(ctx, 'farm', progress)) return 0;
  const plots = facilityPlaces(ctx, 'farm', progress, {
    ...NO_CLAIMS,
    farmPlots: profile.parcellesAchetees,
  });
  const gains = ctx.content.items.map((item) => {
    const plant = ctx.itemEffect(item.id, 'berryPlant');
    return plant ? ((plant.minYield + plant.maxYield) / 2 - 1) * (item.sellPrice ?? 0) : 0;
  });
  return plots * profile.connexions * Math.max(0, ...gains);
}

/** Articles d'une monnaie en vente à cette étape, avec le prix d'un objet et du lot. */
function shopFor({ ctx, progress }, currency) {
  return ctx.shopEntries.flatMap((entry) => {
    if (entry.currency !== currency) return [];
    const status = shopEntryStatus(ctx, entry, progress, [], Date.now());
    if (status.state !== 'available') return [];
    return [{ entry, item: ctx.item(entry.itemId), price: status.price }];
  });
}

/** Coût total d'un article limité « au total », prix croissant compris (parcelles de ferme). */
function limitedTotal({ ctx, progress }, entry) {
  if (entry.purchaseLimit?.period !== 'total') return null;
  const now = Date.now();
  return sum(
    Array.from({ length: entry.purchaseLimit.lots }, (_, lots) => {
      const bought = lots ? [{ entryId: entry.id, lots, at: new Date(now) }] : [];
      return shopEntryStatus(ctx, entry, progress, bought, now).price;
    }),
  );
}

/** Poké Dollars d'un profil à une étape : gains par jour, prix des articles, coût des Balls. */
export function moneyReport(stage, profile, settings) {
  const { ctx, progress } = stage;
  const fights = moneyPerDay(
    ctx.trainers
      .filter((t) => t.repeatable)
      .map((t) => ({ money: t.money, cooldown: battleCooldownMinutes(ctx, t) })),
    profile.combats,
    profile,
    settings.heuresEveil,
  );
  const dungeons = isTabUnlocked(ctx, 'dungeons', progress)
    ? moneyPerDay(
        ctx.dungeons.map((d) => ({ money: d.money, cooldown: dungeonCooldownMinutes(ctx, d) })),
        profile.donjons,
        profile,
        settings.heuresEveil,
      )
    : 0;
  const expedition = expeditionDay(stage, profile);
  const dig = digDay(stage, profile);
  const farm = farmDay(stage, profile);
  const multiplier = maxMoneyMultiplier(stage);
  const prudent = fights + dungeons;
  const favorable = prudent * multiplier + expedition.reventeMeilleure + dig + farm;
  const shop = shopFor(stage, 'money');
  const toBuy = Math.max(0, expedition.rencontres - expedition.ballsTrouvees);
  const balls = new Map();
  for (const { entry, item, price } of shop.filter((s) => s.item.category === 'ball')) {
    const unit = price / entry.lotSize;
    if (unit < (balls.get(item.name) ?? Infinity)) balls.set(item.name, unit);
  }
  return {
    combats: fights,
    donjons: dungeons,
    expedition,
    fouille: dig,
    ferme: farm,
    multiplicateurMax: multiplier,
    prudent,
    favorable,
    articles: shop.map(({ entry, item, price }) => ({
      id: entry.id,
      nom: entry.lotSize > 1 ? `${item.name} ×${entry.lotSize}` : item.name,
      prix: price,
      total: limitedTotal(stage, entry),
    })),
    balls: { manquantes: toBuy, couts: [...balls].map(([nom, u]) => ({ nom, cout: u * toBuy })) },
  };
}

/** Argent touché une seule fois dans une région : dresseurs uniques, quêtes et collections. */
export function oneTimeMoney({ id, ctx }) {
  const here = (list) => list.filter((x) => x.regionId === id);
  return {
    dresseurs: sum(
      here(ctx.trainers)
        .filter((t) => !t.repeatable)
        .map((t) => t.money),
    ),
    quetes: sum(here(ctx.quests).map((q) => q.rewards.currency)),
    collections: sum(here(ctx.content.collections).map((c) => c.rewards.currency)),
  };
}

/** Nom d'un lot du casino : l'objet (et sa quantité) ou l'espèce. */
function prizeName(ctx, { reward }) {
  if (reward.type === 'pokemon') return ctx.species(reward.speciesId)?.nameFr ?? 'Pokémon inconnu';
  const name = ctx.item(reward.itemId)?.name ?? reward.itemId;
  return reward.quantity > 1 ? `${name} ×${reward.quantity}` : name;
}

/** Jetons à une étape : prix de chaque lot en jetons et en Poké Dollars. null : casino fermé. */
export function casinoReport({ ctx, progress }) {
  if (!isTabUnlocked(ctx, 'casino', progress)) return null;
  const { casino } = ctx.balance;
  return casino.prizes
    .filter((p) => isPrizeUnlocked(ctx, p, progress))
    .map((p) => ({
      id: p.id,
      nom: prizeName(ctx, p),
      jetons: p.coins,
      dollars: coinsPrice(casino, p.coins),
    }));
}

/**
 * Machine à sous : taux de retour exact, et part des joueurs qui atteignent `goal` jetons en
 * partant de `start` (simulation à graines fixes : même contenu, même chiffre).
 */
export function slotReport(casino, start, goal, players = 1000) {
  const bet = Math.max(...casino.bets.filter((b) => b <= start));
  let reached = 0;
  let spins = 0;
  for (let p = 0; p < players; p++) {
    let coins = start;
    for (let s = 0; s < 5000 && coins >= bet && coins < goal; s++) {
      coins += spinSlots(casino, p * 5000 + s, bet).won - bet;
      spins++;
    }
    if (coins >= goal) reached++;
  }
  return {
    retour: slotReturnRate(casino),
    mise: bet,
    reussite: reached / players,
    parties: spins / players,
  };
}

/** Points Combat d'un profil à une étape. null : arènes fermées. */
export function battlePointsReport(stage, profile, settings) {
  const { ctx, progress } = stage;
  if (!isTabUnlocked(ctx, 'arenas', progress)) return null;
  const { arenas } = ctx.balance;
  const perCooldown = arenas.cooldownMinutes
    ? Math.floor((settings.heuresEveil * 60) / arenas.cooldownMinutes) + 1
    : Infinity;
  const perArena = arenas.sameArenaHours ? 24 / arenas.sameArenaHours : Infinity;
  const fights = Math.min(
    profile.connexions * profile.arenes,
    perCooldown,
    settings.arenesDisponibles * perArena,
  );
  const wins = fights * profile.tauxVictoire;
  const at = (gap) =>
    arenaStakes(arenas, arenas.startingRenown, arenas.startingRenown + gap).win.battlePoints;
  const perDay = wins * at(0);
  return {
    victoires: wins,
    parJour: perDay,
    ecarts: [-400, -200, 0, 200, 400].map((gap) => ({ ecart: gap, points: at(gap) })),
    articles: shopFor(stage, 'battlePoints').map(({ entry, item, price }) => ({
      id: entry.id,
      nom: item.name,
      prix: price,
      jours: perDay > 0 ? price / perDay : Infinity,
    })),
  };
}

/**
 * Objets vendus dans plusieurs monnaies ou revendables : ce que chaque prix dit de la valeur d'une
 * monnaie, et les boucles où l'on revend plus cher qu'on n'achète.
 */
export function exchangeReport({ ctx, progress }) {
  const { casino } = ctx.balance;
  const offers = new Map();
  const note = (itemId, key, value) => {
    const row = offers.get(itemId) ?? {};
    if (value < (row[key] ?? Infinity)) row[key] = value;
    offers.set(itemId, row);
  };
  for (const e of shopFor({ ctx, progress }, 'money')) {
    note(e.item.id, 'dollars', e.price / e.entry.lotSize);
    // Cadeau d’achat (Honor Ball) revendu : il baisse le vrai coût de l’objet.
    const { gift } = e.entry;
    const back = gift ? ((ctx.item(gift.itemId)?.sellPrice ?? 0) * gift.quantity) / gift.every : 0;
    note(e.item.id, 'net', e.price / e.entry.lotSize - back);
  }
  for (const e of shopFor({ ctx, progress }, 'battlePoints')) {
    note(e.item.id, 'pc', e.price / e.entry.lotSize);
  }
  if (isTabUnlocked(ctx, 'casino', progress)) {
    for (const p of casino.prizes.filter((x) => isPrizeUnlocked(ctx, x, progress))) {
      if (p.reward.type === 'item') note(p.reward.itemId, 'jetons', p.coins / p.reward.quantity);
    }
  }
  return [...offers].map(([id, row]) => {
    const item = ctx.item(id);
    const cost = Math.min(row.net ?? Infinity, (row.jetons ?? Infinity) * casino.coinPrice);
    return {
      id,
      nom: item.name,
      ...row,
      revente: item.sellPrice,
      boucle: (item.sellPrice ?? 0) >= cost,
    };
  });
}
