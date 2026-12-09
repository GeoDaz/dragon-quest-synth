import Family from './Family';
import Rank from './Rank';
import Lower from './Lower';
import Talent from './Talent';
import MonsterImg from './MonsterImg';
import { LOWER } from '@/hooks/useSynthesisTrail';
import { makeClassName, monsterPath, withoutAlt } from '@/functions';
import { Monster as MonsterInterface } from '@/types/Monster';
import AnchorLink from '../AnchorLink';
import { Fragment, memo, useContext, useState } from 'react';
import useTranslate from '@/hooks/useTranslate';
import { TrailContext } from '@/context/trail';
import Egg from './Egg';
import Icon from '../Icon';
import MonsterDetailsModal from './MonsterDetailsModal';
import { DetailsContext } from '@/context/details';
import { areasNames, seasonsIcons, weathersIcons } from '@/consts/data';
import { StringObject } from '@/types/Ui';
import { Spawn } from '@/types/MonsterDetails';
import { ReserveContext } from '@/context/reserve';
import MonsterImgModal from './MonsterImgModal';
import Popup from '../Popup';
import Link from '../Link';
import { GameContext } from '@/context/game';
import { MonsterLinkContext } from '@/context/monsterLink';
import { rankRule } from '@/functions/reserve';

interface Parent {
	name?: string;
	family?: string;
	rank?: string;
	lower?: boolean;
}
interface ParsedRecipe {
	parents: Parent[];
	rank?: string;
	anyRank?: boolean;
	plus?: string;
}
const isCondition = (token: string) =>
	token.includes('Rank') || token.startsWith('Plus ');

export const parseRecipe = (list: string[]): ParsedRecipe => {
	const rankString = list.find(t => t.includes('Rank'));
	const rank = rankString?.slice(rankString.indexOf(' ') + 1);
	const plus = list
		.find(token => token.startsWith('Plus '))
		?.split(' ')
		.pop();
	const tokens = list.filter(token => !isCondition(token));
	const anyRank = !rank && tokens.some(token => token.includes('Family'));
	const ranked = rankRule(list)?.families || [];
	const parents = tokens.map(token => {
		if (token == LOWER) return { lower: true };
		if (!token.includes('Family')) return { name: token };
		const family = token.replace(' Family', '');
		return { family, rank: ranked.includes(family) ? rank : undefined };
	});
	return { parents, rank, anyRank, plus };
};

const RANK_RULES = {
	shared: 'One parent must be rank {rank}, the other of rank {rank} or lower.',
	exact: 'The {family} parent must be rank {rank}.',
	max: 'The {family} parent must be rank {rank} or lower.',
	min: 'The {family} parent must be rank {rank} or higher.',
};

export const Recipe = ({ list, child }: { list: string[]; child: string }) => {
	const { translateUI } = useTranslate();
	const { parents, rank, anyRank, plus } = parseRecipe(list);
	const rule = rankRule(list);
	const rankName = rank && (rank.length > 1 ? translateUI(rank) : rank);
	const rules = [
		...(rule
			? [
					translateUI(
						RANK_RULES[
							rule.bound == 'exact' && rule.families.length > 1
								? 'shared'
								: rule.bound
						]
					)
						.replace(/\{rank\}/g, rule.rank)
						.replace(
							/\{family\}/g,
							rule.families.map(family => translateUI(family)).join(', ')
						),
				]
			: []),
		...(plus
			? [
					translateUI(
						'The synthesis must reach +{plus}: a single parent at +{plus} is enough.'
					).replace(/\{plus\}/g, plus),
				]
			: []),
	];
	const recipe = (
		<div className={makeClassName('recipe', rules.length > 0 && 'ruled')}>
			{parents.map((parent, j) => (
				<ParentChip key={j} parent={parent} child={child} recipe={list} />
			))}
			{!!rankName && (
				<span className="recipe-condition rank-tag">
					<span className="chip-label">
						{translateUI('Rank')} {rankName}
					</span>
				</span>
			)}
			{anyRank && (
				<span className="recipe-condition rank-tag">
					<span className="chip-label">{translateUI('Any rank')}</span>
				</span>
			)}
			{!!plus && (
				<span className="recipe-condition">
					<span className="line-point-plus">+{plus}</span>
				</span>
			)}
			{rules.map(rule => (
				<span key={rule} className="sr-only">
					{rule}
				</span>
			))}
		</div>
	);
	if (!rules.length) return recipe;
	return (
		<Popup trigger={recipe}>
			{rules.map(rule => (
				<div key={rule}>{rule}</div>
			))}
		</Popup>
	);
};

const MonsterRow = ({
	monster,
	hash,
	id = monster?.name,
}: {
	monster: MonsterInterface;
	hash?: string;
	id?: string;
}) => {
	if (!monster) return null;
	return (
		<tr
			id={id}
			className={makeClassName(
				'monster transition',
				hash == id && 'active-outline'
			)}
		>
			<MemoizedMonsterCells monster={monster} />
		</tr>
	);
};

const MemoizedMonsterCells = memo(function MonsterCells({
	monster,
}: {
	monster: MonsterInterface;
}) {
	const { isFr, translateMonster, translateUI } = useTranslate();
	const game = useContext(GameContext);
	const { walkInto, addDefault } = useContext(TrailContext);
	const { details, terms, farewell, items, spawns, hasDetails, hasSkills, hasSpawns } =
		useContext(DetailsContext);
	const { stock, goals, addToReserve, openReserve, toggleGoal } =
		useContext(ReserveContext);
	const isGoal = !!goals?.includes(monster.name);
	const active = stock?.[monster.name] || 0;
	const [open, setOpen] = useState(false);
	const displayName = (isFr && monster.nom) || withoutAlt(monster.name);
	const skills =
		details[monster.name]?.skills ||
		(details[monster.name]?.skill ? [details[monster.name].skill as string] : []);
	const places = spawns[monster.name];
	const labelled = monster.synthesis.length + (monster.egg ? 1 : 0) > 1;
	return (
		<>
			<td className="cell-monster">
				<div className="monster-identity">
					<div
						className={makeClassName(
							'monster-tile line-point pictured',
							addDefault && 'click'
						)}
						onClick={addDefault && (() => addDefault(monster.name))}
					>
						<MonsterImg name={monster.name} title={displayName} />
					</div>
					<span className="monster-name">
						<span
							className={makeClassName(addDefault && 'click')}
							onClick={addDefault && (() => addDefault(monster.name))}
							aria-hidden={!!game}
						>
							{displayName}
						</span>
						{!!game && (
							<Link
								href={monsterPath(game, monster.name)}
								className="sr-only"
							>
								{displayName}
							</Link>
						)}
						{monster.version && (
							<span className="monster-version">({monster.version})</span>
						)}
					</span>
				</div>
			</td>
			<td className="cell-details">
				<div className={makeClassName('row-actions', labelled && 'labelled')}>
					{/* {hasDetails && ( */}
					<Popup
						trigger={
							<button
								type="button"
								className="btn btn-primary details-button"
								aria-label={translateUI(
									hasDetails ? 'Details' : 'Enlarge the image'
								)}
								onClick={() => setOpen(true)}
							>
								<Icon
									name={hasDetails ? 'text-indent-left' : 'zoom-in'}
								/>
								{labelled && (
									<span>
										{translateUI(hasDetails ? 'Details' : 'Image')}
									</span>
								)}
							</button>
						}
					>
						{translateUI(hasDetails ? 'Details' : 'Enlarge the image')}
					</Popup>
					{/* )} */}
					{/* <div className="d-flex gap-2"> */}
					{!!addToReserve && (
						<Popup
							trigger={
								<button
									type="button"
									className={makeClassName(
										'btn btn-primary details-button reserve-button',
										!!active && 'active'
									)}
									aria-label={translateUI('Add to the reserve')}
									onClick={() => {
										addToReserve(monster.name);
										if (openReserve) openReserve();
									}}
								>
									<Icon name="box-seam" />
									{labelled && <span>{translateUI('Reserve')}</span>}
									{/* {active > 1 && (
										<span className="reserve-times">×{active}</span>
									)} */}
								</button>
							}
						>
							{translateUI('Add to the reserve')}
						</Popup>
					)}
					{!!toggleGoal && (
						<Popup
							trigger={
								<button
									type="button"
									className={makeClassName(
										'btn btn-primary details-button reserve-button goal-button',
										isGoal && 'active'
									)}
									aria-pressed={isGoal}
									aria-label={translateUI(
										isGoal ? 'Remove from goals' : 'Add as a goal'
									)}
									onClick={() => {
										toggleGoal(monster.name);
										if (!isGoal && openReserve) openReserve();
									}}
								>
									<Icon name="bullseye" />
									{labelled && <span>{translateUI('Goal')}</span>}
								</button>
							}
						>
							{translateUI(isGoal ? 'Remove from goals' : 'Add as a goal')}
						</Popup>
					)}
					{/* </div> */}
				</div>
				{open &&
					(hasDetails ? (
						<MonsterDetailsModal
							monster={monster}
							details={details[monster.name]}
							terms={terms}
							farewell={farewell}
							items={items}
							open
							handleClose={() => setOpen(false)}
						/>
					) : (
						<MonsterImgModal
							name={monster.name}
							title={displayName}
							href={game ? monsterPath(game, monster.name) : undefined}
							open
							handleClose={() => setOpen(false)}
						/>
					))}
			</td>
			<td className="cell-family">
				<div className="family-rank">
					<div className="family-icons">
						<Family name={monster.family} activable />
						{!!monster.to && <Family name={monster.to} activable />}
						{monster.subfamily?.map(name => (
							<Family key={name} name={name} activable />
						))}
					</div>
					<Rank name={monster.rank} />
				</div>
			</td>
			{hasSkills && (
				<td className="cell-skill">
					{skills.length ? (
						skills.map(skill => (
							<div key={skill}>
								<Talent name={skill} />
							</div>
						))
					) : (
						<span className="cell-empty">&mdash;</span>
					)}
				</td>
			)}
			<td className="cell-synthesis">
				{monster.synthesis.map((list: string[], i: number) => (
					<Fragment key={i}>
						{i > 0 && (
							<div className="recipe-alt">
								&mdash; {translateUI('Or')} &mdash;
							</div>
						)}
						<Recipe list={list} child={monster.name} />
					</Fragment>
				))}
				{!!monster.egg && (
					<div className="recipe">
						<span className="parent-chip egg-chip">
							<Egg name={monster.egg} />
							<span className="chip-label">
								{translateUI('Egg')} {translateUI(monster.egg)}
							</span>
						</span>
					</div>
				)}
				{!monster.synthesis?.length && !monster.egg && (
					<span className="cell-empty">&mdash;</span>
				)}
			</td>
			<td className="cell-rev-synthesis">
				{monster.revSynthesis?.length > 0 ? (
					<div className="into-tiles">
						{monster.revSynthesis.map((name: string, i: number) => (
							<AnchorLink
								key={i}
								hash={name}
								className="into-tile line-point pictured"
								title={translateMonster(name)}
								onNavigate={
									walkInto && (() => walkInto(monster.name, name))
								}
							>
								<MonsterImg
									name={name}
									small
									title={translateMonster(name)}
								/>
								<span className="sr-only">{name}</span>
							</AnchorLink>
						))}
					</div>
				) : (
					<span className="cell-empty">&mdash;</span>
				)}
			</td>
			{hasSpawns && (
				<td className="cell-spawn">
					{places?.length ? (
						<SpawnList places={places} />
					) : (
						<span className="cell-empty">&mdash;</span>
					)}
				</td>
			)}
		</>
	);
});

export const TIME_ICONS: { [time: string]: string } = {
	always: 'brightness-alt-high',
	day: 'sun',
	night: 'moon',
};
export const TIME_LABELS: { [time: string]: string } = {
	always: 'Day and night',
	day: 'Day',
	night: 'Night',
};

const MAX_SPAWNS = 3;

const useSpawnLabel = () => {
	const { translateUI, translateArea } = useTranslate();
	return (spawn: Spawn) => {
		const area = translateArea(areasNames[spawn.area] || spawn.area);
		const when = [
			...(spawn.time ? [TIME_LABELS[spawn.time]] : []),
			...(spawn.seasons || []),
			...(spawn.weathers || []),
		].map(value => translateUI(value));
		return { area, title: [area, ...when].join(' · ') };
	};
};

const SpawnList = ({ places }: { places: Spawn[] }) => {
	const spawnLabel = useSpawnLabel();
	const hidden = places.slice(MAX_SPAWNS).map(place => spawnLabel(place).title);
	const chips = places
		.slice(0, MAX_SPAWNS)
		.map(place => (
			<SpawnChip key={place.area} spawn={place} titled={!hidden.length} />
		));
	if (!hidden.length) return <>{chips}</>;
	return (
		<Popup
			trigger={
				<div className="spawn-list" tabIndex={0}>
					{chips}
					<span className="spawn-chip spawn-more" aria-hidden="true">
						&hellip;
					</span>
					<span className="sr-only">{hidden.join(', ')}</span>
				</div>
			}
		>
			{hidden.map(title => (
				<div key={title}>{title}</div>
			))}
		</Popup>
	);
};

export const SpawnChip = ({
	spawn,
	titled = true,
}: {
	spawn: Spawn;
	titled?: boolean;
}) => {
	const { translateUI } = useTranslate();
	const { area, title } = useSpawnLabel()(spawn);
	return (
		<span className="spawn-chip" title={titled ? title : undefined}>
			<span className="spawn-area">
				{!!spawn.time && (
					<Icon
						name={TIME_ICONS[spawn.time]}
						title={translateUI(TIME_LABELS[spawn.time])}
					/>
				)}
				<span className="chip-label">{area}</span>
			</span>
			<SpawnWhen
				label={translateUI('Season')}
				values={spawn.seasons}
				icons={seasonsIcons}
			/>
			<SpawnWhen
				label={translateUI('Weather')}
				values={spawn.weathers}
				icons={weathersIcons}
			/>
		</span>
	);
};

export const SpawnWhen = ({
	label,
	values,
	icons,
}: {
	label: string;
	values?: string[];
	icons: StringObject;
}) => {
	const { translateUI } = useTranslate();
	if (!values?.length) return null;
	return (
		<span className="spawn-when">
			<span className="spawn-when-label">{label}&nbsp;:</span>
			{values.map(value => {
				const icon = icons[value];
				if (!icon) return null;
				return <Icon key={value} name={icon} title={translateUI(value)} />;
			})}
		</span>
	);
};

export const ParentChip = ({
	parent,
	child,
	recipe,
}: {
	parent: Parent;
	child: string;
	recipe: string[];
}) => {
	const { translateMonster, translateUI } = useTranslate();
	const { walkFrom } = useContext(TrailContext);
	const linkedGame = useContext(MonsterLinkContext);
	// the whole recipe is grafted, so a family chip walks the trail too
	const onNavigate = walkFrom && (() => walkFrom(child, recipe));

	if (parent.lower) {
		return (
			<span className="parent-lower">
				<Lower />
			</span>
		);
	}

	if (parent.family) {
		const family = translateUI(parent.family);
		const rank = parent.rank?.replace(/[+-]$/, '');
		const hash = parent.family + (rank ? `-${rank}` : '');
		const content = (
			<>
				<Family name={parent.family} />
				<span className="sr-only">{family}</span>
			</>
		);
		return linkedGame ? (
			<Link
				href={`/game/${linkedGame}#${hash}`}
				className="parent-chip bare"
				title={family}
			>
				{content}
			</Link>
		) : (
			<AnchorLink
				hash={hash}
				className="parent-chip bare"
				title={family}
				onNavigate={onNavigate}
			>
				{content}
			</AnchorLink>
		);
	}

	const name = parent.name as string;
	const label = translateMonster(name);
	const content = (
		<>
			<MonsterImg name={name} small title={label} />
			<span className="sr-only">{label}</span>
		</>
	);
	return linkedGame ? (
		<Link
			href={monsterPath(linkedGame, name)}
			className="parent-tile line-point pictured"
			title={label}
		>
			{content}
		</Link>
	) : (
		<AnchorLink
			hash={name}
			className="parent-tile line-point pictured"
			title={label}
			onNavigate={onNavigate}
		>
			{content}
		</AnchorLink>
	);
};

export default MonsterRow;
