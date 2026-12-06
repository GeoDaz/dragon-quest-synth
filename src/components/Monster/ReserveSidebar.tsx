import { useContext, useEffect, useMemo, useState } from 'react';
import { Monster, Monsters } from '@/types/Monster';
import {
	ReserveEntry,
	ReserveStock,
	SynthesisOption,
	GoalRecipe,
	familyOf,
	goalConsumption,
	goalRecipes,
	possibleSyntheses,
	rankIndexer,
} from '@/functions/reserve';
import Family from './Family';
import Lower from './Lower';
import { makeClassName } from '@/functions';
import useTranslate from '@/hooks/useTranslate';
import useReserveFilter from '@/hooks/useReserveFilter';
import { TrailContext } from '@/context/trail';
import AnchorLink from '../AnchorLink';
import Icon from '../Icon';
import ClearInput from '../ClearInput';
import MonsterImg from './MonsterImg';
import Rank from './Rank';
import { Button } from 'react-bootstrap';

const PAGE_SIZE = 30;

interface Props {
	entries: ReserveEntry[];
	stock: ReserveStock;
	monsters: Monsters;
	ranks: string[];
	open: boolean;
	expanded: boolean;
	onToggle: () => void;
	onToggleExpanded: () => void;
	onAdd: (name: string) => void;
	onRemove: (name: string) => void;
	onDrop: (name: string) => void;
	onClear: () => void;
	goals: string[];
	onToggleGoal: (name: string) => void;
	onSynthesizeGoal: (name: string, used: ReserveEntry[]) => void;
	onClearGoals: () => void;
}

const ReserveSidebar: React.FC<Props> = ({
	entries,
	stock,
	monsters,
	ranks,
	open,
	expanded,
	onToggle,
	onToggleExpanded,
	onAdd,
	onRemove,
	onDrop,
	onClear,
	goals,
	onToggleGoal,
	onSynthesizeGoal,
	onClearGoals,
}) => {
	const [shown, setShown] = useState(PAGE_SIZE);
	const { translateUI } = useTranslate();
	const options = useMemo(
		() => (open ? possibleSyntheses(monsters, stock, ranks) : []),
		[open, monsters, stock, ranks]
	);
	const sortedEntries = useMemo(() => {
		const rankIndex = rankIndexer(ranks);
		return [...entries].sort(
			(a, b) =>
				rankIndex(monsters[a.name]?.rank) - rankIndex(monsters[b.name]?.rank)
		);
	}, [entries, monsters, ranks]);
	const goalItems = useMemo(() => {
		if (!open) return [];
		const required = (name: string) =>
			(monsters[name]?.synthesis || []).flat().filter(token => !!monsters[token]);
		return goals
			.filter(name => monsters[name])
			.map(name => ({
				goal: monsters[name],
				recipes: goalRecipes(
					monsters[name],
					monsters,
					stock,
					ranks,
					new Set(goals.filter(other => other != name).flatMap(required))
				),
			}));
	}, [open, goals, monsters, stock, ranks]);
	const total = entries.reduce((sum, entry) => sum + entry.count, 0);
	const { query, setQuery, search, filteredEntries, filteredOptions, filteredGoals } =
		useReserveFilter(sortedEntries, options, goalItems);

	useEffect(() => {
		setShown(PAGE_SIZE);
	}, [stock, search]);

	return (
		<aside
			className={makeClassName(
				'reserve-sidebar',
				open && 'open',
				open && expanded && 'expanded'
			)}
		>
			<div className="reserve-handle">
				{open && (
					<Button
						variant="outline"
						type="button"
						onClick={onToggleExpanded}
						className="reserve-expand-button"
						aria-expanded={open}
						title={translateUI(
							expanded ? 'Shrink the reserve' : 'Expand the reserve'
						)}
					>
						<Icon name={expanded ? 'chevron-right' : 'chevron-left'} />
					</Button>
				)}
				{(!open || !expanded) && (
					<Button
						variant="outline"
						type="button"
						onClick={onToggle}
						aria-expanded={open}
						title={translateUI(
							open ? 'Close the reserve' : 'Open the reserve'
						)}
					>
						<Icon name={open ? 'chevron-right' : 'chevron-left'} />
					</Button>
				)}
				<Icon name="box-seam" className="reserve-handle-icon" />
				{!!total && <span className="reserve-badge">{total}</span>}
			</div>
			{open && (
				<div className="reserve-panel">
					<header className="reserve-head">
						<h2 className="reserve-title">
							<Icon name="box-seam" /> {translateUI('Reserve')}
							{!!total && <span className="reserve-count">{total}</span>}
						</h2>
						{!!total && (
							<button
								type="button"
								className="reserve-icon-button"
								onClick={onClear}
								title={translateUI('Empty the reserve')}
							>
								<Icon name="trash" />
							</button>
						)}
						<button
							type="button"
							className="reserve-icon-button close-reserve-button"
							onClick={onToggle}
							title={translateUI('Close the reserve')}
						>
							<Icon name={'x-lg'} />
						</button>
					</header>
					{(!!entries.length || !!goals.length) && (
						<div className="reserve-search">
							<Icon name="search" />
							<ClearInput show={!!query} onClear={() => setQuery('')}>
								<input
									type="search"
									value={query}
									onChange={e => setQuery(e.target.value)}
									placeholder={translateUI('Search a monster')}
									aria-label={translateUI('Search a monster')}
								/>
							</ClearInput>
						</div>
					)}
					<div className="reserve-body">
						{!!goals.length && (
							<section className="reserve-section reserve-goals">
								<h3 className="reserve-subtitle">
									<Icon name="bullseye" /> {translateUI('Goals')}
									<span className="reserve-count">
										{filteredGoals.length}
									</span>
									<button
										type="button"
										className="reserve-icon-button ms-auto"
										onClick={onClearGoals}
										title={translateUI('Clear the goals')}
									>
										<Icon name="trash" />
									</button>
								</h3>
								{filteredGoals.length ? (
									<ul className="reserve-options">
										{filteredGoals.map(({ goal, recipes }) => (
											<GoalRow
												key={goal.name}
												goal={goal}
												recipes={recipes}
												onRemove={onToggleGoal}
												onSynthesize={recipe =>
													onSynthesizeGoal(
														goal.name,
														recipe
															? goalConsumption(recipe, stock)
															: []
													)
												}
											/>
										))}
									</ul>
								) : (
									<p className="reserve-empty">
										{translateUI('No result.')}
									</p>
								)}
							</section>
						)}
						<section className="reserve-section">
							<h3 className="reserve-subtitle">
								<Icon name="box-seam" />{' '}
								{translateUI('Monsters in reserve')}
								{!!total && (
									<span className="reserve-count">{total}</span>
								)}
							</h3>
							{filteredEntries.length ? (
								<ul className="reserve-list">
									{filteredEntries.map(entry => (
										<ReserveRow
											key={entry.name}
											entry={entry}
											rank={monsters[entry.name]?.rank}
											onAdd={onAdd}
											onRemove={onRemove}
											onDrop={onDrop}
										/>
									))}
								</ul>
							) : entries.length ? (
								<p className="reserve-empty">
									{translateUI('No result.')}
								</p>
							) : (
								<p className="reserve-empty">
									{translateUI('Your reserve is empty.')}{' '}
									{translateUI(
										'Add monsters from the list to see what you can synthesize.'
									)}
								</p>
							)}
						</section>
						{!!entries.length && (
							<section className="reserve-section reserve-possible">
								<h3 className="reserve-subtitle">
									{translateUI('Possible syntheses')}
									<span className="reserve-count">
										{filteredOptions.length}
									</span>
								</h3>
								{filteredOptions.length ? (
									<>
										<ul className="reserve-options">
											{filteredOptions
												.slice(0, shown)
												.map(option => (
													<OptionRow
														key={option.result.name}
														option={option}
														onAdd={onAdd}
													/>
												))}
										</ul>
										{shown < filteredOptions.length && (
											<button
												type="button"
												className="reserve-more"
												onClick={() =>
													setShown(shown + PAGE_SIZE)
												}
											>
												{translateUI('Show more')}
											</button>
										)}
									</>
								) : options.length ? (
									<p className="reserve-empty">
										{translateUI('No result.')}
									</p>
								) : (
									<p className="reserve-empty">
										{translateUI(
											'No synthesis available with this reserve.'
										)}
									</p>
								)}
							</section>
						)}
					</div>
				</div>
			)}
		</aside>
	);
};

const ReserveRow = ({
	entry,
	rank,
	onAdd,
	onRemove,
	onDrop,
}: {
	entry: ReserveEntry;
	rank?: string;
	onAdd: (name: string) => void;
	onRemove: (name: string) => void;
	onDrop: (name: string) => void;
}) => {
	const { translateMonster, translateUI } = useTranslate();
	const label = translateMonster(entry.name);
	return (
		<li className="reserve-row">
			<AnchorLink hash={entry.name} className="reserve-link" title={label}>
				<MonsterImg name={entry.name} small title={label} />
				<span className="reserve-name">{label}</span>
			</AnchorLink>
			<Rank name={rank} className="reserve-rank" />
			<span className="reserve-stepper">
				<button
					type="button"
					className="reserve-icon-button"
					onClick={() => onRemove(entry.name)}
					title={translateUI('Remove from the reserve')}
				>
					<Icon name="dash-lg" />
				</button>
				<span className="reserve-quantity">{entry.count}</span>
				<button
					type="button"
					className="reserve-icon-button"
					onClick={() => onAdd(entry.name)}
					title={translateUI('Add to the reserve')}
				>
					<Icon name="plus-lg" />
				</button>
			</span>
			<button
				type="button"
				className="reserve-icon-button"
				onClick={() => onDrop(entry.name)}
				title={translateUI('Void')}
			>
				<Icon name="x-lg" />
			</button>
		</li>
	);
};

const GoalRow = ({
	goal,
	recipes,
	onRemove,
	onSynthesize,
}: {
	goal: Monster;
	recipes: GoalRecipe[];
	onRemove: (name: string) => void;
	onSynthesize: (recipe?: GoalRecipe) => void;
}) => {
	const { translateMonster, translateUI } = useTranslate();
	const { walkFrom } = useContext(TrailContext);
	const ready = recipes.some(recipe => !!recipe.combo);
	const [unfolded, setUnfolded] = useState(false);
	const [selected, setSelected] = useState<string>();
	const label = translateMonster(goal.name);
	const recipeKey = (recipe: GoalRecipe) => recipe.recipe.join('+');
	const index = Math.max(
		0,
		recipes.findIndex(recipe => recipeKey(recipe) == selected)
	);
	const current = recipes[index];
	const select = (i: number) =>
		setSelected(recipeKey(recipes[(i + recipes.length) % recipes.length]));
	const onNavigate =
		walkFrom && current && (() => walkFrom(goal.name, current.recipe));
	return (
		<li className={makeClassName('reserve-option reserve-goal', ready && 'ready')}>
			<span className="reserve-link">
				<AnchorLink
					hash={goal.name}
					onNavigate={onNavigate}
					className="reserve-goal-thumb"
					tabIndex={-1}
					aria-hidden
				>
					<MonsterImg name={goal.name} small title={label} />
				</AnchorLink>
				<span className="reserve-option-body">
					<AnchorLink
						hash={goal.name}
						onNavigate={onNavigate}
						className="reserve-name"
						title={label}
					>
						{label}
					</AnchorLink>
					{recipes.length ? (
						<span className="reserve-goal-recipes">
							<AnchorLink
								hash={goal.name}
								onNavigate={onNavigate}
								className="reserve-goal-lines"
								tabIndex={-1}
							>
								{(unfolded ? recipes : [current]).map((recipe, i) => (
									<GoalRecipeLine key={i} recipe={recipe} />
								))}
							</AnchorLink>
							{recipes.length > 1 && (
								<span className="reserve-goal-switch">
									{!unfolded && (
										<button
											type="button"
											className="reserve-goal-arrow"
											onClick={() => select(index - 1)}
											title={translateUI('Previous synthesis')}
										>
											<Icon name="chevron-left" />
										</button>
									)}
									<button
										type="button"
										className="reserve-goal-more"
										onClick={() => setUnfolded(!unfolded)}
										aria-expanded={unfolded}
										title={translateUI(
											unfolded
												? 'Hide other syntheses'
												: 'Show other syntheses'
										)}
									>
										{unfolded ? (
											<Icon name="chevron-up" />
										) : (
											`${index + 1}/${recipes.length}`
										)}
									</button>
									{!unfolded && (
										<button
											type="button"
											className="reserve-goal-arrow"
											onClick={() => select(index + 1)}
											title={translateUI('Next synthesis')}
										>
											<Icon name="chevron-right" />
										</button>
									)}
								</span>
							)}
						</span>
					) : (
						<span className="reserve-goal-none">
							{translateUI('No synthesis for this monster.')}
						</span>
					)}
				</span>
			</span>
			<span className="reserve-option-marks">
				<span
					className={makeClassName('reserve-goal-status', ready && 'ready')}
					title={translateUI(
						ready ? 'Ready to synthesize' : 'Missing components'
					)}
				>
					<Icon name={ready ? 'check-circle-fill' : 'hourglass-split'} />
				</span>
				<Rank name={goal.rank} className="reserve-rank" />
			</span>
			<button
				type="button"
				className={makeClassName('reserve-icon-button', ready && 'owned')}
				onClick={() => onSynthesize(current)}
				title={translateUI('Synthesize and move to the reserve')}
			>
				<Icon name="box-arrow-in-down" />
			</button>
			<button
				type="button"
				className="reserve-icon-button"
				onClick={() => onRemove(goal.name)}
				title={translateUI('Remove from goals')}
			>
				<Icon name="x-lg" />
			</button>
		</li>
	);
};

const ParentImg = ({ parent }: { parent: ReserveEntry }) => {
	const { translateMonster } = useTranslate();
	return (
		<span className="reserve-parent">
			<span className="reserve-parent-img">
				<MonsterImg name={parent.name} small title={translateMonster(parent.name)} />
				{!!parent.family && (
					<Family name={parent.family} className="reserve-parent-family" />
				)}
			</span>
			{parent.count > 1 && <span className="reserve-times">×{parent.count}</span>}
		</span>
	);
};

const GoalRecipeLine = ({ recipe }: { recipe: GoalRecipe }) => {
	const { translateMonster, translateUI } = useTranslate();
	const { parts, combo, rank, plus } = recipe;
	return (
		<span
			className={makeClassName(
				'reserve-parents reserve-goal-recipe',
				!!combo && 'ready'
			)}
		>
			{combo
				? combo.map(parent => (
						<ParentImg key={parent.name} parent={parent} />
					))
				: parts.map((part, i) => (
						<span
							key={i}
							className={makeClassName(
								'reserve-parent reserve-goal-part',
								part.ok ? 'owned' : 'missing'
							)}
						>
							{part.kind == 'lower' ? (
								<Lower />
							) : part.kind == 'family' ? (
								<Family name={familyOf(part.token)} />
							) : (
								<MonsterImg
									name={part.token}
									small
									title={translateMonster(part.token)}
								/>
							)}
						</span>
					))}
			{!!rank && (
				<span className="reserve-chip">
					{translateUI('Rank')} {rank}
				</span>
			)}
			{!!plus && <span className="line-point-plus">+{plus}</span>}
		</span>
	);
};

const OptionRow = ({
	option,
	onAdd,
}: {
	option: SynthesisOption;
	onAdd: (name: string) => void;
}) => {
	const { translateMonster, translateUI } = useTranslate();
	const { walkFrom } = useContext(TrailContext);
	const { result, used, alternatives, rank, plus, gain, owned } = option;
	const label = translateMonster(result.name);
	const renderParents = (parents: ReserveEntry[], key?: number) => (
		<span key={key} className="reserve-parents">
			{parents.map(parent => (
				<ParentImg key={parent.name} parent={parent} />
			))}
			{!!rank && (
				<span className="reserve-chip">
					{translateUI('Rank')} {rank}
				</span>
			)}
			{!!plus && <span className="line-point-plus">+{plus}</span>}
		</span>
	);
	return (
		<li className={makeClassName('reserve-option', gain > 0 && 'rank-up')}>
			<AnchorLink
				hash={result.name}
				className="reserve-link"
				title={label}
				onNavigate={walkFrom && (() => walkFrom(result.name, option.recipe))}
			>
				<MonsterImg name={result.name} small title={label} />
				<span className="reserve-option-body">
					<span className="reserve-name">{label}</span>
					{renderParents(used)}
					{alternatives.map((parents, i) => renderParents(parents, i))}
				</span>
			</AnchorLink>
			<span className="reserve-option-marks">
				{gain > 0 && (
					<span className="reserve-gain" title={translateUI('Rank up')}>
						<Icon name="arrow-up-short" />
						{gain}
					</span>
				)}
				<Rank name={result.rank} className="reserve-rank" />
			</span>
			<button
				type="button"
				className={makeClassName('reserve-icon-button', owned && 'owned')}
				onClick={() => onAdd(result.name)}
				title={translateUI(
					owned ? 'Already in the reserve' : 'Add to the reserve'
				)}
			>
				<Icon name={owned ? 'check-lg' : 'plus-lg'} />
			</button>
		</li>
	);
};

export default ReserveSidebar;
