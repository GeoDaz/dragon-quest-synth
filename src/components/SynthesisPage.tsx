import React, {
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { Families, Monster as MonsterInterface } from '@/types/Monster';
import Layout from '@/components/Layout';
import MonsterRow from '@/components/Monster/MonsterRow';
import Family from '@/components/Monster/Family';
import { ImagesContext } from '@/context/images';
import {
	DetailsContext,
	emptyFarewell,
	emptyItems,
	emptySpawns,
	emptyTalents,
	emptyTerms,
} from '@/context/details';
import { familiesColors, familiesGradients } from '@/consts/colors';
import { families as familyList } from '@/consts/data';
import { Dropdown, DropdownButton } from 'react-bootstrap';
import { indexMonsters, reverseSynth } from '@/functions/transformer/synthesis';
import { StringObject } from '@/types/Ui';
import {
	GameFarewell,
	GameItems,
	GameSpawns,
	GameTalents,
	GameTerms,
	MonstersDetails,
	TalentStep,
} from '@/types/MonsterDetails';
import useTranslate from '@/hooks/useTranslate';
import { makeClassName, monsterPath, stringToKey, withoutAlt } from '@/functions';
import Link from '@/components/Link';
import { GameContext } from '@/context/game';
import { familiesImageNames, pickImages } from '@/functions/images';
import useHash from '@/hooks/useHash';
import useScrollToAnchor from '@/hooks/useScrollToAnchor';
import useIsVisible from '@/hooks/useIsVisible';
import MonsterRowLoading from '@/components/Monster/MonsterRowLoading';
import SearchBar from '@/components/SearchBar';
import Icon from '@/components/Icon';
import { FiltersContext } from '@/context/filter';
import { TrailContext } from '@/context/trail';
import SynthesisTrail from '@/components/Monster/SynthesisTrail';
import useSynthesisTrail from '@/hooks/useSynthesisTrail';
import { ReserveContext } from '@/context/reserve';
import ReserveSidebar from '@/components/Monster/ReserveSidebar';
import useReserve from '@/hooks/useReserve';
import ScrollUp from '@/components/ScrollUp';
import GameCard from '@/components/GameCard';
import { Game } from '@/types/Game';
import { games, gameMetaDescription, gameMetaImage } from '@/functions/games';
import Rank from '@/components/Monster/Rank';
import useFamilyAccordion from '@/hooks/useFamilyAccordion';
import useStickyBar from '@/hooks/useStickyBar';
import GameTabs from '@/components/GameTabs';

interface Props {
	families: Families;
	images: StringObject;
	details: MonstersDetails;
	terms: GameTerms;
	farewell: GameFarewell;
	items: GameItems;
	spawns: GameSpawns;
	talents: GameTalents;
	game: Game;
	hasTalentRecipes?: boolean;
}
export const gameDetails = (game: string): MonstersDetails => {
	try {
		return require(`../json/${game}Details.json`);
	} catch (e) {
		return {};
	}
};

export const gameTerms = (game: string): GameTerms => {
	try {
		return require(`../json/${game}Terms.json`);
	} catch (e) {
		return { traits: {}, skills: {} };
	}
};

export const gameFarewell = (game: string): GameFarewell => {
	try {
		return require(`../json/${game}Farewell.json`);
	} catch (e) {
		return { items: [], amounts: [] };
	}
};

export const gameItems = (game: string): GameItems => {
	try {
		return require(`../json/${game}Items.json`);
	} catch (e) {
		return {};
	}
};

export const gameSpawns = (game: string): GameSpawns => {
	try {
		return require(`../json/${game}Spawns.json`);
	} catch (e) {
		return {};
	}
};

export const gameTalents = (game: string, details: MonstersDetails): GameTalents => {
	try {
		const data = require(`../json/${game}Moves.json`);
		const used = new Set<string>();
		Object.values(details).forEach(monster => {
			if (monster.skill) used.add(monster.skill);
			monster.skills?.forEach(skill => used.add(skill));
			monster.randomSkills?.forEach(skill => used.add(skill));
		});
		const talents: GameTalents['talents'] = {};
		const moves: GameTalents['moves'] = {};
		used.forEach(name => {
			const talent = data.talents?.[name];
			if (!talent?.moves?.length && !talent?.unofficial && !talent?.unofficialFr)
				return;
			talents[name] = {
				moves: (talent.moves || []).map(({ move, sp }: TalentStep) => ({
					move,
					sp,
				})),
				...(talent.traits?.length ? { traits: talent.traits } : {}),
				...(talent.unofficial ? { unofficial: true } : {}),
				...(talent.unofficialFr ? { unofficialFr: true } : {}),
			};
			(talent.moves || []).forEach(({ move }: TalentStep) => {
				const entry = data.moves?.[move];
				if (entry?.en) moves[move] = { en: entry.en };
			});
		});
		return { talents, moves };
	} catch (e) {
		return emptyTalents;
	}
};

export const gameTalentRecipes = (game: string): GameTalents => {
	try {
		const data = require(`../json/${game}Moves.json`);
		const names = new Set<string>();
		Object.entries(data.talents || {}).forEach(([name, talent]: [string, any]) => {
			if (!talent.from?.length) return;
			names.add(name);
			talent.from.flat().forEach((ingredient: string) => names.add(ingredient));
		});
		const talents: GameTalents['talents'] = {};
		const moves: GameTalents['moves'] = {};
		names.forEach(name => {
			const talent = data.talents[name];
			if (!talent) return;
			talents[name] = {
				moves: (talent.moves || []).map(({ move, sp }: TalentStep) => ({
					move,
					sp,
				})),
				...(talent.traits?.length ? { traits: talent.traits } : {}),
				...(talent.category ? { category: talent.category } : {}),
				...(talent.from?.length ? { from: talent.from } : {}),
				...(talent.points ? { points: talent.points } : {}),
				...(talent.unofficial ? { unofficial: true } : {}),
				...(talent.unofficial && talent.jp ? { jp: talent.jp } : {}),
				...(talent.unofficialFr ? { unofficialFr: true } : {}),
			};
			(talent.moves || []).forEach(({ move }: TalentStep) => {
				const entry = data.moves?.[move];
				if (entry?.en) moves[move] = { en: entry.en };
			});
		});
		return { talents, moves };
	} catch (e) {
		return emptyTalents;
	}
};

export const gameHasTalentRecipes = (game: string): boolean =>
	Object.values(gameTalentRecipes(game).talents).some(talent => !!talent.from);

const ALWAYS_OPEN_BELOW = 10;

const PageLines: React.FC<Props> = props => {
	const {
		images,
		game,
		details = {},
		terms = emptyTerms,
		farewell = emptyFarewell,
		items = emptyItems,
		spawns = emptySpawns,
		talents = emptyTalents,
		hasTalentRecipes = false,
	} = props;
	const [families, setFamilies] = useState<Families>(props.families);
	const { hash, nav, navigate } = useHash();
	const scrollToAnchor = useScrollToAnchor();
	const { isFr, translateUI, translateSkill, translateTrait, translateGame } =
		useTranslate();
	const [search, setSearch] = useState<string>();
	const [only, setOnly] = useState<string>();
	const [searchView, setSearchView] = useState<{ key: number; value?: string }>({
		key: 0,
	});
	const [selectedFamily, setSelectedFamily] = useState<string | undefined>();
	const [selectedRank, setSelectedRank] = useState<string | undefined>();
	const filtersRef = useRef<HTMLDivElement | null>(null);
	useStickyBar(filtersRef);
	const allMonsters = useMemo(() => indexMonsters(props.families), [props.families]);
	const { trees, preferred, walk, pickInTrail, clearTrail, cutTrail } =
		useSynthesisTrail(allMonsters);
	const {
		entries,
		stock,
		goals,
		toggleGoal,
		clearGoals,
		reserve,
		open: reserveOpen,
		toggleReserve,
		expanded: reserveExpanded,
		toggleExpanded: toggleReserveExpanded,
		addToReserve,
		synthesizeGoal,
		removeFromReserve,
		dropFromReserve,
		clearReserve,
	} = useReserve(game.key);
	const hasDetails = !!Object.keys(details).length;
	const hasSkills = Object.values(details).some(
		monster => !!monster.skill || !!monster.skills?.length
	);
	const hasSpawns = !!Object.keys(spawns).length;
	const detailsValue = useMemo(
		() => ({
			details,
			terms,
			farewell,
			items,
			spawns,
			talents,
			hasDetails,
			hasSkills,
			hasSpawns,
		}),
		[
			details,
			terms,
			farewell,
			items,
			spawns,
			talents,
			hasDetails,
			hasSkills,
			hasSpawns,
		]
	);

	// Flat, ordered view of the current families after family/rank filters, plus
	// index maps used for pagination and hash deep-links. (search is already
	// applied to the `families` state above.)
	const filtered = useMemo(() => {
		const entries: {
			family: string;
			rank: string;
			monsters: MonsterInterface[];
		}[] = [];
		const monsterIndex: { [name: string]: number } = {};
		const familyStart: { [family: string]: number } = {};
		const familyTotals: { [family: string]: number } = {};
		const rankStart: { [id: string]: number } = {};
		let count = 0;
		for (const [family, ranks] of Object.entries(families)) {
			if (selectedFamily && selectedFamily !== family) continue;
			if (familyStart[family] === undefined) familyStart[family] = count;
			for (const [rank, monsters] of Object.entries(ranks)) {
				if (selectedRank && selectedRank !== rank) continue;
				rankStart[`${family}-${rank}`] = count;
				entries.push({ family, rank, monsters });
				familyTotals[family] = (familyTotals[family] || 0) + monsters.length;
				monsters.forEach(m => {
					monsterIndex[m.name] = count;
					count++;
				});
			}
		}
		return {
			entries,
			total: count,
			monsterIndex,
			familyStart,
			familyTotals,
			rankStart,
		};
	}, [families, selectedFamily, selectedRank]);

	const listFamilies = useMemo(() => {
		const result: Families = {};
		for (const { family, rank, monsters } of filtered.entries) {
			if (!result[family]) result[family] = {};
			result[family][rank] = monsters;
		}
		return result;
	}, [filtered]);
	const familyKeys = useMemo(() => Object.keys(listFamilies), [listFamilies]);
	const isSmallFamily = (family: string) =>
		familyKeys.length > 1 && filtered.familyTotals[family] < ALWAYS_OPEN_BELOW;
	const accordionKeys = useMemo(
		() =>
			familyKeys.filter(
				family =>
					familyKeys.length === 1 ||
					filtered.familyTotals[family] >= ALWAYS_OPEN_BELOW
			),
		[familyKeys, filtered]
	);
	const accordion = useFamilyAccordion(accordionKeys);
	const isFamilyOpen = (family: string) =>
		isSmallFamily(family) || accordion.open === family;

	const hashFamily = useMemo(() => {
		if (!hash) return undefined;
		for (const { family, rank, monsters } of filtered.entries) {
			if (
				hash === family ||
				hash === `${family}-${rank}` ||
				monsters.some(m => m.name === hash)
			) {
				return family;
			}
		}
		return undefined;
	}, [hash, filtered]);

	const scrolledNavRef = useRef<number | undefined>(undefined);
	useEffect(() => {
		if (!hash || filtered.total === 0 || scrolledNavRef.current === nav) return;
		const idx =
			filtered.monsterIndex[hash] ??
			filtered.rankStart[hash] ??
			filtered.familyStart[hash];
		if (idx !== undefined && hashFamily && !isFamilyOpen(hashFamily)) {
			accordion.openFamily(hashFamily);
			return;
		}
		const firstHashOfSession = scrolledNavRef.current === undefined;
		if (scrollToAnchor(hash, firstHashOfSession ? 'auto' : 'smooth')) {
			scrolledNavRef.current = nav;
		}
	}, [hash, nav, filtered, hashFamily, accordion.open]);

	const searchIndex = useMemo(() => {
		const index: StringObject = {};
		Object.values(props.families).forEach(ranks =>
			Object.values(ranks).forEach(monsters =>
				monsters.forEach(monster => {
					const parts = [monster.name];
					if (isFr && monster.nom) parts.push(monster.nom);
					const detail = details[monster.name];
					const skills =
						detail?.skills || (detail?.skill ? [detail.skill] : []);
					skills.forEach(skill => {
						const en = terms.skills[skill]?.en || skill;
						parts.push(en);
						if (isFr) parts.push(translateSkill(en));
					});
					detail?.traits?.forEach(trait => {
						const en = terms.traits[trait.name]?.en || trait.name;
						parts.push(en);
						if (isFr) parts.push(translateTrait(en));
					});
					index[monster.name] = parts.map(stringToKey).join('|');
				})
			)
		);
		return index;
	}, [props.families, isFr, details, terms, translateSkill, translateTrait]);

	useEffect(() => {
		if (!search && !only) {
			if (families !== props.families) {
				setFamilies(props.families);
			}
		} else {
			setFamilies(
				Object.entries(props.families).reduce((acc, [family, ranks]) => {
					const nextRanks = Object.entries(ranks).reduce(
						(acc, [rank, monsters]) => {
							const nextMonsters = monsters.filter(monster =>
								only
									? monster.name === only
									: !!search &&
										searchIndex[monster.name]?.includes(search)
							);
							if (nextMonsters.length > 0) {
								acc[rank] = nextMonsters;
							}
							return acc;
						},
						{} as { [key: string]: MonsterInterface[] }
					);
					if (Object.keys(nextRanks).length > 0) {
						acc[family] = nextRanks;
					}
					return acc;
				}, {} as Families)
			);
		}
	}, [search, only, props.families, searchIndex]);

	const resetFilters = useCallback(() => {
		setOnly(undefined);
		setSelectedFamily(undefined);
		setSelectedRank(undefined);
		setSearch(undefined);
	}, []);

	const focusNavigate = useCallback(
		(hash: string) => {
			const monster = allMonsters[hash];
			if (search && monster) {
				const label = isFr && monster.nom ? monster.nom : monster.name;
				setOnly(monster.name);
				setSearch(stringToKey(label));
				setSearchView(view => ({ key: view.key + 1, value: label }));
			}
			navigate(hash);
		},
		[search, allMonsters, isFr, navigate]
	);

	const filters = useMemo(
		() => ({
			resetFilters,
			navigate: focusNavigate,
			search,
			selectedFamily,
			selectedRank,
		}),
		[resetFilters, focusNavigate, search, selectedFamily, selectedRank]
	);

	const handleSearch = (value: string) => {
		setOnly(undefined);
		let sanitizedSearch = stringToKey(value);
		if (sanitizedSearch == search) return;
		if (sanitizedSearch.length < 3) {
			sanitizedSearch = '';
		}
		setSearch(sanitizedSearch);
	};

	return (
		<Layout
			noGoBack
			title={
				<>
					{translateUI('Synthesis')} {translateGame(game)}
				</>
			}
			metatitle={
				isFr
					? `${translateUI('Synthesis chart')} – ${translateGame(game)}`
					: `${translateGame(game)} ${translateUI('Synthesis chart')}`
			}
			metadescription={gameMetaDescription(
				game,
				Object.keys(allMonsters).length,
				hasSkills,
				hasSpawns,
				isFr
			)}
			metaimg={gameMetaImage(game)}
			breadcrumb={[{ name: translateGame(game), path: `/game/${game.key}` }]}
			className="overflow-visible"
		>
			<ScrollUp />
			<div className="row mb-4">
				{Object.values(games)
					.filter(game => game.available)
					.map((_game: Game) => (
						<div
							key={_game.key}
							className="game-card-col col-4 col-sm-3 d-flex mb-2 mb-md-3 mb-lg-4"
						>
							<GameCard game={_game} currentGame={game.key} />
						</div>
					))}
			</div>
			<GameTabs
				game={game.key}
				active="synthesis"
				hasTalents={hasTalentRecipes}
				hasAreas={hasSpawns}
			/>
			<div ref={filtersRef} className="synthesis-filters mb-4">
				<SearchBar
					key={searchView.key}
					label={translateUI('Search a monster, a skill set or a trait')}
					onSubmit={handleSearch}
					defaultValue={searchView.value ?? search}
				/>
				<DropdownButton
					id="family-selector"
					className={makeClassName(
						'filter-dropdown',
						!!selectedFamily && 'filter-active'
					)}
					title={
						selectedFamily
							? translateUI(selectedFamily)
							: translateUI('Family')
					}
				>
					{!!selectedFamily && (
						<Dropdown.Item onClick={() => setSelectedFamily(undefined)}>
							<Icon name="x" /> {translateUI('Void')}
						</Dropdown.Item>
					)}
					{familyList.map(family => (
						<Dropdown.Item
							key={family}
							active={selectedFamily == family}
							onClick={() => setSelectedFamily(family)}
						>
							{translateUI(family)}
						</Dropdown.Item>
					))}
				</DropdownButton>
				<DropdownButton
					id="rank-selector"
					className={makeClassName(
						'filter-dropdown',
						!!selectedRank && 'filter-active'
					)}
					title={
						selectedRank
							? `${translateUI('Rank')} ${selectedRank}`
							: translateUI('Rank')
					}
				>
					{!!selectedRank && (
						<Dropdown.Item onClick={() => setSelectedRank(undefined)}>
							<Icon name="x" /> {translateUI('Void')}
						</Dropdown.Item>
					)}
					{game.ranks.map(rank => (
						<Dropdown.Item
							key={rank}
							active={selectedRank == rank}
							onClick={() => setSelectedRank(rank)}
						>
							{rank}
						</Dropdown.Item>
					))}
				</DropdownButton>
				{(!!search || !!selectedFamily || !!selectedRank) && (
					<button type="button" className="filter-reset" onClick={resetFilters}>
						<Icon name="x" /> {translateUI('Clear filters')}
					</button>
				)}
				<span className="filter-count">
					{filtered.total}&nbsp;
					{translateUI(filtered.total > 1 ? 'monsters' : 'monster')}
				</span>
			</div>
			<FiltersContext.Provider value={filters}>
				<ImagesContext.Provider value={images}>
					<DetailsContext.Provider value={detailsValue}>
						<TrailContext.Provider value={walk}>
							<ReserveContext.Provider value={reserve}>
								{filtered.total > 0 ? (
									<>
										<div className="synthesis-list">
											{Object.entries(listFamilies).map(
												([family, ranks]) => (
													<FamilySection
														key={family}
														family={family}
														ranks={ranks}
														count={
															filtered.familyTotals[family]
														}
														hash={hash}
														open={isFamilyOpen(family)}
														stuck={accordion.stuck === family}
														collapsible={
															accordionKeys.length > 1 &&
															!isSmallFamily(family)
														}
														onToggle={accordion.toggle}
														onHeader={
															accordion.registerHeader
														}
													/>
												)
											)}
										</div>
									</>
								) : (
									<p>{translateUI('No synthesis found')}.</p>
								)}
								<SynthesisTrail
									trees={trees}
									preferred={preferred}
									onPick={pickInTrail}
									onClear={clearTrail}
									onCut={cutTrail}
								/>
								<ReserveSidebar
									entries={entries}
									goals={goals}
									onToggleGoal={toggleGoal}
									onSynthesizeGoal={synthesizeGoal}
									onClearGoals={clearGoals}
									stock={stock}
									monsters={allMonsters}
									ranks={game.ranks}
									open={reserveOpen}
									expanded={reserveExpanded}
									onToggle={toggleReserve}
									onToggleExpanded={toggleReserveExpanded}
									onAdd={addToReserve}
									onRemove={removeFromReserve}
									onDrop={dropFromReserve}
									onClear={clearReserve}
								/>
							</ReserveContext.Provider>
						</TrailContext.Provider>
					</DetailsContext.Provider>
				</ImagesContext.Provider>
			</FiltersContext.Provider>
		</Layout>
	);
};

const FamilySection = ({
	family,
	hash,
	ranks,
	count,
	open,
	stuck,
	collapsible,
	onToggle,
	onHeader,
}: {
	family: string;
	hash?: string;
	ranks: { [key: string]: MonsterInterface[] };
	count: number;
	open: boolean;
	stuck: boolean;
	collapsible: boolean;
	onToggle: (family: string) => void;
	onHeader: (family: string, el: HTMLElement | null) => void;
}) => {
	const { translateUI } = useTranslate();
	const { selectedFamily, selectedRank } = useContext(FiltersContext);
	const { hasSkills, hasSpawns } = useContext(DetailsContext);
	const headerRef = useCallback(
		(el: HTMLHeadingElement | null) => onHeader(family, el),
		[family, onHeader]
	);
	const panelId = `${stringToKey(family)}-panel`;

	if (selectedFamily && selectedFamily != family) return null;
	return (
		<section className={makeClassName('family-section', open && 'open')}>
			<h2
				ref={headerRef}
				className={makeClassName(
					'family-title',
					stuck && 'stuck',
					hash == family && 'active-outline'
				)}
				style={
					{
						'--dl-family-color': familiesColors[family],
						'--dl-family-top': familiesGradients[family]?.[0],
						'--dl-family-bottom': familiesGradients[family]?.[1],
					} as React.CSSProperties
				}
				id={family}
			>
				<button
					type="button"
					className="family-toggle"
					aria-expanded={open}
					aria-controls={panelId}
					aria-disabled={!collapsible || undefined}
					onClick={() => collapsible && onToggle(family)}
				>
					<Family name={family} big />
					<span className="family-name">{translateUI(family)}</span>
					<span className="family-count">
						{count}&nbsp;{translateUI(count > 1 ? 'monsters' : 'monster')}
					</span>
					{collapsible && (
						<Icon name="chevron-down" className="family-chevron" />
					)}
				</button>
			</h2>
			{open && (
				<div className="table-responsive" id={panelId}>
					<table className="table synthesis-table">
						<thead>
							<tr>
								<th className="cell-monster">{translateUI('Monster')}</th>
								<th className="cell-details" />
								<th className="cell-family">{translateUI('Family')}</th>
								<th className="cell-rank">{translateUI('Rank')}</th>
								{hasSkills && (
									<th className="cell-skill">
										{translateUI('Skill set')}
									</th>
								)}
								<th className="cell-synthesis">
									{translateUI('Synthesis')}
								</th>
								<th className="cell-rev-synthesis">
									{translateUI('Synthesize into')}
								</th>
								{hasSpawns && (
									<th className="cell-spawn">
										{translateUI('Location')}
									</th>
								)}
							</tr>
						</thead>
						{/* selectedRank is used here to avoid calling useIsVisible */}
						{Object.entries(ranks).map(([rank, ranking]) =>
							selectedRank && selectedRank != rank ? null : (
								<RankSection
									key={rank}
									family={family}
									rank={rank}
									ranking={ranking}
									hash={hash}
								/>
							)
						)}
					</table>
				</div>
			)}
			{!open && <FamilyLinks id={panelId} ranks={ranks} />}
		</section>
	);
};

const FamilyLinks = ({
	id,
	ranks,
}: {
	id: string;
	ranks: { [key: string]: MonsterInterface[] };
}) => {
	const game = useContext(GameContext);
	const { isFr } = useTranslate();
	if (!game) return null;
	const monsters = Object.values(ranks)
		.flat()
		.filter((monster, i, list) => list.findIndex(m => m.name == monster.name) == i);
	return (
		<ul id={id} hidden>
			{monsters.map(monster => (
				<li key={monster.name}>
					<Link href={monsterPath(game, monster.name)}>
						{(isFr && monster.nom) || withoutAlt(monster.name)}
					</Link>
				</li>
			))}
		</ul>
	);
};

const RankSection = ({
	family,
	rank,
	ranking,
	hash,
}: {
	family: string;
	rank: string;
	ranking: MonsterInterface[];
	hash?: string;
}) => {
	const [ref, visible] = useIsVisible();

	const { translateUI } = useTranslate();
	const { hasSkills, hasSpawns } = useContext(DetailsContext);
	const columns = 6 + (hasSkills ? 1 : 0) + (hasSpawns ? 1 : 0);
	const hashId = `${family}-${rank}`;
	return (
		<tbody ref={ref as any} className="rank-group">
			<tr>
				<th colSpan={columns} className="group-cell pe-0">
					<h3 id={hashId} className="rank-heading">
						<span
							className={makeClassName(
								'rank-title',
								hash == hashId && 'active-outline'
							)}
						>
							{translateUI('Rank')} <Rank name={rank} big />
						</span>
						<span className="rank-rule" />
					</h3>
				</th>
			</tr>
			{ranking.map((monster, i) => {
				const id =
					ranking.findIndex(m => m.name === monster.name) === i
						? monster.name
						: `${monster.name}-${monster.version}`;
				return visible ? (
					<MonsterRow key={id} id={id} monster={monster} hash={hash} />
				) : (
					<MonsterRowLoading key={id} id={id} monster={monster} hash={hash} />
				);
			})}
		</tbody>
	);
};

export default PageLines;
