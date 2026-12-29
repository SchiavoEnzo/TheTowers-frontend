import { Link } from 'react-router';
import Icon from './Icon.jsx';
export function PageHeading({ icon, eyebrow, title, children, actions }) {
  return <div className="tt-page-heading"><div>{eyebrow && <small className="tt-eyebrow">{eyebrow}</small>}<h1>{icon && <Icon name={icon} size="heading" />}{title}</h1>{children}</div>{actions && <div className="tt-actions">{actions}</div>}</div>;
}
export function ModuleCard({ to, icon, title, children, meta }) {
  return <Link to={to} className="tt-module-card"><span className="tt-module-symbol"><Icon name={icon} size="heading" /></span><div>{meta && <small>{meta}</small>}<h3>{title}</h3><p>{children}</p></div><Icon name="forward" size="auxiliary" /></Link>;
}
export function EmptyState({ icon = 'document', title, children }) {
  return <div className="tt-empty"><Icon name={icon} size="heading" /><h2>{title}</h2>{children && <p>{children}</p>}</div>;
}
export function StatusMessage({ tone = 'info', children }) {
  return <p className={`tt-status tt-status-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}><Icon name={tone === 'danger' || tone === 'warning' ? 'warning' : tone === 'success' ? 'check' : 'info'} />{children}</p>;
}
