import React from 'react';
import { objectCategories, objectGroups, objectValue, readObject } from './object.js';

export default function ObjectFields({ initial, disabled = false }) {
  const data = readObject(initial);
  return <>{objectGroups.map(([legend, fields]) => <fieldset className="object-fields" key={legend} disabled={disabled}>
    <legend>{legend}</legend>
    {fields.map(([path, label, type, required]) => <label key={path}>{label}{required ? ' *' : ''}
      {type === 'textarea' ? <textarea name={path} required={required} maxLength={8192} rows={3} defaultValue={objectValue(data, path) ?? ''} />
        : type === 'category' ? <select name={path} required={required} defaultValue={objectValue(data, path) ?? ''}>
          <option value="">Selecione</option>{objectCategories.map((category) => <option key={category}>{category}</option>)}
        </select>
        : <input name={path} type={type} step={type === 'number' ? 'any' : undefined} required={required}
          min={path === 'weight' ? 0 : undefined}
          pattern={type === 'text' && required ? '.*\\S.*' : undefined} maxLength={type === 'text' ? 8192 : undefined} defaultValue={objectValue(data, path) ?? ''} />}
    </label>)}
  </fieldset>)}</>;
}

export function ObjectValues({ data: initial }) {
  const data = readObject(initial);
  return <div className="object-details">{objectGroups.map(([legend, fields]) => <div key={legend}>
    <h3>{legend}</h3><dl className="object-values">{fields.map(([path, label]) => <div key={path}><dt>{label}</dt>
      <dd>{objectValue(data, path) === '' ? 'Não informado' : objectValue(data, path) ?? 'Não informado'}</dd></div>)}</dl>
  </div>)}</div>;
}
