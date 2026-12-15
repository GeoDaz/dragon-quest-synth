export interface Boss {
	name: string;
	role: string;
	note?: string;
	version?: string;
	unofficial?: boolean;
	jp?: string;
}

export interface BossGame {
	key: string;
	title: string;
	subtitle: string;
	subtitleFr?: string;
	year: number;
	bosses: Boss[];
}
