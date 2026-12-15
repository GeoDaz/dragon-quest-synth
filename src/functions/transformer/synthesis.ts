import { Families, Monster, Monsters } from '@/types/Monster';
import { withoutAlt } from '@/functions';

export const indexMonsters = (families: Families): Monsters => {
	const monsters: Monsters = {};
	Object.values(families).forEach(ranks => {
		Object.values(ranks).forEach(innerMonsters => {
			innerMonsters.forEach(monster => {
				monsters[monster.name] = monster;
			});
		});
	});
	return monsters;
};

const gameMonsterTranslations: { [game: string]: string } = {
	DQM4: 'DQM4MonsterTranslations',
	DQM4Pro: 'DQM4MonsterTranslations',
};

export const reverseSynth = (families: Families, game?: string): void => {
	const translatedMonsters = {
		...require('../../json/monsterTranslations.json'),
		...(game && gameMonsterTranslations[game] ?
			require(`../../json/${gameMonsterTranslations[game]}.json`)
		:	{}),
	};

	const byName: { [key: string]: Monster[] } = {};
	Object.values(families).forEach(ranks => {
		Object.values(ranks).forEach(innerMonsters => {
			innerMonsters.forEach(monster => {
				(byName[monster.name] ??= []).push(monster);
				const frName = translatedMonsters[withoutAlt(monster.name)];
				if (frName) {
					monster.nom = frName;
				}
			});
		});
	});

	Object.values(families).forEach(ranks => {
		Object.values(ranks).forEach(innerMonsters => {
			innerMonsters.forEach(monster => {
				if (!monster.synthesis) {
					monster.synthesis = [];
				}
				monster.synthesis.forEach(synthesis => {
					synthesis.forEach(synth => {
						byName[synth]?.forEach(synthMonster => {
							if (
								monster.version &&
								synthMonster.version &&
								monster.version !== synthMonster.version
							) {
								return;
							}
							if (!synthMonster.revSynthesis) {
								synthMonster.revSynthesis = [];
							}
							if (!synthMonster.revSynthesis.includes(monster.name)) {
								synthMonster.revSynthesis.push(monster.name);
							}
						});
					});
				});
			});
		});
	});
};
