import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { cx } from '../../utils/format';

interface Props {
  title: ReactNode;
  back?: boolean | string;
  left?: ReactNode;
  right?: ReactNode;
  variant?: 'display' | 'bold';
  className?: string;
}

/** The centred screen title used across the mockups ("Competition", "Mailbox", "Discussion"…). */
export function PageHeader({ title, back, left, right, variant = 'display', className }: Props) {
  const navigate = useNavigate();
  const goBack = () => (typeof back === 'string' ? navigate(back) : window.history.length > 1 ? navigate(-1) : navigate('/'));
  return (
    <header className={cx('page-header', className)}>
      <div className="page-header__side">
        {back ? (
          <button className="icon-btn" onClick={goBack} aria-label="Back">
            <Icon name="back" size={26} stroke={1.5} />
          </button>
        ) : (
          left
        )}
      </div>
      <h1 className={cx('page-header__title', variant === 'bold' ? 'page-header__title--bold' : 'display')}>{title}</h1>
      <div className="page-header__side page-header__side--right">{right}</div>
    </header>
  );
}
