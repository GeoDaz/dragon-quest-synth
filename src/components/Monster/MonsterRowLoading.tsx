import { makeClassName, monsterPath, withoutAlt } from '@/functions';
import Link from '../Link';
import useTranslate from '@/hooks/useTranslate';
import { GameContext } from '@/context/game';
import { Spinner } from 'react-bootstrap';
import { Monster as MonsterInterface } from '@/types/Monster';
import Rank from './Rank';
import { useContext } from 'react';
import { DetailsContext } from '@/context/details';
import { parseRecipe } from './MonsterRow';

const MonsterRowLoading = ({
	monster,
	hash,
	id = monster?.name,
}: {
	monster: MonsterInterface;
	hash?: string;
	id?: string;
}) => {
	const { hasSkills, hasSpawns } = useContext(DetailsContext);
	const game = useContext(GameContext);
	const { isFr } = useTranslate();
	if (!monster) return null;
	const displayName = (isFr && monster.nom) || withoutAlt(monster.name);
	return (
		<tr
			id={id}
			className={makeClassName(
				'monster transition',
				hash == id && 'active-outline'
			)}
		>
			<td className="cell-monster">
				<div className="monster-identity">
					<div className="monster-tile line-point pictured">
						<div className="line-point-safe-zone">
							<div className="spinner-wrapper">
								<Spinner animation="grow" />
							</div>
						</div>
					</div>
					<span className="monster-name">
						<span aria-hidden={!!game}>{displayName}</span>
						{!!game && (
							<Link
								href={monsterPath(game, monster.name)}
								className="sr-only"
							>
								{displayName}
							</Link>
						)}
					</span>
				</div>
			</td>
			<td className="cell-details" />
			<td className="cell-family">
				<div className="family-rank">
					<div className="family-icons">
						<Skeleton size={30} />
					</div>
					<Rank name={monster.rank} />
				</div>
			</td>
			{hasSkills && (
				<td className="cell-skill">
					<Skeleton size={16} width={80} />
				</td>
			)}
			<td className="cell-synthesis">
				{monster.synthesis.map((list: string[], i: number) => {
					const { parents, rank, anyRank, plus } = parseRecipe(list);
					return (
						<div key={i} className="recipe">
							{parents.map((_, j) => (
								<Skeleton key={j} size={32} />
							))}
							{(!!rank || anyRank) && <Skeleton size={32} width={92} />}
							{!!plus && <Skeleton size={24} />}
						</div>
					);
				})}
				{!!monster.egg && <Skeleton size={32} width={110} />}
			</td>
			<td className="cell-rev-synthesis">
				<div className="into-tiles">
					{monster.revSynthesis?.map((_, i: number) => (
						<Skeleton key={i} size={38} />
					))}
				</div>
			</td>
			{hasSpawns && (
				<td className="cell-spawn">
					<Skeleton size={16} width={80} />
				</td>
			)}
		</tr>
	);
};

const Skeleton = ({ size, width }: { size: number; width?: number }) => (
	<span className="row-skeleton" style={{ height: size, width: width || size }} />
);

export default MonsterRowLoading;
