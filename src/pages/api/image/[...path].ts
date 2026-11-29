import type { NextApiRequest, NextApiResponse } from 'next';
import monstersImages from '@/json/monstersImages.json';

const MAX_BYTES = 5 * 1024 * 1024;
const LONG_CACHE = 'public, max-age=31536000, immutable';
const CONTENT_TYPES = [
	'image/png',
	'image/jpeg',
	'image/webp',
	'image/gif',
	'image/avif',
];
const USER_AGENT = 'dragon-quest-synth-image-cache';
const REFERER = 'https://dragon-quest-synth.com/';

interface Bucket {
	get(key: string): Promise<{
		arrayBuffer(): Promise<ArrayBuffer>;
		httpMetadata?: { contentType?: string };
	} | null>;
	put(
		key: string,
		value: ArrayBuffer,
		options?: { httpMetadata?: { contentType?: string } }
	): Promise<unknown>;
}

const safeDecode = (value: string): string => {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
};

const knownImages = new Map<string, string>();
for (const url of Object.values(monstersImages as Record<string, string>)) {
	if (url.startsWith('https://')) {
		knownImages.set(safeDecode(url.slice('https://'.length)), url);
	}
}

const getBucket = async (): Promise<Bucket | null> => {
	try {
		const { getCloudflareContext } = await import('@opennextjs/cloudflare');
		const { env } = await getCloudflareContext({ async: true });
		return ((env as Record<string, unknown>).MONSTER_IMAGES as Bucket) || null;
	} catch {
		return null;
	}
};

const fetchUpstream = async (url: string) => {
	try {
		const response = await fetch(url, {
			headers: {
				'User-Agent': USER_AGENT,
				Referer: REFERER,
				Accept: CONTENT_TYPES.join(','),
			},
		});
		if (!response.ok) return null;
		const contentType = (response.headers.get('content-type') || '')
			.split(';')[0]
			.trim()
			.toLowerCase();
		if (!CONTENT_TYPES.includes(contentType)) return null;
		const length = Number(response.headers.get('content-length') || 0);
		if (length > MAX_BYTES) return null;
		const body = await response.arrayBuffer();
		if (!body.byteLength || body.byteLength > MAX_BYTES) return null;
		return { body, contentType };
	} catch {
		return null;
	}
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
	if (req.method !== 'GET' && req.method !== 'HEAD') {
		return res.status(405).json({ error: 'Method not allowed' });
	}
	const segments = ([] as string[]).concat(req.query.path || []);
	const key = segments.join('/');
	const url = knownImages.get(key);
	if (!url) {
		return res.status(404).json({ error: 'Unknown image' });
	}

	const bucket = await getBucket();
	const storageKey = `monsters/${key}`;
	let image: { body: ArrayBuffer; contentType: string } | null = null;

	if (bucket) {
		const stored = await bucket.get(storageKey).catch(() => null);
		if (stored) {
			image = {
				body: await stored.arrayBuffer(),
				contentType: stored.httpMetadata?.contentType || 'image/png',
			};
		}
	}

	if (!image) {
		image = await fetchUpstream(url);
		if (!image) {
			res.setHeader('Cache-Control', 'no-store');
			return res.status(502).json({ error: 'Image unavailable' });
		}
		if (bucket) {
			await bucket
				.put(storageKey, image.body, {
					httpMetadata: { contentType: image.contentType },
				})
				.catch(() => null);
		}
	}

	res.setHeader('Content-Type', image.contentType);
	res.setHeader('Cache-Control', LONG_CACHE);
	res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
	res.setHeader('X-Content-Type-Options', 'nosniff');
	res.send(Buffer.from(image.body));
}
