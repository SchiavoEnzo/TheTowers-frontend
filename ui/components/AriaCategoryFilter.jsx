import { useEffect, useRef } from 'react';
import { kindNames } from './aria.js';

const categories = Object.entries(kindNames);
export default function AriaCategoryFilter({ selected, onChange, disabled }) {
  const all = selected.length === categories.length, partial = selected.length > 0 && !all;
  const selectAll = useRef(null);
  useEffect(() => { selectAll.current.indeterminate = partial; }, [partial]);
  return <fieldset className="aria-category-filter" disabled={disabled}>
    <legend>Categorias de entidade</legend>
    <label><input ref={selectAll} type="checkbox" checked={all}
      onChange={(event) => onChange(event.target.checked ? categories.map(([key]) => key) : [])} />Todos</label>
    <div className="aria-category-options">{categories.map(([key, label]) => <label key={key}>
      <input type="checkbox" checked={selected.includes(key)} onChange={(event) => onChange(event.target.checked
        ? [...selected, key] : selected.filter((value) => value !== key))} />{label}
    </label>)}</div>
  </fieldset>;
}
