import {
  isAssumedBasicIngredient,
  normalizeIngredientName,
  rankRecommendations,
} from './recommendation-rules';

const candidate = (
  id: string,
  name: string,
  ingredients: Array<{ id: string; name: string }>,
) => ({
  drink: { id, name },
  ingredients,
});

describe('recommendation rules', () => {
  it('normalizes accents, whitespace and casing', () => {
    expect(normalizeIngredientName('  AÇÚCAR   Refinado ')).toBe(
      'acucar refinado',
    );
  });

  it('recognizes only exact assumed basics', () => {
    expect(isAssumedBasicIngredient('Água')).toBe(true);
    expect(isAssumedBasicIngredient(' gelo ')).toBe(true);
    expect(isAssumedBasicIngredient('Açúcar')).toBe(true);
    expect(isAssumedBasicIngredient('Água com gás')).toBe(false);
    expect(isAssumedBasicIngredient('Xarope de açúcar')).toBe(false);
  });

  it('places recipes at the 60 percent boundary in the main results', () => {
    const result = rankRecommendations(
      [
        candidate('drink-1', 'Teste 60', [
          { id: 'gin', name: 'Gin' },
          { id: 'limao', name: 'Limão' },
          { id: 'vermute', name: 'Vermute' },
          { id: 'tonica', name: 'Água tônica' },
          { id: 'gelo', name: 'Gelo' },
        ]),
      ],
      new Set(['gin', 'limao']),
    );

    expect(result.items[0].match).toMatchObject({
      coveragePercent: 60,
      matchedCount: 3,
      consideredCount: 5,
      isComplete: false,
    });
    expect(result.nearMatches).toHaveLength(0);
  });

  it('returns complete recipes first and keeps lower coverage as near matches', () => {
    const result = rankRecommendations(
      [
        candidate('complete', 'Completo', [
          { id: 'gin', name: 'Gin' },
          { id: 'sugar', name: 'Açúcar' },
        ]),
        candidate('partial', 'Parcial', [
          { id: 'rum', name: 'Rum' },
          { id: 'coconut', name: 'Leite de coco' },
          { id: 'pineapple', name: 'Suco de abacaxi' },
        ]),
      ],
      new Set(['gin', 'rum']),
    );

    expect(result.items[0]).toMatchObject({
      drink: { id: 'complete' },
      match: { coveragePercent: 100, isComplete: true },
    });
    expect(result.nearMatches[0]).toMatchObject({
      drink: { id: 'partial' },
      match: { coveragePercent: 33, isComplete: false },
    });
  });

  it('uses matched count and name as deterministic tie breakers', () => {
    const result = rankRecommendations(
      [
        candidate('short', 'Zulu', [{ id: 'gin', name: 'Gin' }]),
        candidate('long', 'Alfa', [
          { id: 'gin', name: 'Gin' },
          { id: 'lemon', name: 'Limão' },
          { id: 'tonic', name: 'Tônica' },
        ]),
      ],
      new Set(['gin', 'lemon', 'tonic']),
    );

    expect(result.items.map((item) => item.drink.id)).toEqual([
      'long',
      'short',
    ]);
  });
});
