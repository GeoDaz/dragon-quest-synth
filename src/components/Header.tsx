import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Container, Nav, Navbar } from 'react-bootstrap';
import Link from '@/components/Link';
import Image from 'next/image';
import Icon from './Icon';
import { DISCORD_URL } from '@/consts/env';
import LanguageSwitch from './LanguageSwitch';
import LicenceSwitcher from './LicenceSwitcher';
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

	useEffect(() => setExpanded(false), [path]);

	return (
		<header className="sticky-top">
			<Navbar
				bg="dark"
				variant="dark"
				expand="lg"
				expanded={expanded}
				onToggle={setExpanded}
			>
				<Container fluid className="justify-content-start">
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
						<Icon className="fs-6" name={expanded ? 'x-lg' : 'list'} />
					</Navbar.Toggle>
					<Navbar.Collapse id="licence-nav" className="order-last order-lg-0">
						<Nav className="licence-nav d-none d-lg-flex">
							{NAV_ITEMS.map(item => (
								<NavLink key={item.href} item={item} path={path} />
							))}
						</Nav>
						<div className="licence-panel d-lg-none">
							<Nav className="licence-panel-links">
								{NAV_ITEMS.map(item => (
									<NavLink key={item.href} item={item} path={path} />
								))}
							</Nav>
						</div>
					</Navbar.Collapse>
					<div className="d-flex align-items-center gap-3 ms-auto">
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
