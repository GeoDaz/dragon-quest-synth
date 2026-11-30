import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Container, Nav, Navbar } from 'react-bootstrap';
import Link from '@/components/Link';
import Image from 'next/image';
import Icon from './Icon';
import { DISCORD_URL } from '@/consts/env';
import LanguageSwitch from './LanguageSwitch';
import LicenceSwitcher from './LicenceSwitcher';
import useCompactNav from '@/hooks/useCompactNav';
import { makeClassName } from '@/functions';
import { CURRENT_LICENCE, LicenceNavItem, NAV_ITEMS } from '@/consts/licences';

const NavLink: React.FC<{ item: LicenceNavItem; path: string }> = ({ item, path }) => (
	<Nav.Link as={Link} href={item.href} active={item.href === path}>
		{item.label}
	</Nav.Link>
);

const Header: React.FC = () => {
	const { asPath } = useRouter();
	const path = asPath.split(/[?#]/)[0];
	const [expanded, setExpanded] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	const measureRef = useRef<HTMLDivElement>(null);
	const compact = useCompactNav(containerRef, measureRef, CURRENT_LICENCE.key);
	const fallback = compact === null;

	useEffect(() => setExpanded(false), [path, compact]);

	return (
		<header className="sticky-top">
			<Navbar
				bg="dark"
				variant="dark"
				expand={fallback ? 'lg' : !compact}
				expanded={expanded}
				onToggle={setExpanded}
			>
				<Container ref={containerRef} fluid className="justify-content-start">
					<Navbar.Brand as={Link} href="/" className="header-logo">
						<Image
							src="/images/dragon-quest-synth.png"
							alt="Dragon Quest Synthesis"
							height="26"
							width="32"
							priority
						/>
					</Navbar.Brand>
					<LicenceSwitcher current={CURRENT_LICENCE} />
					<Navbar.Toggle
						aria-controls="licence-nav"
						className="btn btn-outline-primary"
					>
						<Icon className="fs-6" name={expanded ? 'x-lg' : 'list'} /> Menu
					</Navbar.Toggle>
					<Navbar.Collapse
						id="licence-nav"
						className={
							fallback
								? 'order-last order-lg-0'
								: compact
									? 'order-last'
									: undefined
						}
					>
						<Nav
							className={makeClassName(
								'licence-nav',
								fallback
									? 'd-none d-lg-flex'
									: compact
										? 'd-none'
										: undefined
							)}
						>
							{NAV_ITEMS.map(item => (
								<NavLink key={item.href} item={item} path={path} />
							))}
						</Nav>
						<div
							className={makeClassName(
								'licence-panel',
								fallback ? 'd-lg-none' : !compact ? 'd-none' : undefined
							)}
						>
							<Nav className="licence-panel-links">
								{NAV_ITEMS.map(item => (
									<NavLink key={item.href} item={item} path={path} />
								))}
							</Nav>
						</div>
					</Navbar.Collapse>
					<div
						ref={measureRef}
						className="navbar-nav licence-nav licence-nav-measure"
						aria-hidden
					>
						{NAV_ITEMS.map(item => (
							<span key={item.href} className="nav-link">
								{item.label}
							</span>
						))}
					</div>
					<div className="header-actions d-flex align-items-center gap-3 ms-auto">
						<LanguageSwitch />
						<Link
							className="btn btn-outline-primary text-nowrap"
							href={DISCORD_URL}
							target="_blank"
							rel="nofollow noopener noreferrer"
							title="discord"
						>
							<span className="d-none d-xxl-inline-block align-middle">
								Join us&nbsp;!
							</span>{' '}
							<Icon className="fs-6 align-middle" name="discord" />
						</Link>
					</div>
				</Container>
			</Navbar>
		</header>
	);
};
export default Header;
