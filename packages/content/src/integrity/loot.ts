import type { IntegrityCheck } from './context';
import { findUsages } from './usages';

/** Tables de butin : objets connus, table utilisée quelque part. */
export function checkLootTables(check: IntegrityCheck): void {
  const { content, add, itemIds } = check;
  for (const table of content.lootTables) {
    for (const entry of table.entries) {
      if (!itemIds.has(entry.itemId)) {
        add('error', 'lootTable', table.id, `Objet « ${entry.itemId} » inconnu`);
      }
    }
    if (table.entries.length === 0) add('warning', 'lootTable', table.id, 'Table vide');
    // Même liste d'utilisations que celle montrée avant une suppression.
    if (findUsages(content, 'lootTable', table.id).length === 0) {
      add('warning', 'lootTable', table.id, 'Table utilisée nulle part');
    }
  }
}
