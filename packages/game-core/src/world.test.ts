import { describe, expect, it } from 'vitest';
import { seedContent } from '@poke/content/seed';
import { createGameContext, playableContent } from './context';
import { worldSummary } from './world';

describe('worldSummary', () => {
  it('compte les régions activées, dans l’ordre, et leurs espèces activées une seule fois', () => {
    const regions = seedContent.regions.slice(0, 3).map((r, i) => ({
      ...r,
      order: 2 - i,
      enabled: i !== 2,
      speciesIds: [[1, 2, 3], [3, 4], [5]][i]!,
    }));
    const speciesOverrides = [
      ...seedContent.speciesOverrides.filter((o) => o.speciesId > 5),
      { speciesId: 2, enabled: false },
    ] as typeof seedContent.speciesOverrides;
    const ctx = createGameContext(
      playableContent({ ...seedContent, regions, speciesOverrides, versionId: 1 }),
    );
    expect(worldSummary(ctx)).toEqual({
      regions: [regions[1]!.name, regions[0]!.name],
      species: 3,
    });
  });
});
