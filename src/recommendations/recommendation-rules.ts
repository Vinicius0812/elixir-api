export const RECOMMENDATION_THRESHOLD_PERCENT = 60;
export const RECOMMENDATION_LIMIT = 20;
export const NEAR_MATCH_LIMIT = 3;
export const ASSUMED_BASIC_INGREDIENTS = ['Água', 'Gelo', 'Açúcar'] as const;

const assumedBasicNames = new Set(
  ASSUMED_BASIC_INGREDIENTS.map((name) => normalizeIngredientName(name)),
);

export function normalizeIngredientName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ');
}

export function isAssumedBasicIngredient(name: string) {
  return assumedBasicNames.has(normalizeIngredientName(name));
}

export type RecommendationIngredient = {
  id: string;
  name: string;
};

export type RecommendationCandidate<TDrink> = {
  drink: TDrink;
  ingredients: RecommendationIngredient[];
};

export type RankedRecommendation<TDrink> = {
  drink: TDrink;
  match: {
    coveragePercent: number;
    matchedCount: number;
    consideredCount: number;
    isComplete: boolean;
    matchedIngredients: Array<
      RecommendationIngredient & { assumedBasic: boolean }
    >;
    missingIngredients: RecommendationIngredient[];
  };
};

export function rankRecommendations<TDrink extends { name: string }>(
  candidates: RecommendationCandidate<TDrink>[],
  selectedIngredientIds: Set<string>,
) {
  const ranked = candidates
    .filter((candidate) => candidate.ingredients.length > 0)
    .map<RankedRecommendation<TDrink>>((candidate) => {
      const matchedIngredients: RankedRecommendation<TDrink>['match']['matchedIngredients'] =
        [];
      const missingIngredients: RecommendationIngredient[] = [];

      for (const ingredient of candidate.ingredients) {
        const assumedBasic = isAssumedBasicIngredient(ingredient.name);

        if (assumedBasic || selectedIngredientIds.has(ingredient.id)) {
          matchedIngredients.push({ ...ingredient, assumedBasic });
        } else {
          missingIngredients.push(ingredient);
        }
      }

      const consideredCount = candidate.ingredients.length;
      const matchedCount = matchedIngredients.length;
      const coveragePercent = Math.round(
        (matchedCount / consideredCount) * 100,
      );

      return {
        drink: candidate.drink,
        match: {
          coveragePercent,
          matchedCount,
          consideredCount,
          isComplete: missingIngredients.length === 0,
          matchedIngredients,
          missingIngredients,
        },
      };
    })
    .sort((left, right) => {
      if (right.match.coveragePercent !== left.match.coveragePercent) {
        return right.match.coveragePercent - left.match.coveragePercent;
      }

      if (right.match.matchedCount !== left.match.matchedCount) {
        return right.match.matchedCount - left.match.matchedCount;
      }

      if (
        left.match.missingIngredients.length !==
        right.match.missingIngredients.length
      ) {
        return (
          left.match.missingIngredients.length -
          right.match.missingIngredients.length
        );
      }

      return left.drink.name.localeCompare(right.drink.name, 'pt-BR');
    });

  return {
    items: ranked
      .filter(
        (recommendation) =>
          recommendation.match.coveragePercent >=
          RECOMMENDATION_THRESHOLD_PERCENT,
      )
      .slice(0, RECOMMENDATION_LIMIT),
    nearMatches: ranked
      .filter(
        (recommendation) =>
          recommendation.match.coveragePercent <
          RECOMMENDATION_THRESHOLD_PERCENT,
      )
      .slice(0, NEAR_MATCH_LIMIT),
  };
}
