import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

export default function Header({ actions }: { actions?: ReactNode }) {
  return (
    <header className="app-header">
      <Link to="/" className="brand">
        <span className="logo" />
        Contract Outliner
      </Link>
      <div className="header-actions">{actions}</div>
    </header>
  );
}
