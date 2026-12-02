import React from 'react';
import { Modal } from 'react-bootstrap';
import LineImage from '../Line/LineImage';
import Link from '../Link';

interface Props {
	name: string;
	title?: string;
	href?: string;
	mirror?: boolean;
	open: boolean;
	handleClose: () => void;
}

const MonsterImgModal: React.FC<Props> = ({
	name,
	title,
	href,
	mirror,
	open = false,
	handleClose,
}) => {
	if (!name) return null;
	return (
		<Modal
			show={open}
			onHide={handleClose}
			className="monster-img-modal pt-4"
			centered
		>
			<Modal.Header closeButton>
				<Modal.Title className="break-word">
					{href ? <Link href={href}>{title || name}</Link> : title || name}
				</Modal.Title>
			</Modal.Header>
			<Modal.Body className="text-center overflow-auto">
				<div className="line-point m-auto">
					<div className="line-point-safe-zone">
						<LineImage name={name} mirror={mirror} height={375} width={375} />
					</div>
				</div>
			</Modal.Body>
		</Modal>
	);
};

export default MonsterImgModal;
