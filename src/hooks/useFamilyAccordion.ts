import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from 'react';

const useIsomorphicLayoutEffect =
	typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type Pivot = { family: string; top: number };

const useFamilyAccordion = (families: string[]) => {
	const signature = families.join('|');
	const [state, setState] = useState<{ signature: string; family: string | null }>(
		() => ({ signature, family: families[0] ?? null })
	);
	const open =
		families.length === 1
			? families[0]
			: state.signature === signature
				? state.family
				: (families[0] ?? null);

	const headersRef = useRef<Map<string, HTMLElement>>(new Map());
	const familiesRef = useRef(families);
	const signatureRef = useRef(signature);
	const openRef = useRef(open);
	const pivotRef = useRef<Pivot | null>(null);
	familiesRef.current = families;
	signatureRef.current = signature;
	openRef.current = open;

	const registerHeader = useCallback((family: string, el: HTMLElement | null) => {
		if (el) headersRef.current.set(family, el);
		else headersRef.current.delete(family);
	}, []);

	const headerTop = (family: string | undefined) => {
		const el = family ? headersRef.current.get(family) : undefined;
		return el ? el.getBoundingClientRect().top : undefined;
	};

	const change = (family: string | null, pivot?: string) => {
		const top = headerTop(pivot);
		pivotRef.current = pivot && top !== undefined ? { family: pivot, top } : null;
		setState({ signature: signatureRef.current, family });
	};

	const toggle = (family: string) => {
		if (familiesRef.current.length === 1) return;
		change(openRef.current === family ? null : family, family);
	};

	const openFamily = (family: string) => {
		if (openRef.current === family) return;
		change(family);
	};

	useIsomorphicLayoutEffect(() => {
		const pivot = pivotRef.current;
		pivotRef.current = null;
		const header = pivot && headersRef.current.get(pivot.family);
		if (!pivot || !header) return;
		const opening = open === pivot.family;
		const anchor = (opening && header.parentElement) || header;
		const delta = anchor.getBoundingClientRect().top - pivot.top;
		if (Math.abs(delta) > 1) window.scrollBy(0, delta);
		if (!opening) return;
		const stickyTop = parseFloat(getComputedStyle(header).top) || 0;
		const offset = anchor.getBoundingClientRect().top - stickyTop;
		if (Math.abs(offset) > 1) window.scrollBy({ top: offset, behavior: 'smooth' });
	}, [open]);

	const [stuck, setStuck] = useState<string | null>(null);

	useEffect(() => {
		let frame = 0;
		const update = () => {
			frame = 0;
			let found: string | null = null;
			headersRef.current.forEach((el, family) => {
				const section = el.parentElement;
				if (
					!found &&
					section &&
					el.getBoundingClientRect().top - section.getBoundingClientRect().top >
						0.5
				) {
					found = family;
				}
			});
			setStuck(found);
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', schedule);
		};
	}, [open, signature]);

	return useMemo(
		() => ({ open, stuck, toggle, openFamily, registerHeader }),
		[open, stuck, registerHeader]
	);
};

export default useFamilyAccordion;
