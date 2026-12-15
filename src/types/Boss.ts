export interface Boss {
	name: string;
	role: string;
	note?: string;
	version?: string;
	group?: string;
	unofficial?: boolean;
	jp?: string;
}

export interface BossGame {
	key: string;
	series?: string;
	title: string;
	titleFr?: string;
	subtitle?: string;
	subtitleFr?: string;
	year: number;
	bosses: Boss[];
}
