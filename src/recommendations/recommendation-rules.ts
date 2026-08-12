import { IngredientRole } from '@prisma/client';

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

export type RecommendationSubstitution = {
  substituteIngredient: {
    id: string;
    name: string;
  };
  compatibilityPercent: number;
  note: string | null;
};

export type RecommendationIngredient = {
  id: string;
  name: string;
  role?: IngredientRole;
  substitutions?: RecommendationSubstitution[];
};

export type RecommendationCandidate<TDrink> = {
  drink: TDrink;
  ingredients: RecommendationIngredient[];
};

type MatchedIngredient = RecommendationIngredient & {
  assumedBasic: boolean;
  matchType: 'direct' | 'assumed' | 'substitution';
  substitutedWith?: {
    id: string;
    name: string;
    compatibilityPercent: number;
    note: string | null;
  };
};

export type RankedRecommendation<TDrink> = {
  drink: TDrink;
  match: {
    coveragePercent: number;
    matchedCount: number;
    consideredCount: number;
    directMatchCount: number;
    substitutionCount: number;
    isComplete: boolean;
    matchedIngredients: MatchedIngredient[];
    missingIngredients: RecommendationIngredient[];
    optionalMissingIngredients: RecommendationIngredient[];
    garnishIngredients: RecommendationIngredient[];
  };
};

function matchIngredient(
  ingredient: RecommendationIngredient,
  selectedIngredientIds: Set<string>,
) {
  if (selectedIngredientIds.has(ingredient.id)) {
    return {
      score: 1,
      value: {
        ...ingredient,
        assumedBasic: false,
        matchType: 'direct' as const,
      },
    };
  }

  if (isAssumedBasicIngredient(ingredient.name)) {
    return {
      score: 1,
      value: {
        ...ingredient,
        assumedBasic: true,
        matchType: 'assumed' as const,
      },
    };
  }

  const substitution = [...(ingredient.substitutions ?? [])]
    .filter((item) => selectedIngredientIds.has(item.substituteIngredient.id))
    .sort(
      (left, right) => right.compatibilityPercent - left.compatibilityPercent,
    )[0];

  if (!substitution) {
    return null;
  }

  return {
    score: substitution.compatibilityPercent / 100,
    value: {
      ...ingredient,
      assumedBasic: false,
      matchType: 'substitution' as const,
      substitutedWith: {
        ...substitution.substituteIngredient,
        compatibilityPercent: substitution.compatibilityPercent,
        note: substitution.note,
      },
    },
  };
}

export function rankRecommendations<TDrink extends { name: string }>(
  candidates: RecommendationCandidate<TDrink>[],
  selectedIngredientIds: Set<string>,
) {
  const ranked = candidates
    .filter((candidate) => candidate.ingredients.length > 0)
    .map<RankedRecommendation<TDrink>>((candidate) => {
      const matchedIngredients: MatchedIngredient[] = [];
      const missingIngredients: RecommendationIngredient[] = [];
      const optionalMissingIngredients: RecommendationIngredient[] = [];
      const garnishIngredients: RecommendationIngredient[] = [];
      let matchScore = 0;
      let directMatchCount = 0;
      let substitutionCount = 0;

      const essentialIngredients = candidate.ingredients.filter(
        (ingredient) =>
          (ingredient.role ?? IngredientRole.ESSENTIAL) ===
          IngredientRole.ESSENTIAL,
      );

      for (const ingredient of candidate.ingredients) {
        const role = ingredient.role ?? IngredientRole.ESSENTIAL;
        const match = matchIngredient(ingredient, selectedIngredientIds);

        if (role === IngredientRole.GARNISH) {
          garnishIngredients.push(ingredient);
          continue;
        }

        if (match) {
          matchedIngredients.push(match.value);
          if (role === IngredientRole.ESSENTIAL) {
            matchScore += match.score;
            if (match.value.matchType === 'direct') {
              directMatchCount += 1;
            }
            if (match.value.matchType === 'substitution') {
              substitutionCount += 1;
            }
          }
          continue;
        }

        if (role === IngredientRole.OPTIONAL) {
          optionalMissingIngredients.push(ingredient);
        } else {
          missingIngredients.push(ingredient);
        }
      }

      const consideredCount = essentialIngredients.length;
      const coveragePercent = consideredCount
        ? Math.round((matchScore / consideredCount) * 100)
        : 100;

      return {
        drink: candidate.drink,
        match: {
          coveragePercent,
          matchedCount: consideredCount - missingIngredients.length,
          consideredCount,
          directMatchCount,
          substitutionCount,
          isComplete: missingIngredients.length === 0,
          matchedIngredients,
          missingIngredients,
          optionalMissingIngredients,
          garnishIngredients,
        },
      };
    })
    .sort((left, right) => {
      if (right.match.coveragePercent !== left.match.coveragePercent) {
        return right.match.coveragePercent - left.match.coveragePercent;
      }

      if (right.match.directMatchCount !== left.match.directMatchCount) {
        return right.match.directMatchCount - left.match.directMatchCount;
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
