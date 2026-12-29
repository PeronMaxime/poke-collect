// Bilan des trois monnaies du jeu, en Markdown (skill « equilibrage »). Lecture seule : lit un
// fichier de contenu, n'ouvre jamais la base et n'écrit rien. Lancer depuis la racine du dépôt :
//
//   pnpm --silent --filter @poke/api exec tsx ../../.claude/skills/equilibrage/bilan.mjs [options]
//
// Les options sont décrites par --aide ; les profils de joueur et les cibles sont dans reglages.json.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isAbsolute, join } from 'node:path';
import { parseArgs } from 'node:util';
import { gameContentStructureSchema } from '../../../packages/content/src/index.ts';
import {
  battlePointsReport,
  buildStages,
  casinoReport,
  exchangeReport,
  moneyReport,
  oneTimeMoney,
  slotReport,
} from './calculs.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const HELP = `Options :
  --monnaie <pokedollars|jetons|pc|tout>   monnaie à analyser (tout par défaut)
  --etape <région>                         une seule étape, ex. kanto (toutes par défaut)
  --profil <nom>                           profil des tableaux détaillés (regulier par défaut)
  --contenu <fichier.json>                 export de l'admin (content/game-content.json par défaut)
  --avec <chemin>=<valeur>                 essai sans rien modifier, répétable ; ex.
                                           balance.casino.coinPrice=500
                                           shopEntries.ability-patch.price=100000
  --mesures                                liste les mesures utilisables comme cibles`;

const num = (n, digits = 0) =>
  Number.isFinite(n) ? n.toLocaleString('fr-FR', { maximumFractionDigits: digits }) : '—';
const percent = (n) => `${num(n * 100, 1)} %`;
const days = (n) => (n < 0.1 ? '< 0,1' : num(n, n < 10 ? 1 : 0));
const table = (head, rows) =>
  [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');

/** Arrêt avec un message lisible, sans pile d'appels. */
function fail(message) {
  console.error(message);
  process.exit(1);
}

/** Remplace une valeur du contenu ; une liste se parcourt par `id` (shopEntries.revive.price). */
function applyChange(content, change) {
  const [path, raw] = [change.slice(0, change.indexOf('=')), change.slice(change.indexOf('=') + 1)];
  const keys = path.split('.');
  const last = keys.pop();
  const step = (node, key) => (Array.isArray(node) ? node.find((x) => x.id === key) : node?.[key]);
  const parent = keys.reduce(step, content);
  if (!change.includes('=') || parent?.[last] === undefined) {
    fail(`--avec : chemin inconnu « ${path} »`);
  }
  try {
    parent[last] = JSON.parse(raw);
  } catch {
    fail(`--avec : valeur illisible « ${raw} »`);
  }
}

/** Contenu validé par le schéma du jeu, essais appliqués. */
function loadContent(file, changes = []) {
  const path = isAbsolute(file) ? file : join(ROOT, file);
  const content = JSON.parse(readFileSync(path, 'utf8'));
  for (const change of changes) applyChange(content, change);
  const parsed = gameContentStructureSchema.safeParse(content);
  if (!parsed.success) fail(`Contenu refusé par le schéma : ${parsed.error.issues[0].message}`);
  return parsed.data;
}

/** Tous les calculs d'un contenu : par étape, puis par profil. */
function analyse(content, settings) {
  return buildStages(content).map((stage) => ({
    stage,
    unique: oneTimeMoney(stage),
    casino: casinoReport(stage),
    echanges: exchangeReport(stage),
    profils: Object.fromEntries(
      Object.entries(settings.profils).map(([name, profile]) => [
        name,
        {
          argent: moneyReport(stage, profile, settings),
          pc: battlePointsReport(stage, profile, settings),
        },
      ]),
    ),
  }));
}

/** Mesures à plat (nom → valeur) d'une étape et d'un profil : cibles et comparaisons s'en servent. */
function measures(result, profileName) {
  const { argent, pc } = result.profils[profileName];
  const flat = {
    'pokedollars.combatsParJour': argent.prudent,
    'pokedollars.maximumParJour': argent.favorable,
    'pokedollars.ballsManquantesParJour': argent.balls.manquantes,
  };
  for (const a of argent.articles) flat[`pokedollars.jours.${a.id}`] = a.prix / argent.prudent;
  for (const p of result.casino ?? []) flat[`jetons.jours.${p.id}`] = p.dollars / argent.prudent;
  if (pc) flat['pc.parJour'] = pc.parJour;
  for (const a of pc?.articles ?? []) flat[`pc.jours.${a.id}`] = a.jours;
  return flat;
}

function printMoney(results, profileName) {
  console.log('\n## Poké Dollars (₽)\n\n### Gains par jour\n');
  console.log(
    table(
      [
        'Étape',
        'Profil',
        'Combats',
        'Donjons',
        'Butin revendu (médian)',
        'Fouille',
        'Baies',
        'Prudent',
        'Maximum',
      ],
      results.flatMap(({ stage, profils }) =>
        Object.entries(profils).map(([name, { argent: a }]) => [
          stage.name,
          name,
          ...[a.combats, a.donjons, a.expedition.revente, a.fouille, a.ferme, a.prudent].map((n) =>
            num(n),
          ),
          `${num(a.favorable)} (combats × ${num(a.multiplicateurMax, 2)})`,
        ]),
      ),
    ),
  );
  console.log('\n### Argent touché une seule fois, par région\n');
  console.log(
    table(
      ['Région', 'Dresseurs uniques', 'Quêtes', 'Collections'],
      results.map(({ stage, unique: u }) => [
        stage.name,
        num(u.dresseurs),
        num(u.quetes),
        num(u.collections),
      ]),
    ),
  );
  console.log(`\n### Balls par jour (profil ${profileName}, une Ball par rencontre)\n`);
  console.log(
    table(
      [
        'Étape',
        'Rencontres',
        'Balls trouvées',
        'À acheter',
        'Coût selon la Ball',
        'Part du gain prudent',
      ],
      results.map(({ stage, profils }) => {
        const { expedition, balls, prudent } = profils[profileName].argent;
        return [
          stage.name,
          num(expedition.rencontres),
          num(expedition.ballsTrouvees),
          num(balls.manquantes),
          balls.couts.map((c) => `${c.nom} ${num(c.cout)}`).join(', '),
          balls.couts.map((c) => percent(c.cout / prudent)).join(', '),
        ];
      }),
    ),
  );
  const last = results.at(-1);
  const { argent } = last.profils[profileName];
  console.log(`\n### Boutique : jours pour s'offrir un lot (${last.stage.name}, ${profileName})\n`);
  console.log(
    table(
      ['Article', 'Prix', 'Jours (prudent)', 'Jours (maximum)', 'Tout acheter'],
      argent.articles.map((a) => [
        `${a.nom} (${a.id})`,
        num(a.prix),
        days(a.prix / argent.prudent),
        days(a.prix / argent.favorable),
        a.total === null ? 'illimité' : `${num(a.total)} ₽, ${days(a.total / argent.prudent)} j`,
      ]),
    ),
  );
}

function printCoins(results, profileName, content, settings) {
  console.log('\n## Jetons du casino\n');
  const { casino } = content.balance;
  const goal = Math.max(...casino.prizes.map((p) => p.coins));
  const slot = slotReport(casino, settings.jetonsDepart, goal);
  console.log(
    `- Prix d'un jeton : ${num(casino.coinPrice)} ₽ ; offerts une fois : ${casino.welcomeCoins}`,
  );
  console.log(`- Machine à sous : rend ${percent(slot.retour)} des mises (calcul exact)`);
  console.log(
    `- Partir de ${settings.jetonsDepart} jetons, miser ${slot.mise} : ${percent(slot.reussite)} des joueurs atteignent ${num(goal)} jetons (1 000 joueurs simulés, ${num(slot.parties)} parties en moyenne)`,
  );
  const open = results.filter((r) => r.casino);
  if (open.length === 0) return console.log('- Casino fermé à cette étape');
  const last = open.at(-1);
  console.log(`\n### Lots achetés sans jouer, en jours de gain prudent (${profileName})\n`);
  console.log(
    table(
      ['Lot', 'Jetons', '₽', ...open.map((r) => r.stage.name)],
      groupPrizes(last.casino).map((p) => [
        p.nom,
        num(p.jetons),
        num(p.dollars),
        ...open.map((r) =>
          r.casino.some((x) => x.id === p.id)
            ? days(p.dollars / r.profils[profileName].argent.prudent)
            : 'fermé',
        ),
      ]),
    ),
  );
}

/** Regroupe les lots ou articles voisins de même prix (les 21 Aromates) en une seule ligne. */
function groupPrizes(list, price = (x) => x.jetons) {
  const groups = new Map();
  for (const p of list) {
    const key = `${p.nom.split(' ')[0]}|${price(p)}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups.values()].map((g) =>
    g.length > 1 ? { ...g[0], nom: `${g[0].nom.split(' ')[0]} (${g.length} au choix)` } : g[0],
  );
}

function printBattlePoints(results, profileName) {
  console.log('\n## Points Combat (PC)\n');
  const open = results.filter((r) => r.profils[profileName].pc);
  if (open.length === 0) return console.log('Arènes fermées à cette étape.');
  const last = open.at(-1);
  console.log(
    table(
      ['Profil', 'Victoires par jour', 'PC par jour (à renommée égale)'],
      Object.entries(last.profils).map(([name, { pc }]) => [
        name,
        num(pc.victoires, 1),
        num(pc.parJour, 1),
      ]),
    ),
  );
  const { pc } = last.profils[profileName];
  console.log('\nPC par victoire selon l’écart de renommée (arène − challenger) :\n');
  console.log(
    table(
      pc.ecarts.map((e) => (e.ecart > 0 ? `+${e.ecart}` : String(e.ecart))),
      [pc.ecarts.map((e) => num(e.points))],
    ),
  );
  console.log(`\n### Boutique de combat (${profileName}, étape ${last.stage.name})\n`);
  console.log(
    table(
      ['Prix en PC', 'Jours', 'Articles'],
      [...new Set(pc.articles.map((a) => a.prix))]
        .sort((a, b) => a - b)
        .map((price) => {
          const same = pc.articles.filter((a) => a.prix === price);
          const names = groupPrizes(same, (a) => a.prix).map((a) => a.nom);
          return [num(price), days(same[0].jours), names.join(', ')];
        }),
    ),
  );
}

function printExchange(results) {
  const { stage, echanges } = results.at(-1);
  console.log(`\n## Entre monnaies (étape ${stage.name})\n`);
  const several = echanges.filter(
    (o) => [o.dollars, o.jetons, o.pc].filter((x) => x != null).length > 1,
  );
  const ratio = (a, b) => (a != null && b ? num(a / b) : '—');
  const { coinPrice } = stage.ctx.balance.casino;
  console.log('Même objet vendu dans plusieurs monnaies :\n');
  console.log(
    table(
      ['Objet', '₽', 'Jetons', 'PC', 'Un PC vaut (₽)'],
      groupPrizes(several, (o) => `${o.dollars}/${o.jetons}/${o.pc}`).map((o) => [
        o.nom,
        num(o.dollars ?? NaN),
        num(o.jetons ?? NaN),
        num(o.pc ?? NaN),
        ratio(o.dollars ?? (o.jetons != null ? o.jetons * coinPrice : null), o.pc),
      ]),
    ),
  );
  const resold = echanges
    .filter((o) => o.pc && o.revente)
    .sort((a, b) => b.revente / b.pc - a.revente / a.pc);
  if (resold.length > 0) {
    console.log(
      `\nMeilleure revente d'un achat en PC : ${resold[0].nom}, ${num(resold[0].revente / resold[0].pc)} ₽ par PC.`,
    );
  }
  const loops = echanges.filter((o) => o.boucle);
  console.log(
    loops.length === 0
      ? '\nBoucles d’argent (acheter en ₽ ou en jetons puis revendre) : aucune.'
      : `\n⚠️ Boucles d’argent : ${loops.map((o) => o.nom).join(', ')}.`,
  );
}

/** Cibles de reglages.json face aux mesures ; sans cible, rien n'est jugé. */
function printTargets(results, settings) {
  console.log('\n## Cibles\n');
  if (settings.cibles.length === 0) {
    return console.log(
      'Aucune cible dans reglages.json : équilibre NON ÉVALUÉ, chiffres seulement.',
    );
  }
  const rows = settings.cibles.flatMap((c) =>
    results
      .filter((r) => !c.etape || r.stage.id === c.etape)
      .map((r) => {
        const value = measures(r, c.profil ?? 'regulier')[c.mesure];
        const ok = value >= (c.min ?? -Infinity) && value <= (c.max ?? Infinity);
        const verdict =
          value === undefined ? 'NON ÉVALUÉ (indisponible)' : ok ? 'atteinte' : 'HORS CIBLE';
        const range = `${c.min ?? '…'} à ${c.max ?? '…'}`;
        return [
          c.mesure,
          r.stage.name,
          c.profil ?? 'regulier',
          range,
          num(value ?? NaN, 1),
          verdict,
        ];
      }),
  );
  console.log(table(['Mesure', 'Étape', 'Profil', 'Cible', 'Valeur', 'Verdict'], rows));
}

/**
 * Essai `--avec` : seulement les mesures qui changent d'au moins 0,1 %. Les mesures voisines aux
 * mêmes valeurs (les 21 Aromates) tiennent en une ligne.
 */
function printComparison(before, after, profileName, changes) {
  console.log(`\n## Effet de l'essai (${changes.join(' ; ')}), profil ${profileName}\n`);
  const rows = new Map();
  for (const result of after) {
    const was = measures(
      before.find((r) => r.stage.id === result.stage.id),
      profileName,
    );
    for (const [name, value] of Object.entries(measures(result, profileName))) {
      const old = was[name];
      if (old === undefined || Math.abs(value - old) <= Math.abs(old) * 0.001) continue;
      const family = name.slice(0, name.lastIndexOf('.'));
      const key = [result.stage.id, family, old, value].join('|');
      const row = rows.get(key) ?? { stage: result.stage.name, name, old, value, others: 0 };
      if (rows.has(key)) row.others++;
      rows.set(key, row);
    }
  }
  if (rows.size === 0) return console.log('Aucune mesure ne change.');
  console.log(
    table(
      ['Étape', 'Mesure', 'Avant', 'Après', 'Écart'],
      [...rows.values()].map((r) => [
        r.stage,
        r.others ? `${r.name} (+ ${r.others} de même valeur)` : r.name,
        num(r.old, 2),
        num(r.value, 2),
        percent(r.value / r.old - 1),
      ]),
    ),
  );
}

function main() {
  const { values: opt } = parseArgs({
    options: {
      monnaie: { type: 'string', default: 'tout' },
      etape: { type: 'string' },
      profil: { type: 'string', default: 'regulier' },
      contenu: { type: 'string', default: 'content/game-content.json' },
      avec: { type: 'string', multiple: true, default: [] },
      mesures: { type: 'boolean', default: false },
      aide: { type: 'boolean', default: false },
    },
  });
  if (opt.aide) return console.log(HELP);
  const wants = (name) => opt.monnaie === 'tout' || opt.monnaie === name;
  if (!['tout', 'pokedollars', 'jetons', 'pc'].includes(opt.monnaie)) fail(HELP);
  const settings = JSON.parse(readFileSync(new URL('./reglages.json', import.meta.url), 'utf8'));
  if (!settings.profils[opt.profil]) {
    fail(`Profil inconnu : ${opt.profil} (${Object.keys(settings.profils).join(', ')})`);
  }
  const run = (changes) => {
    const content = loadContent(opt.contenu, changes);
    const all = analyse(content, settings);
    const kept = opt.etape ? all.filter((r) => r.stage.id === opt.etape) : all;
    if (kept.length === 0)
      fail(`Étape inconnue : ${opt.etape} (${all.map((r) => r.stage.id).join(', ')})`);
    return { content, results: kept };
  };
  const { content, results } = run(opt.avec);
  if (opt.mesures) return console.log(Object.keys(measures(results.at(-1), opt.profil)).join('\n'));

  console.log(
    `# Bilan des monnaies\n\nContenu : ${opt.contenu}. Une étape = tout est fini jusqu'à cette région.`,
  );
  if (opt.avec.length) printComparison(run([]).results, results, opt.profil, opt.avec);
  if (wants('pokedollars')) printMoney(results, opt.profil);
  if (wants('jetons')) printCoins(results, opt.profil, content, settings);
  if (wants('pc')) printBattlePoints(results, opt.profil);
  if (opt.monnaie === 'tout') printExchange(results);
  printTargets(results, settings);
}

main();
