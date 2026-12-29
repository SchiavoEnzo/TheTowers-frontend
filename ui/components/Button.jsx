import { Children, isValidElement } from 'react';
import Icon from './Icon.jsx';
import { actionIcon } from '../design/icon-registry.js';
// Keep native form semantics: type, form, name/value, ref and all handlers pass through.
export default function Button({ children, icon, className = '', ...props }) {
  const hasIcon = Children.toArray(children).some(value => isValidElement(value) && value.type === Icon);
  const text = Children.toArray(children).filter(value => typeof value === 'string').join('');
  const name = props['aria-label'] || props.title || text;
  const semantic = icon === false ? null : icon || actionIcon(name);
  const content = semantic === 'add' ? Children.map(children, (child, index) => index === 0 && typeof child === 'string' ? child.replace(/^\+\s*/, '') : child) : children;
  const glyphOnly = semantic && /^[◇◆«»+−–-]$/.test(text.trim());
  return <button {...props} className={`${className}${semantic || hasIcon ? ' tt-button-with-icon' : ''}${semantic === 'remove' ? ' danger' : ''}`}>
    {semantic && !hasIcon && <Icon name={semantic} size="auxiliary" />}{!glyphOnly && content}
  </button>;
}
