import { Monster, Monsters } from '@/types/Monster';

export interface ReserveEntry {
	name: string;
	count: number;
	family?: string;
}

export type ReserveStock = { [name: string]: number };

export interface SynthesisOption {
	result: Monster;
	recipe: string[];
	used: ReserveEntry[];
	alternatives: ReserveEntry[][];
	rank?: string;
	plus?: string;
	gain: number;
	owned: boolean;
}

const isRankToken = (token: string) => token.includes('Rank');
const isPlusToken = (token: string) => token.startsWith('Plus ');
const isFamilyToken = (token: string) => token.includes('Family');
const isCondition = (token: string) => isRankToken(token) || isPlusToken(token);

export const familyOf = (token: string) => token.replace(' Family', '');

export interface RankRule {
	rank: string;
	bound: 'exact' | 'max' | 'min';
	families: string[];
}

export const rankRule = (recipe: string[]): RankRule | undefined => {
	const value = recipe.find(isRankToken)?.split(' ').pop();
	if (!value) return;
	const families = recipe.filter(isFamilyToken).map(familyOf);
	const sign = value.slice(-1);
	if (sign != '+' && sign != '-') return { rank: value, bound: 'exact', families };
	const known = families.filter(family => family != '???');
	return {
		rank: value.slice(0, -1),
		bound: sign == '+' ? 'min' : 'max',
		families: known.length ? known : families,
	};
};

const rankFits = (
	rule: RankRule | undefined,
	rankIndex: RankIndex,
	monsters: Monsters
) => {
	const target = rule ? rankIndex(rule.rank) : -1;
	return (family: string, name: string) => {
		if (!rule) return true;
		const rank = rankIndex(monsters[name]?.rank);
		if (rule.bound == 'exact') return rank >= target;
		if (!rule.families.includes(family)) return true;
		return rule.bound == 'max' ? rank >= target : rank <= target;
	};
};

export const toStock = (entries: ReserveEntry[]): ReserveStock =>
	entries.reduce((stock, entry) => {
		stock[entry.name] = (stock[entry.name] || 0) + entry.count;
		return stock;
	}, {} as ReserveStock);

const countUsed = (names: string[]): ReserveEntry[] => {
	const counts: ReserveStock = {};
	names.forEach(name => {
		counts[name] = (counts[name] || 0) + 1;
	});
	return Object.entries(counts).map(([name, count]) => ({ name, count }));
};

const familiesOf = (monster?: Monster): string[] =>
	monster
		? ([monster.family, monster.to, ...(monster.subfamily || [])].filter(
				Boolean
			) as string[])
		: [];

const withFamilies = (
	recipe: string[],
	entries: ReserveEntry[],
	monsters: Monsters
): ReserveEntry[] => {
	const families = recipe.filter(isFamilyToken).map(familyOf);
	if (!families.length) return entries;
	const named: ReserveStock = {};
	recipe
		.filter(token => !isCondition(token) && !isFamilyToken(token))
		.forEach(token => {
			named[token] = (named[token] || 0) + 1;
		});
	return entries.map(entry => {
		if (entry.count <= (named[entry.name] || 0)) return entry;
		const owned = familiesOf(monsters[entry.name]);
		const family = families.find(family => owned.includes(family));
		return family ? { ...entry, family } : entry;
	});
};

export type StockIndex = { [family: string]: { [rank: string]: string[] } };

export const indexStock = (stock: ReserveStock, monsters: Monsters): StockIndex => {
	const index: StockIndex = {};
	Object.keys(stock).forEach(name => {
		const monster = monsters[name];
		if (!monster) return;
		const families = [monster.family, monster.to, ...(monster.subfamily || [])];
		new Set(families.filter(Boolean) as string[]).forEach(family => {
			const ranks = (index[family] = index[family] || {});
			(ranks[''] = ranks[''] || []).push(name);
			(ranks[monster.rank] = ranks[monster.rank] || []).push(name);
		});
	});
	return index;
};

const fillFamilies = (
	slots: string[][],
	left: ReserveStock,
	picked: string[]
): string[] | null => {
	if (!slots.length) return picked;
	const [candidates, ...rest] = slots;
	for (const name of candidates) {
		if (!left[name]) continue;
		left[name]--;
		const done = fillFamilies(rest, left, [...picked, name]);
		left[name]++;
		if (done) return done;
	}
	return null;
};

export type RankIndex = (rank?: string) => number;

export const rankIndexer = (ranks: string[]): RankIndex => {
	const order = ranks.reduce(
		(acc, rank, i) => {
			acc[rank] = i;
			return acc;
		},
		{} as { [rank: string]: number }
	);
	return (rank?: string) =>
		rank && order[rank] !== undefined ? order[rank] : ranks.length;
};

const isSignature = (recipe: string[]) => !recipe.some(isFamilyToken);

const signaturesFirst = (recipes: string[][]): string[][] =>
	[...recipes].sort((a, b) => Number(isSignature(b)) - Number(isSignature(a)));

const comboKey = (names: string[]) => [...names].sort().join('|');

export const matchRecipe = (
	recipe: string[],
	stock: ReserveStock,
	monsters: Monsters,
	rankIndex: RankIndex,
	index: StockIndex = indexStock(stock, monsters),
	left: ReserveStock = { ...stock },
	avoid: Set<string> = new Set()
): string[][] => {
	const rule = rankRule(recipe);
	const parents = recipe.filter(token => !isCondition(token));
	if (!parents.length) return [];

	const picked: string[] = [];
	const families: string[] = [];
	const release = () => picked.forEach(name => left[name]++);
	for (const token of parents) {
		if (isFamilyToken(token)) {
			families.push(familyOf(token));
			continue;
		}
		if (!left[token]) {
			release();
			return [];
		}
		left[token]--;
		picked.push(token);
	}

	const lowestFirst = (names: string[] = []) =>
		[...names].sort(
			(a, b) =>
				Number(avoid.has(a)) - Number(avoid.has(b)) ||
				rankIndex(monsters[b]?.rank) - rankIndex(monsters[a]?.rank) ||
				a.localeCompare(b)
		);
	const fits = rankFits(rule, rankIndex, monsters);
	const free = families.map(family =>
		lowestFirst(index[family]?.['']).filter(name => fits(family, name))
	);

	const combos: string[][] = [];
	const seen = new Set<string>();
	const push = (combo: string[] | null) => {
		if (!combo) return;
		const key = comboKey(combo);
		if (seen.has(key)) return;
		seen.add(key);
		combos.push(combo);
	};

	if (rule?.bound != 'exact' || !families.length) {
		push(fillFamilies(free, left, picked));
	} else {
		families.forEach((family, i) => {
			const anchors = lowestFirst(index[family]?.[rule.rank]);
			if (!anchors.length) return;
			const slots = [anchors, ...free.filter((_, j) => j !== i)];
			push(fillFamilies(slots, left, picked));
		});
	}
	release();
	return combos;
};

export const possibleSyntheses = (
	monsters: Monsters,
	stock: ReserveStock,
	ranks: string[]
): SynthesisOption[] => {
	if (!Object.keys(stock).length) return [];
	const rankIndex = rankIndexer(ranks);
	const index = indexStock(stock, monsters);
	const left = { ...stock };
	const options: SynthesisOption[] = [];

	const cost = (names: string[]) =>
		names.reduce(
			(sum, name) => sum + ranks.length - rankIndex(monsters[name]?.rank),
			0
		);

	Object.values(monsters).forEach(result => {
		for (const recipe of signaturesFirst(result.synthesis || [])) {
			const combos = matchRecipe(recipe, stock, monsters, rankIndex, index, left);
			if (!combos.length) continue;
			combos.sort((a, b) => cost(a) - cost(b));
			const [used, ...others] = combos;
			const best = Math.min(...used.map(name => rankIndex(monsters[name]?.rank)));
			options.push({
				result,
				recipe,
				used: withFamilies(recipe, countUsed(used), monsters),
				alternatives: others.map(names =>
					withFamilies(recipe, countUsed(names), monsters)
				),
				rank: recipe.find(isRankToken)?.split(' ').pop(),
				plus: recipe.find(isPlusToken)?.split(' ').pop(),
				gain: best - rankIndex(result.rank),
				owned: !!stock[result.name],
			});
			break;
		}
	});

	return options.sort(
		(a, b) =>
			b.gain - a.gain ||
			rankIndex(a.result.rank) - rankIndex(b.result.rank) ||
			a.result.name.localeCompare(b.result.name)
	);
};

export interface GoalPart {
	token: string;
	kind: 'monster' | 'family' | 'lower';
	owned: string[];
	ok: boolean;
}

export interface GoalRecipe {
	recipe: string[];
	parts: GoalPart[];
	rank?: string;
	plus?: string;
	combo: ReserveEntry[] | null;
}

export const goalConsumption = (
	recipe: GoalRecipe,
	stock: ReserveStock
): ReserveEntry[] => {
	const left = { ...stock };
	const used: string[] = [];
	recipe.parts
		.filter(part => part.kind == 'monster')
		.forEach(part => {
			if (!left[part.token]) return;
			left[part.token]--;
			used.push(part.token);
		});
	return countUsed(used);
};

export const goalRecipes = (
	goal: Monster,
	monsters: Monsters,
	stock: ReserveStock,
	ranks: string[],
	avoid: Set<string> = new Set()
): GoalRecipe[] => {
	const rankIndex = rankIndexer(ranks);
	const avoided = (names: string[] = []) =>
		names.filter(name => avoid.has(name)).length;
	const index = indexStock(stock, monsters);
	const total = Object.values(stock).reduce((sum, count) => sum + count, 0);
	const lowestFirst = (names: string[] = []) =>
		[...names].sort(
			(a, b) =>
				rankIndex(monsters[b]?.rank) - rankIndex(monsters[a]?.rank) ||
				a.localeCompare(b)
		);

	return (goal.synthesis || [])
		.map(recipe => {
			const rank = recipe.find(isRankToken)?.split(' ').pop();
			const plus = recipe.find(isPlusToken)?.split(' ').pop();
			const rule = rankRule(recipe);
			const fits = rankFits(rule, rankIndex, monsters);
			const parents = recipe.filter(token => !isCondition(token));
			const needed: ReserveStock = {};
			parents.forEach(token => {
				needed[token] = (needed[token] || 0) + 1;
			});
			const anchored =
				rule?.bound != 'exact' ||
				parents
					.filter(isFamilyToken)
					.some(token => !!index[familyOf(token)]?.[rule.rank]?.length);
			const parts: GoalPart[] = parents.map(token => {
				if (token == 'Lower') {
					return {
						token,
						kind: 'lower',
						owned: [],
						ok: total > parents.length - 1,
					};
				}
				if (isFamilyToken(token)) {
					const family = familyOf(token);
					const owned = lowestFirst(index[family]?.['']).filter(name =>
						fits(family, name)
					);
					return {
						token,
						kind: 'family',
						owned,
						ok: anchored && !!owned.length,
					};
				}
				const active = stock[token] || 0;
				return {
					token,
					kind: 'monster',
					owned: active ? [token] : [],
					ok: active >= needed[token],
				};
			});
			const lowers = parents.filter(token => token == 'Lower').length;
			const strict = recipe.filter(token => token != 'Lower');
			const combos = matchRecipe(
				strict,
				stock,
				monsters,
				rankIndex,
				index,
				{ ...stock },
				avoid
			);
			const cost = (names: string[]) =>
				names.reduce(
					(sum, name) => sum + ranks.length - rankIndex(monsters[name]?.rank),
					0
				);
			combos.sort((a, b) => avoided(a) - avoided(b) || cost(a) - cost(b));
			const best = combos.find(combo => total - combo.length >= lowers);
			return {
				recipe,
				parts,
				rank,
				plus,
				combo: best ? withFamilies(recipe, countUsed(best), monsters) : null,
				best,
				matched: parts.filter(part => part.kind != 'lower' && part.ok).length,
			};
		})
		.sort(
			(a, b) =>
				Number(!!b.combo) - Number(!!a.combo) ||
				(a.combo && b.combo
					? Number(isSignature(b.recipe)) - Number(isSignature(a.recipe)) ||
						avoided(a.best) - avoided(b.best)
					: b.matched - a.matched)
		)
		.map(({ best, matched, ...recipe }) => recipe);
};
