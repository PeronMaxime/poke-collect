# Centre Pokémon

Onglet du Centre Pokémon : un Pokémon K.O. le reste jusqu'à ses soins ; on le met en soins sur
une place libre (le nombre de places dépend des Centres débloqués), un par un ou d'un coup. Les
soins sont courts tant que le joueur n'a aucun badge (`baseHealMinutes`).

## Fichiers

- `CenterPage.tsx` : places en soins, Pokémon qui attendent.

## Données

`usePokemon` (Pokémon K.O.), `useAssistants`, `usePlayerProgress` (places, durée des soins selon les badges), `useNow`.

## Actions

- `useHeal` → met en soins ; l'état d'une place se calcule avec `centerState`.
