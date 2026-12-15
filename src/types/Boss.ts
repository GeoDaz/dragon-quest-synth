export interface Boss {
	name: string;
	role: string;
	note?: string;
}

export interface BossGame {
	key: string;
	title: string;
	subtitle: string;
	subtitleFr?: string;
	year: number;
	bosses: Boss[];
}
