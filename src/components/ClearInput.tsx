import React from 'react';
import Icon from './Icon';
import { makeClassName } from '@/functions';
import useTranslate from '@/hooks/useTranslate';

interface Props {
	show: boolean;
	onClear: () => void;
	className?: string;
	children: React.ReactNode;
}

const ClearInput: React.FC<Props> = ({ show, onClear, className, children }) => {
	const { translateUI } = useTranslate();
	return (
		<div className={makeClassName('clearable', className)}>
			{children}
			{show && (
				<button
					type="button"
					className="clear-input"
					onMouseDown={e => e.preventDefault()}
					onClick={onClear}
					title={translateUI('Void')}
					aria-label={translateUI('Void')}
				>
					<Icon name="x-circle-fill" />
				</button>
			)}
		</div>
	);
};

export default ClearInput;
