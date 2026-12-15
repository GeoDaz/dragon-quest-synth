import React, { useEffect, useState } from 'react';
import { GetStaticProps } from 'next';
import Layout from '@/components/Layout';
import Boss from '@/components/Boss';
import useTranslate from '@/hooks/useTranslate';
import { ImagesContext } from '@/context/images';
import { StringObject } from '@/types/Ui';
import { Boss as BossInterface, BossGame } from '@/types/Boss';
import { pickImages } from '@/functions/images';
import { makeClassName } from '@/functions';

interface Props {
	games: BossGame[];
	images: StringObject;
}

const series = [
	{ key: 'main', label: 'Main saga' },
	{ key: 'monsters', label: 'Monsters' },
];

const groupBosses = (bosses: BossInterface[]): [string, BossInterface[]][] => {
	const groups = new Map<string, BossInterface[]>();
	bosses.forEach(boss => {
		const group = boss.version ? `Version ${boss.version}` : boss.group || '';
		groups.set(group, [...(groups.get(group) || []), boss]);
	});
	return Array.from(groups.entries());
};

const PageBosses: React.FC<Props> = ({ games, images }) => {
	const { isFr, translateUI } = useTranslate();
	const [active, setActive] = useState('main');

	useEffect(() => {
		const hash = window.location.hash.slice(1);
		if (series.some(tab => tab.key == hash)) setActive(hash);
	}, []);

	const select = (key: string) => {
		setActive(key);
		window.history.replaceState(null, '', key == 'main' ? ' ' : `#${key}`);
	};

	const groupLabel = (group: string): string => {
		const version = group.match(/^Version (.+)$/);
		if (version) return `${translateUI('Version')} ${version[1]}`;
		return translateUI(group || 'Original version');
	};

	return (
		<Layout
			noGoBack
			title={translateUI('Bosses')}
			metatitle={translateUI('Bosses')}
			metadescription={
				isFr
					? 'Les boss de chaque jeu Dragon Quest, de la saga principale aux Dragon Quest Monsters.'
					: 'The bosses of every Dragon Quest game, from the main saga to Dragon Quest Monsters.'
			}
		>
			<blockquote className="blockquote">
				{translateUI(
					'The bosses of every Dragon Quest game, from the main saga to Dragon Quest Monsters.'
				)}
			</blockquote>
			<nav className="game-tabs mb-4">
				{series.map(tab => (
					<button
						key={tab.key}
						type="button"
						className={makeClassName(
							'game-tab',
							tab.key == active && 'active'
						)}
						aria-pressed={tab.key == active}
						onClick={() => select(tab.key)}
					>
						{translateUI(tab.label)}
					</button>
				))}
			</nav>
			<ImagesContext.Provider value={images}>
				{games
					.filter(game => (game.series || 'main') == active)
					.map(game => {
						const groups = groupBosses(game.bosses);
						return (
							<div key={game.key} className="card mb-4">
								<div className="card-header">
									<h2 className="h5 mb-0">
										<span className="text-primary fw-bold">
											{game.key}
										</span>{' '}
										&mdash; {(isFr && game.titleFr) || game.title}
									</h2>
									<small className="text-muted">
										{isFr
											? game.subtitleFr
												? `${game.subtitleFr} (${game.year})`
												: game.year
											: game.subtitle
												? `${game.subtitle} (${game.year})`
												: game.year}
									</small>
								</div>
								<div className="card-body d-flex flex-column gap-4">
									{groups.map(([group, bosses]) => (
										<div key={group || 'all'}>
											{groups.length > 1 && (
												<h3 className="h6 text-muted">
													{groupLabel(group)}
												</h3>
											)}
											<div className="d-flex flex-wrap gap-3">
												{bosses.map((boss: BossInterface) => (
													<Boss key={boss.name} boss={boss} />
												))}
											</div>
										</div>
									))}
								</div>
							</div>
						);
					})}
			</ImagesContext.Provider>
		</Layout>
	);
};

export const getStaticProps: GetStaticProps = async () => {
	const bosses: BossGame[] = require('../json/bosses.json');
	const images = pickImages(
		require('../json/monstersImages.json'),
		bosses.flatMap(game => game.bosses.map(boss => boss.name))
	);
	return { props: { games: bosses, images } };
};

export default PageBosses;
