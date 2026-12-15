const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const JSON_DIR = path.join(ROOT, 'src', 'json');
const RANKS = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'X'];

const read = file => JSON.parse(fs.readFileSync(path.join(JSON_DIR, file), 'utf8'));
const listMonsters = families =>
	Object.values(families).flatMap(ranks => Object.values(ranks).flat());
const withoutAlt = name => name.replace(/ \(Alt\)$/, '');

const dqm3 = read('DQM3.json');
const pro = read('DQM4.json');
const images = read('monstersImages.json');

const dqm4Names = new Set(listMonsters(pro).map(monster => monster.name));
const dqm4ByImage = new Map(
	listMonsters(pro)
		.filter(monster => images[monster.name])
		.map(monster => [images[monster.name], monster.name])
);

const renames = {};
const added = [];
listMonsters(dqm3).forEach(monster => {
	const { name } = monster;
	if (dqm4Names.has(name)) return;
	const same =
		(dqm4Names.has(withoutAlt(name)) && withoutAlt(name)) ||
		(images[name] && dqm4ByImage.get(images[name]));
	if (same) renames[name] = same;
	else added.push(monster);
});

added.forEach(monster => {
	const copy = {
		...monster,
		synthesis: monster.synthesis.map(recipe =>
			recipe.map(ingredient => renames[ingredient] || ingredient)
		),
	};
	const ranks = (pro[monster.family] ??= {});
	(ranks[monster.rank] ??= []).push(copy);
});

Object.keys(pro).forEach(family => {
	pro[family] = Object.fromEntries(
		Object.entries(pro[family]).sort(
			([a], [b]) => RANKS.indexOf(a) - RANKS.indexOf(b)
		)
	);
});

const dqm3Details = read('DQM3Details.json');
const details = read('DQM4Details.json');
added.forEach(({ name }) => {
	if (dqm3Details[name]) details[name] = dqm3Details[name];
});

const mergeSections = (dqm4, dqm3) =>
	Object.fromEntries(
		Object.keys(dqm4).map(section => [
			section,
			{ ...dqm3[section], ...dqm4[section] },
		])
	);

const outputs = {
	'DQM4Pro.json': pro,
	'DQM4ProDetails.json': details,
	'DQM4ProMoves.json': mergeSections(read('DQM4Moves.json'), read('DQM3Moves.json')),
	'DQM4ProTerms.json': mergeSections(read('DQM4Terms.json'), read('DQM3Terms.json')),
	'DQM4ProItems.json': read('DQM4Items.json'),
	'DQM4ProFarewell.json': read('DQM4Farewell.json'),
	'DQM4ProSpawns.json': read('DQM4Spawns.json'),
};

const TMP = 'DQM4Pro.tmp.json';
Object.entries(outputs).forEach(([file, data]) => {
	fs.writeFileSync(path.join(ROOT, TMP), JSON.stringify(data, null, '\t'));
	execSync(`npx oxfmt ${TMP}`, { cwd: ROOT, stdio: 'ignore' });
	fs.renameSync(path.join(ROOT, TMP), path.join(JSON_DIR, file));
});

console.log(`${added.length} DQM3 monsters added`);
console.log('Same monsters under another name:', renames);
