import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { DrinkStatus, IngredientRole, PrismaClient } from '@prisma/client';
import { Pool } from 'pg';

type SeedIngredient = {
  name: string;
  amount?: string;
  unit?: string;
  role?: IngredientRole;
};

type SeedDrink = {
  name: string;
  slug: string;
  category: string;
  description: string;
  instructions: string;
  imageUrl?: string;
  isAlcoholic: boolean;
  ingredients: SeedIngredient[];
};

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const drinks: SeedDrink[] = [
  {
    name: 'Margarita',
    slug: 'margarita',
    category: 'Clássicos',
    description: 'Tequila, cítrico e licor de laranja com borda de sal.',
    instructions:
      'Agite tequila, triple sec e suco de limão com gelo. Coe para uma taça com borda de sal e finalize com limão.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/5noda61589575158.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Tequila', amount: '45', unit: 'ml' },
      { name: 'Triple Sec', amount: '15', unit: 'ml' },
      { name: 'Suco de Limão', amount: '30', unit: 'ml' },
      { name: 'Sal', unit: 'para a borda' },
    ],
  },
  {
    name: 'Caipirinha',
    slug: 'caipirinha',
    category: 'Brasileiros',
    description: 'O clássico brasileiro de cachaça, limão e açúcar.',
    instructions:
      'Macere o limão com o açúcar, complete o copo com gelo e adicione a cachaça. Misture e sirva.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/jgvn7p1582484435.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Limão', amount: '1', unit: 'unidade' },
      { name: 'Açúcar', amount: '2', unit: 'colheres de chá' },
      { name: 'Cachaça', amount: '75', unit: 'ml' },
      { name: 'Gelo', unit: 'a gosto' },
    ],
  },
  {
    name: 'Mojito',
    slug: 'mojito',
    category: 'Refrescantes',
    description: 'Rum, hortelã e limão em uma mistura leve e refrescante.',
    instructions:
      'Macere hortelã, açúcar e limão. Adicione gelo e rum, complete com água com gás e misture suavemente.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/metwgh1606770327.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Rum Branco', amount: '60', unit: 'ml' },
      { name: 'Suco de Limão', amount: '25', unit: 'ml' },
      { name: 'Açúcar', amount: '2', unit: 'colheres de chá' },
      { name: 'Hortelã', amount: '8', unit: 'folhas' },
      { name: 'Água com Gás', unit: 'para completar' },
      { name: 'Gelo', unit: 'a gosto' },
    ],
  },
  {
    name: 'Cosmopolitan',
    slug: 'cosmopolitan',
    category: 'Contemporâneos',
    description: 'Vodka cítrica, cranberry e licor de laranja.',
    instructions:
      'Agite todos os ingredientes com gelo e coe para uma taça gelada. Finalize com casca de limão.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/kpsajh1504368362.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Vodka Citron', amount: '45', unit: 'ml' },
      { name: 'Licor de Laranja', amount: '15', unit: 'ml' },
      { name: 'Suco de Cranberry', amount: '15', unit: 'ml' },
      { name: 'Suco de Limão', amount: '8', unit: 'ml' },
      { name: 'Casca de Limão', unit: 'para finalizar' },
    ],
  },
  {
    name: 'Old Fashioned',
    slug: 'old-fashioned',
    category: 'Clássicos',
    description: 'Bourbon, bitter e açúcar em um clássico direto e aromático.',
    instructions:
      'Dissolva o açúcar com bitter e água. Adicione gelo e bourbon, mexa e perfume com casca de laranja.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/vrwquq1478252802.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Bourbon', amount: '45', unit: 'ml' },
      { name: 'Angostura Bitter', amount: '2', unit: 'dashes' },
      { name: 'Açúcar', amount: '1', unit: 'cubo' },
      { name: 'Água', unit: 'algumas gotas' },
      { name: 'Casca de Laranja', unit: 'para finalizar' },
    ],
  },
  {
    name: 'Negroni',
    slug: 'negroni',
    category: 'Clássicos',
    description: 'Gin, Campari e vermute em partes iguais.',
    instructions:
      'Mexa gin, Campari e vermute com gelo. Coe para um copo baixo com gelo e finalize com laranja.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/qgdu971561574065.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Gin', amount: '30', unit: 'ml' },
      { name: 'Campari', amount: '30', unit: 'ml' },
      { name: 'Vermute Rosso', amount: '30', unit: 'ml' },
      { name: 'Casca de Laranja', unit: 'para finalizar' },
    ],
  },
  {
    name: 'Whiskey Sour',
    slug: 'whiskey-sour',
    category: 'Sours',
    description: 'Whiskey equilibrado com limão, açúcar e espuma.',
    instructions:
      'Bata os ingredientes primeiro sem gelo e depois com gelo. Coe para um copo baixo e finalize com bitter.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/hbkfsh1589574990.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Whiskey', amount: '45', unit: 'ml' },
      { name: 'Suco de Limão', amount: '30', unit: 'ml' },
      { name: 'Xarope de Açúcar', amount: '15', unit: 'ml' },
      { name: 'Clara de Ovo', amount: '1', unit: 'unidade' },
      { name: 'Angostura Bitter', unit: 'opcional' },
    ],
  },
  {
    name: 'Dry Martini',
    slug: 'dry-martini',
    category: 'Clássicos',
    description: 'Gin e vermute seco em uma receita elegante e minimalista.',
    instructions:
      'Mexa gin e vermute com gelo, coe para uma taça gelada e finalize com azeitona ou casca de limão.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/6ck9yi1589574317.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Gin', amount: '60', unit: 'ml' },
      { name: 'Vermute Seco', amount: '10', unit: 'ml' },
      { name: 'Azeitona Verde', amount: '1', unit: 'unidade' },
      { name: 'Casca de Limão', unit: 'opcional' },
    ],
  },
  {
    name: 'Daiquiri',
    slug: 'daiquiri',
    category: 'Sours',
    description: 'Rum branco, limão e açúcar em equilíbrio clássico.',
    instructions:
      'Agite todos os ingredientes com gelo e coe para uma taça coupe previamente gelada.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/usuuur1439906797.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Rum Branco', amount: '45', unit: 'ml' },
      { name: 'Suco de Limão', amount: '25', unit: 'ml' },
      { name: 'Xarope de Açúcar', amount: '15', unit: 'ml' },
    ],
  },
  {
    name: 'Piña Colada',
    slug: 'pina-colada',
    category: 'Tropicais',
    description: 'Rum, coco e abacaxi em um clássico tropical cremoso.',
    instructions:
      'Bata rum, leite de coco, suco de abacaxi e gelo até ficar cremoso. Sirva e decore.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/cpf4j51504371346.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Rum Branco', amount: '30', unit: 'ml' },
      { name: 'Leite de Coco', amount: '30', unit: 'ml' },
      { name: 'Suco de Abacaxi', amount: '90', unit: 'ml' },
      { name: 'Abacaxi', unit: 'para decorar' },
      { name: 'Cereja', unit: 'para decorar' },
      { name: 'Gelo', unit: 'a gosto' },
    ],
  },
  {
    name: 'Espresso Martini',
    slug: 'espresso-martini',
    category: 'Contemporâneos',
    description: 'Vodka, café e licor com textura cremosa.',
    instructions:
      'Agite vigorosamente todos os ingredientes com gelo, coe para uma taça e decore com grãos de café.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/n0sx531504372951.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Vodka', amount: '40', unit: 'ml' },
      { name: 'Licor de Café', amount: '20', unit: 'ml' },
      { name: 'Espresso', amount: '30', unit: 'ml' },
      { name: 'Xarope de Açúcar', amount: '10', unit: 'ml' },
      { name: 'Grãos de Café', amount: '3', unit: 'unidades' },
    ],
  },
  {
    name: 'Tom Collins',
    slug: 'tom-collins',
    category: 'Refrescantes',
    description: 'Gin, limão e água com gás em um long drink refrescante.',
    instructions:
      'Misture gin, limão e xarope em um copo com gelo. Complete com água com gás e finalize com limão.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/7cll921606854636.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Gin', amount: '45', unit: 'ml' },
      { name: 'Suco de Limão', amount: '30', unit: 'ml' },
      { name: 'Xarope de Açúcar', amount: '15', unit: 'ml' },
      { name: 'Água com Gás', unit: 'para completar' },
      { name: 'Rodela de Limão', unit: 'para decorar' },
      { name: 'Gelo', unit: 'a gosto' },
    ],
  },
  {
    name: 'French 75',
    slug: 'french-75',
    category: 'Espumantes',
    description: 'Gin, limão e espumante em uma combinação vibrante.',
    instructions:
      'Agite gin, limão e xarope com gelo. Coe para uma flute, complete com espumante e finalize com limão.',
    imageUrl:
      'https://www.thecocktaildb.com/images/media/drink/hrxfbl1606773109.jpg',
    isAlcoholic: true,
    ingredients: [
      { name: 'Gin', amount: '30', unit: 'ml' },
      { name: 'Suco de Limão', amount: '15', unit: 'ml' },
      { name: 'Xarope de Açúcar', amount: '15', unit: 'ml' },
      { name: 'Espumante Brut', amount: '60', unit: 'ml' },
      { name: 'Casca de Limão', unit: 'para finalizar' },
    ],
  },
  {
    name: 'Moscow Mule',
    slug: 'moscow-mule',
    category: 'Refrescantes',
    description: 'Vodka, limão e ginger beer em um long drink aromático.',
    instructions:
      'Encha uma caneca com gelo, adicione vodka e limão, complete com ginger beer e misture suavemente.',
    isAlcoholic: true,
    ingredients: [
      { name: 'Vodka', amount: '50', unit: 'ml' },
      { name: 'Suco de Limão', amount: '20', unit: 'ml' },
      { name: 'Ginger Beer', amount: '100', unit: 'ml' },
      { name: 'Gelo', unit: 'a gosto' },
      { name: 'Rodela de Limão', unit: 'para decorar' },
    ],
  },
  {
    name: 'Gin Tônica',
    slug: 'gin-tonica',
    category: 'Refrescantes',
    description: 'Gin e tônica em uma combinação simples, seca e aromática.',
    instructions:
      'Sirva o gin em uma taça com bastante gelo, complete com água tônica e finalize com limão.',
    isAlcoholic: true,
    ingredients: [
      { name: 'Gin', amount: '50', unit: 'ml' },
      { name: 'Água Tônica', amount: '150', unit: 'ml' },
      { name: 'Gelo', unit: 'a gosto' },
      { name: 'Rodela de Limão', unit: 'para decorar' },
    ],
  },
  {
    name: 'Cuba Libre',
    slug: 'cuba-libre',
    category: 'Refrescantes',
    description: 'Rum, cola e limão em um clássico descontraído.',
    instructions:
      'Adicione rum e limão a um copo com gelo, complete com refrigerante de cola e misture.',
    isAlcoholic: true,
    ingredients: [
      { name: 'Rum Branco', amount: '50', unit: 'ml' },
      { name: 'Refrigerante de Cola', amount: '120', unit: 'ml' },
      { name: 'Suco de Limão', amount: '10', unit: 'ml' },
      { name: 'Gelo', unit: 'a gosto' },
    ],
  },
  {
    name: 'Aperol Spritz',
    slug: 'aperol-spritz',
    category: 'Espumantes',
    description: 'Aperol, prosecco e soda em um aperitivo leve.',
    instructions:
      'Monte em uma taça com gelo: prosecco, Aperol e água com gás. Finalize com laranja.',
    isAlcoholic: true,
    ingredients: [
      { name: 'Prosecco', amount: '90', unit: 'ml' },
      { name: 'Aperol', amount: '60', unit: 'ml' },
      { name: 'Água com Gás', amount: '30', unit: 'ml' },
      { name: 'Gelo', unit: 'a gosto' },
      { name: 'Rodela de Laranja', unit: 'para decorar' },
    ],
  },
  {
    name: 'Mai Tai',
    slug: 'mai-tai',
    category: 'Tropicais',
    description: 'Rum, cítricos e amêndoas em um clássico tiki.',
    instructions:
      'Agite os ingredientes com gelo, sirva em copo baixo e complete com gelo triturado.',
    isAlcoholic: true,
    ingredients: [
      { name: 'Rum Envelhecido', amount: '45', unit: 'ml' },
      { name: 'Licor de Laranja', amount: '15', unit: 'ml' },
      { name: 'Suco de Limão', amount: '25', unit: 'ml' },
      { name: 'Xarope de Orgeat', amount: '15', unit: 'ml' },
      { name: 'Gelo', unit: 'a gosto' },
    ],
  },
  {
    name: 'Bloody Mary',
    slug: 'bloody-mary',
    category: 'Contemporâneos',
    description: 'Vodka, tomate, limão e especiarias em um coquetel salgado.',
    instructions:
      'Misture delicadamente todos os ingredientes com gelo e sirva em copo alto. Ajuste os temperos.',
    isAlcoholic: true,
    ingredients: [
      { name: 'Vodka', amount: '45', unit: 'ml' },
      { name: 'Suco de Tomate', amount: '90', unit: 'ml' },
      { name: 'Suco de Limão', amount: '15', unit: 'ml' },
      { name: 'Molho Inglês', amount: '2', unit: 'dashes' },
      { name: 'Molho de Pimenta', amount: '2', unit: 'dashes' },
      { name: 'Sal', unit: 'a gosto' },
      { name: 'Pimenta-do-Reino', unit: 'a gosto' },
      { name: 'Gelo', unit: 'a gosto' },
    ],
  },
  {
    name: 'Mojito Sem Álcool',
    slug: 'mojito-sem-alcool',
    category: 'Sem Álcool',
    description: 'Limão, hortelã e água com gás em uma opção refrescante.',
    instructions:
      'Macere hortelã, açúcar e limão. Adicione gelo, complete com água com gás e misture.',
    isAlcoholic: false,
    ingredients: [
      { name: 'Suco de Limão', amount: '25', unit: 'ml' },
      { name: 'Hortelã', amount: '8', unit: 'folhas' },
      { name: 'Açúcar', amount: '2', unit: 'colheres de chá' },
      { name: 'Água com Gás', amount: '120', unit: 'ml' },
      { name: 'Gelo', unit: 'a gosto' },
    ],
  },
  {
    name: 'Shirley Temple',
    slug: 'shirley-temple',
    category: 'Sem Álcool',
    description: 'Ginger ale, grenadine e limão em um mocktail frutado.',
    instructions:
      'Monte em um copo com gelo, adicione grenadine e limão, complete com ginger ale e decore.',
    isAlcoholic: false,
    ingredients: [
      { name: 'Ginger Ale', amount: '150', unit: 'ml' },
      { name: 'Xarope de Grenadine', amount: '15', unit: 'ml' },
      { name: 'Suco de Limão', amount: '10', unit: 'ml' },
      { name: 'Cereja', unit: 'para decorar' },
      { name: 'Gelo', unit: 'a gosto' },
    ],
  },
];

const ingredientAliases: Record<string, string[]> = {
  'Açúcar': ['açúcar refinado', 'açúcar branco'],
  'Água com Gás': ['soda', 'club soda', 'água gaseificada'],
  'Água Tônica': ['tônica', 'tonic water'],
  'Cachaça': ['aguardente de cana', 'pinga'],
  'Espumante Brut': ['champagne brut', 'vinho espumante'],
  'Ginger Beer': ['cerveja de gengibre'],
  'Hortelã': ['menta', 'folhas de hortelã'],
  'Licor de Laranja': ['orange curaçao', 'curaçau de laranja'],
  'Limão': ['limão tahiti', 'lime'],
  'Rum Branco': ['rum claro', 'white rum'],
  'Suco de Limão': ['limão espremido', 'sumo de limão', 'lime juice'],
  'Xarope de Açúcar': ['xarope simples', 'simple syrup'],
};

const ingredientSubstitutions = [
  ['Triple Sec', 'Licor de Laranja', 90, 'Perfil cítrico muito semelhante.'],
  ['Licor de Laranja', 'Triple Sec', 90, 'Use a mesma medida e ajuste o dulçor.'],
  ['Vodka Citron', 'Vodka', 85, 'Acrescente casca de limão para reforçar o aroma.'],
  ['Bourbon', 'Whiskey', 80, 'O perfil muda, mas mantém a estrutura do drink.'],
  ['Whiskey', 'Bourbon', 90, 'Substituição direta para receitas sour.'],
  ['Prosecco', 'Espumante Brut', 90, 'Prefira um espumante seco.'],
  ['Espumante Brut', 'Prosecco', 90, 'Prefira um prosecco seco.'],
  ['Ginger Beer', 'Ginger Ale', 65, 'Fica mais doce e menos picante.'],
  ['Rum Branco', 'Rum Envelhecido', 75, 'O resultado fica mais intenso e amadeirado.'],
  ['Rum Envelhecido', 'Rum Branco', 75, 'O resultado fica mais leve.'],
  ['Suco de Limão', 'Limão', 95, 'Esprema o limão fresco antes do preparo.'],
  ['Xarope de Açúcar', 'Açúcar', 75, 'Dissolva o açúcar em pouca água.'],
] as const;

function normalizeIngredientName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ');
}

function inferIngredientRole(input: SeedIngredient) {
  if (input.role) {
    return input.role;
  }

  const unit = normalizeIngredientName(input.unit ?? '');
  if (unit.includes('opcional')) {
    return IngredientRole.OPTIONAL;
  }

  if (
    unit.includes('decorar') ||
    unit.includes('finalizar') ||
    unit.includes('borda')
  ) {
    return IngredientRole.GARNISH;
  }

  return IngredientRole.ESSENTIAL;
}

function validateCatalog() {
  const slugs = drinks.map((drink) => drink.slug);

  if (new Set(slugs).size !== slugs.length) {
    throw new Error('Seed catalog contains duplicate drink slugs');
  }

  for (const drink of drinks) {
    const ingredientNames = drink.ingredients.map((ingredient) =>
      ingredient.name.trim().toLocaleLowerCase('pt-BR'),
    );

    if (new Set(ingredientNames).size !== ingredientNames.length) {
      throw new Error(`${drink.name} contains duplicate ingredients`);
    }
  }
}

async function main() {
  validateCatalog();

  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DIRECT_URL or DATABASE_URL must be configured');
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    for (const drink of drinks) {
      await prisma.$transaction(async (transaction) => {
        const category = await transaction.category.upsert({
          where: { slug: slugify(drink.category) },
          update: { name: drink.category },
          create: {
            name: drink.category,
            slug: slugify(drink.category),
          },
        });

        const savedDrink = await transaction.drink.upsert({
          where: { slug: drink.slug },
          update: {
            name: drink.name,
            description: drink.description,
            instructions: drink.instructions,
            imageUrl: drink.imageUrl ?? null,
            isAlcoholic: drink.isAlcoholic,
            status: DrinkStatus.PUBLISHED,
            categoryId: category.id,
          },
          create: {
            name: drink.name,
            slug: drink.slug,
            description: drink.description,
            instructions: drink.instructions,
            imageUrl: drink.imageUrl ?? null,
            isAlcoholic: drink.isAlcoholic,
            status: DrinkStatus.PUBLISHED,
            categoryId: category.id,
          },
        });

        await transaction.drinkIngredient.deleteMany({
          where: { drinkId: savedDrink.id },
        });

        for (const [sortOrder, input] of drink.ingredients.entries()) {
          const ingredient = await transaction.ingredient.upsert({
            where: { name: input.name },
            update: { slug: slugify(input.name) },
            create: { name: input.name, slug: slugify(input.name) },
          });

          await transaction.drinkIngredient.create({
            data: {
              drinkId: savedDrink.id,
              ingredientId: ingredient.id,
              amount: input.amount ?? null,
              unit: input.unit ?? null,
              sortOrder,
              role: inferIngredientRole(input),
            },
          });
        }
      });
    }

    for (const [ingredientName, aliases] of Object.entries(
      ingredientAliases,
    )) {
      const ingredient = await prisma.ingredient.findUniqueOrThrow({
        where: { name: ingredientName },
      });

      for (const alias of aliases) {
        await prisma.ingredientAlias.upsert({
          where: { normalizedName: normalizeIngredientName(alias) },
          update: { name: alias, ingredientId: ingredient.id },
          create: {
            name: alias,
            normalizedName: normalizeIngredientName(alias),
            ingredientId: ingredient.id,
          },
        });
      }
    }

    for (const [targetName, substituteName, compatibilityPercent, note] of
      ingredientSubstitutions) {
      const [target, substitute] = await Promise.all([
        prisma.ingredient.findUniqueOrThrow({ where: { name: targetName } }),
        prisma.ingredient.findUniqueOrThrow({
          where: { name: substituteName },
        }),
      ]);

      await prisma.ingredientSubstitution.upsert({
        where: {
          ingredientId_substituteIngredientId: {
            ingredientId: target.id,
            substituteIngredientId: substitute.id,
          },
        },
        update: { compatibilityPercent, note },
        create: {
          ingredientId: target.id,
          substituteIngredientId: substitute.id,
          compatibilityPercent,
          note,
        },
      });
    }

    const [
      categoryCount,
      drinkCount,
      ingredientCount,
      aliasCount,
      substitutionCount,
    ] = await Promise.all([
      prisma.category.count(),
      prisma.drink.count({ where: { status: DrinkStatus.PUBLISHED } }),
      prisma.ingredient.count(),
      prisma.ingredientAlias.count(),
      prisma.ingredientSubstitution.count(),
    ]);

    console.log(
      JSON.stringify({
        seededDrinks: drinks.length,
        categoryCount,
        publishedDrinkCount: drinkCount,
        ingredientCount,
        aliasCount,
        substitutionCount,
      }),
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
