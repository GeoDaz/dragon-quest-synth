import React from 'react';
import Digivice from '@/svgs/digivice';
import Pokeball from '@/svgs/pokeball';
import Millennium from '@/svgs/millennium';
import Slime from '@/svgs/slime';

const DIGIMON_URL = 'https://digimon-lines.com';

export type LicenceKey = 'digimon' | 'pokemon' | 'yugioh' | 'dragonquest';

export interface LicenceNavItem {
	label: string;
	href: string;
}

export interface Licence {
	key: LicenceKey;
	label: string;
	Svg: React.FC<React.SVGProps<SVGSVGElement>>;
	href: string;
	external?: boolean;
}

export const LICENCES: Licence[] = [
	{
		key: 'digimon',
		label: 'Digimon',
		Svg: Digivice,
		href: DIGIMON_URL,
		external: true,
	},
	{
		key: 'pokemon',
		label: 'Pokémon',
		Svg: Pokeball,
		href: `${DIGIMON_URL}/pokemon`,
		external: true,
	},
	{
		key: 'yugioh',
		label: 'Yu-Gi-Oh!',
		Svg: Millennium,
		href: `${DIGIMON_URL}/yugioh`,
		external: true,
	},
	{ key: 'dragonquest', label: 'Dragon Quest', Svg: Slime, href: '/' },
];

export const CURRENT_LICENCE = LICENCES.find(licence => licence.key === 'dragonquest')!;

export const NAV_ITEMS: LicenceNavItem[] = [
	{ href: '/build', label: 'Builder' },
	{ href: '/', label: 'Synthesis' },
	{ href: '/bosses', label: 'Bosses' },
];
