import React from 'react';
import { GetStaticProps } from 'next';
import Layout from '@/components/Layout';
import Boss from '@/components/Boss';
import useTranslate from '@/hooks/useTranslate';
import { ImagesContext } from '@/context/images';
import { StringObject } from '@/types/Ui';
import { Boss as BossInterface, BossGame } from '@/types/Boss';
import { pickImages } from '@/functions/images';

interface Props {
	games: BossGame[];
	images: StringObject;
}

const groupByVersion = (bosses: BossInterface[]): [string, BossInterface[]][] => {
	const groups = new Map<string, BossInterface[]>();
	bosses.forEach(boss => {
		const version = boss.version || '';
		groups.set(version, [...(groups.get(version) || []), boss]);
	});
	return Array.from(groups.entries());
};

const PageBosses: React.FC<Props> = ({ games, images }) => {
	const { isFr, translateUI } = useTranslate();

	return (
		<Layout
			noGoBack
			title={translateUI('Bosses')}
			metatitle={translateUI('Bosses')}
			metadescription={
				isFr
					? 'Les boss majeurs de chaque jeu de la saga principale Dragon Quest, de I à XI.'
					: 'The main bosses of every game in the main Dragon Quest saga, from I to XI.'
			}
		>
			<blockquote className="blockquote">
				{translateUI(
					'The major bosses of every game in the main Dragon Quest saga, from I to XI.'
				)}
			</blockquote>
			<ImagesContext.Provider value={images}>
				{games.map(game => (
					<div key={game.key} className="card mb-4">
						<div className="card-header">
							<h2 className="h5 mb-0">
								<span className="text-primary fw-bold">{game.key}</span>{' '}
								&mdash; {game.title}
							</h2>
							<small className="text-muted">
								{isFr
									? game.subtitleFr
										? `${game.subtitleFr} (${game.year})`
										: game.year
									: `${game.subtitle} (${game.year})`}
							</small>
						</div>
						<div className="card-body">
							{groupByVersion(game.bosses).map(([version, bosses]) => (
								<div
									key={version || 'all'}
									className={version ? 'mb-3' : undefined}
								>
									{!!version && (
										<h3 className="h6 text-muted">
											{translateUI('Version')} {version}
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
				))}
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
