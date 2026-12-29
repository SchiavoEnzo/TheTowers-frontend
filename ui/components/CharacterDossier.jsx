import Button from './Button.jsx';
import React, { useState } from 'react';
import Icon from './Icon.jsx';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import {
  attributes, naturals, resources, derivedResources, existenceLimit, calculatedMaximum, armorReductionLabel,
  skills, skillLabels, tabs, readDossier, withDossier, rollDice, rollAttribute,
} from './character.js';
import RitualFields, { RitualValues } from './RitualFields';
import { ritualFromForm } from './ritual.js';
import ObjectFields, { ObjectValues } from './ObjectFields';
import { inventoryEntryFromForm, inventoryLoad, rankCategory } from './object.js';
import LinkedObjects, { useLinkedObjects } from './LinkedObjects';
import CharacterMoney from './CharacterMoney';
import { withMoneyBalance } from './money.js';
import ClassProgression from './ClassProgression.jsx';
import { progressionChanges, progressionClass, withProgressionClass } from './progression.js';
import PromoneProgression from './PromoneProgression.jsx';
import DossierEntryAddition from './DossierEntryAddition.jsx';
import AbilityFields from './AbilityFields.jsx';
import AbilityValues from './AbilityValues.jsx';
import { abilityFromForm, dossierAbility } from './ability.js';
import EditConflict from './EditConflict.jsx';
import UnsavedChanges, { useUnsavedChanges } from './UnsavedChanges.jsx';

function Field({ label, value, onChange, type = 'text', min, max, step, required = false, disabled = false, readOnly = false }) {
  return <label className="dossier-field"><span>{label}</span><input type={type} value={value ?? ''}
    form="dossier-customization" disabled={disabled} min={min} max={max} step={step} required={required} readOnly={readOnly}
    maxLength={type === 'text' ? 8192 : undefined}
    onChange={onChange && ((event) => onChange(type === 'number' ? (event.target.value === '' ? '' : Number(event.target.value)) : event.target.value))} /></label>;
}

function Resource({ label, annotation, value, max, color, onChange, disabled, icon }) {
  return <div className={'dossier-resource ' + color}>
    <span><Icon name={icon} size="auxiliary" />{label}{annotation && <> {annotation}</>}</span>
    <div className="resource-controls" style={{ '--fill': `${max > 0 ? Math.max(0, Math.min(100, value / max * 100)) : 0}%` }}>
      <Button type="button" aria-label={`Zerar ${label}`} disabled={disabled || value === 0} onClick={() => onChange(0)}>«</Button>
      <Button type="button" aria-label={`Diminuir ${label}`} disabled={disabled} onClick={() => onChange(value - 1)}>−</Button>
      <strong>{value} <span>/ {max}</span></strong>
      <Button type="button" aria-label={`Aumentar ${label}`} disabled={disabled || value >= max} onClick={() => onChange(Math.min(value + 1, max))}>+</Button>
      <Button type="button" aria-label={`Restaurar ${label}`} disabled={disabled || value === max} onClick={() => onChange(max)}>»</Button>
    </div>
  </div>;
}

const formatLoad = new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 14 });

function InventoryCapacity({ rank, space, entries, linkedItems, editing, busy, onChange }) {
  const { weight, remaining, incomplete } = inventoryLoad(space, entries, linkedItems);
  return <div className="dossier-inventory-capacity">
    <dl>
      <div><dt>Categoria da patente</dt><dd>{rankCategory(rank) ?? 'Indisponível'}</dd></div>
      <div><dt>{incomplete ? 'Peso conhecido' : 'Peso total'}</dt><dd>{formatLoad.format(weight)}</dd></div>
      <div><dt>Espaço disponível</dt><dd>{remaining === null ? 'Não informado'
        : remaining < 0 ? '0' : incomplete ? 'Indeterminado' : formatLoad.format(remaining)}</dd></div>
      {!editing && <div><dt>Espaço</dt><dd>{Number.isFinite(space) ? formatLoad.format(space) : 'Não informado'}</dd></div>}
    </dl>
    {editing && <Field label="Espaço" value={space} type="number" min={0} step="any" disabled={busy} onChange={onChange} />}
    {remaining < 0 && <p role="status" className="dossier-message error">
      O peso excede o espaço em {incomplete ? 'pelo menos ' : ''}{formatLoad.format(-remaining)}.
    </p>}
    {incomplete && <p className="dossier-hint">Há objetos sem peso informado ou com dados indisponíveis.</p>}
  </div>;
}

function EntryForm({ tab, onAdd, onCancel, busy, editing, initial = {}, updating = false, progressionCatalog }) {
  const [error, setError] = useState('');
  const template = initial.progression && progressionCatalog?.abilities.find(({ id }) => id === initial.progression.templateId);
  const ability = tab === 'abilities' && { ...initial, desc: initial.description,
    extras: { ...initial.extras, rules: initial.extras?.rules ?? template?.rules } };
  return <form className="dossier-entry-form" onSubmit={(event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      setError('');
      if (ability) { onAdd(dossierAbility(abilityFromForm(form, ability))); return; }
      if (tab === 'inventory') { onAdd(inventoryEntryFromForm(form, initial)); return; }
      onAdd({ ...initial, name: form.get('name').trim(), description: form.get('description').trim(),
        ...(tab === 'rituals' ? ritualFromForm(form) : {}),
        ...(tab === 'attacks' ? { damage: form.get('damage').trim(), bonus: Number(form.get('bonus')) } : {}) });
    } catch (failure) { setError(failure.message); }
  }}>
    {ability ? <AbilityFields initial={ability} disabled={busy} autoFocus /> : <>
      {tab !== 'inventory' && <label>Nome<input name="name" required pattern=".*\S.*" maxLength={8192} defaultValue={initial.name || ''} /></label>}
      {tab === 'attacks' && <div className="dossier-inline-fields"><label>Dano (ex.: 2d6+3)<input name="damage" maxLength={60} /></label>
        <label>Bônus de ataque<input name="bonus" type="number" required defaultValue={0} /></label></div>}
      {tab === 'rituals' && <RitualFields initial={initial} disabled={busy} />}
      {tab === 'inventory' ? <><p>Os campos com * são obrigatórios.</p><ObjectFields initial={initial} disabled={busy} /></>
        : <label>Descrição<textarea name="description" maxLength={8192} rows={4} defaultValue={initial.description || ''} /></label>}
    </>}
    {error && <p role="alert">{error}</p>}
    <div className="dossier-actions"><Button disabled={busy}>{updating ? 'Aplicar alterações' : editing ? 'Adicionar' : 'Salvar'}</Button><Button type="button" className="secondary" disabled={busy} onClick={onCancel}>Cancelar</Button></div>
  </form>;
}

export default function CharacterDossier({ record, kind, canEdit }) {
  const navigate = useNavigate();
  const [savedData, setData] = useState(record.data);
  const [savedRevision, setRevision] = useState(record.revision ?? 0);
  const [conflict, setConflict] = useState(null);
  const [draft, setDraft] = useState(null);
  const editing = draft !== null;
  const data = draft?.data ?? savedData;
  const [tab, setTab] = useState('attacks');
  const [adding, setAdding] = useState(false);
  const [entryIndex, setEntryIndex] = useState(null);
  const [moneyFormOpen, setMoneyFormOpen] = useState(false);
  const [promoneBets, setPromoneBets] = useState([]);
  const [working, setBusy] = useState(false);
  const busy = working || !!conflict;
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [expression, setExpression] = useState('1d20');
  const [result, setResult] = useState(null);
  const guard = useUnsavedChanges(editing || adding || moneyFormOpen || !!conflict);
  const sheet = draft?.sheet ?? readDossier(data);
  const linkedIds = data.habilities['atained-objects'] || [];
  const linkedItems = useLinkedObjects(tab === 'inventory' ? linkedIds : []);
  const identity = data.caractheristics;
  const enforceRules = record.characterRulesExempt !== true;
  const progression = editing && progressionChanges(data.atributes.level, sheet.nex, savedData.atributes.level, readDossier(savedData).nex);
  async function removeCharacter() {
    if (!window.confirm(`Excluir permanentemente “${identity.name}”?`)) return;
    setDeleting(true);
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api(`${kind}/${encodeURIComponent(record._id)}`, 'DELETE', undefined, { revision: savedRevision });
      guard.allowNavigation();
      navigate('/arquivo/' + kind, { replace: true });
    } catch (failure) {
      if (failure instanceof Response) navigate('/');
      else setError(failure.message);
    } finally {
      setDeleting(false);
      setBusy(false);
    }
  }
  async function save(next) {
    setBusy(true); setError(''); setNotice('');
    try {
      const saved = await api(`${kind}/${encodeURIComponent(record._id)}`, 'PUT', next, { revision: savedRevision });
      setData(saved.data); setRevision(saved.revision); setConflict(null); setDraft(null); setAdding(false); setMoneyFormOpen(false); setPromoneBets([]); setNotice('Dossiê salvo.');
    } catch (failure) {
      if (failure.status === 412) setConflict({ base: savedData, local: next });
      // Immediate resource/inventory actions also become recoverable drafts on failure.
      if (!editing) setDraft({ data: next, sheet: readDossier(next), pendingMoney: [] });
      setError(failure instanceof Response ? 'Sua sessão expirou. Entre novamente para salvar.' : failure.message);
    } finally { setBusy(false); }
  }
  function saveSheet(next) {
    if (editing) {
      setDraft((previous) => ({ ...previous, sheet: next }));
      setAdding(false);
    } else {
      save(withDossier(data, next));
    }
  }
  function saveEntry(entry) {
    const entries = sheet[tab];
    const next = { ...sheet, [tab]: entryIndex === null ? [...entries, entry]
      : entries.map((previous, index) => index === entryIndex ? entry : previous) };
    if (tab === 'abilities' && entry.progression) {
      const { classId, templateId, nex } = entry.progression;
      const { name, description, extras, specialties } = entry;
      next.abilityOverrides = { ...sheet.abilityOverrides, [`${classId}:${templateId}:${nex}`]: { name, description, extras, specialties } };
    }
    saveSheet(next);
  }
  function changeData(group, key, value) {
    setDraft((previous) => ({ ...previous, data: { ...previous.data,
      [group]: { ...previous.data[group], [key]: value } } }));
  }
  function changeSheet(key, value) {
    setDraft((previous) => ({ ...previous, sheet: { ...previous.sheet, [key]: value } }));
  }
  function changeResource(key, part, value) {
    changeSheet('resources', { ...sheet.resources, [key]: { ...sheet.resources[key], [part]: value } });
  }
  function changeLinkedObjects(ids) {
    const next = { ...data, habilities: { ...data.habilities, 'atained-objects': ids } };
    if (editing) setDraft((previous) => ({ ...previous, data: next }));
    else save(next);
  }
  async function changeMoney(change) {
    setError(''); setNotice('');
    try {
      if (editing) {
        const next = withMoneyBalance(data, change);
        const { id, creation, preview } = change;
        const pending = draft.pendingMoney.filter((entry) => !change.remove || entry.id !== id);
        if (creation) pending.push({ id, creation, preview });
        setDraft((previous) => ({ ...previous, data: next, pendingMoney: pending }));
      } else {
        setBusy(true);
        const body = { character: record._id, kind, ...(change.remove ? {} : { amount: change.amount }) };
        if (change.creation) body.creation = change.creation;
        const saved = await api(`money/${encodeURIComponent(change.id)}/balance`, change.remove ? 'DELETE' : 'PUT', body, { revision: savedRevision });
        setData(saved.data); setRevision(saved.revision); setNotice('Dinheiro do personagem salvo.');
      }
      return true;
    } catch (failure) {
      if (failure.status === 412) {
        const next = withMoneyBalance(data, change);
        const pendingMoney = change.creation ? [{ id: change.id, creation: change.creation, preview: change.preview }] : [];
        setDraft({ data: next, sheet: readDossier(next), pendingMoney });
        setConflict({ base: savedData, local: next });
      }
      setError(failure instanceof Response ? 'Sua sessão expirou. Entre novamente para salvar.' : failure.message);
      return false;
    } finally { setBusy(false); }
  }
  async function cancelEditing() {
    if (conflict) {
      if (!window.confirm('Descartar este rascunho e carregar a versão salva?')) return;
      try {
        const latest = await api(`${kind}/${encodeURIComponent(record._id)}`);
        setData(latest.data); setRevision(latest.revision ?? 0);
      } catch { setError('Não foi possível carregar a versão salva. Seu rascunho foi preservado.'); return; }
    }
    setConflict(null);
    setDraft(null); setAdding(false); setMoneyFormOpen(false); setPromoneBets([]); setError(''); setNotice('');
  }
  function submitCustomization(event) {
    event.preventDefault();
    if (!editing || busy || adding || moneyFormOpen) return;
    const next = withDossier(data, sheet);
    if (draft.pendingMoney.length) next.moneyCreations = draft.pendingMoney.map(({ id, creation }) => ({ id, creation }));
    if (promoneBets.length) next.promoneBets = promoneBets.filter((bet) => bet.nex <= sheet.nex);
    for (const key of ['origin', 'personality', 'history', 'wishes']) {
      if (!next.caractheristics[key]?.trim()) delete next.caractheristics[key];
    }
    for (const key of ['class', 'species', 'rank', 'element', 'size']) {
      if (!next[key]?.trim()) delete next[key];
    }
    for (const key of ['pary', 'dodge']) {
      if (next.atributes[key] === '') delete next.atributes[key];
    }
    if (next.vd === '') delete next.vd;
    if (next.space === '') delete next.space;
    save(next);
  }
  function selectTab(next) {
    if (next === tab) return;
    if ((adding || moneyFormOpen) && !window.confirm('Há uma entrada em edição. Descartar essa entrada e trocar de aba?')) return;
    setTab(next); setAdding(false); setMoneyFormOpen(false);
  }
  function roll(label, dice = '1d20', bonus = 0, attribute) {
    try {
      const rolled = attribute === undefined ? rollDice(dice) : rollAttribute(attribute);
      setResult({ label, ...rolled, bonus: rolled.bonus + bonus, total: rolled.total + bonus });
      setError('');
    } catch (failure) { setError(failure.message); }
  }
  return <article className="character-dossier" aria-label={`Dossiê de ${identity.name}`}>
    <UnsavedChanges blocker={guard.blocker} />
    {conflict && <EditConflict path={`${kind}/${encodeURIComponent(record._id)}`} {...conflict} onResolve={(latest, merged) => {
      const { promoneBets: recoveredBets, moneyCreations: recoveredCoins, ...recovered } = merged;
      const pendingMoney = (draft?.pendingMoney ?? recoveredCoins ?? [])
        .filter(({ id }) => recovered.habilities.money.includes(id));
      setData(latest.data); setRevision(latest.revision ?? 0);
      setDraft({ data: recovered, sheet: readDossier(recovered), pendingMoney });
      if (recoveredBets) setPromoneBets(recoveredBets);
      setConflict(null); setAdding(false); setMoneyFormOpen(false); setError('');
      setNotice('Alterações reunidas. Revise a ficha e clique em Salvar.');
    }} />}
    <div className="dossier-toolbar"><Link to={'/arquivo/' + kind}>← Arquivo de {kind === 'agents' ? 'agentes' : 'ameaças'}</Link>
      <div className="dossier-actions"><Link to="/arquivo/campaigns">Campanhas ↗</Link>
        {canEdit && <div className="dossier-customization-actions">
          {!editing && <Button type="button" className="secondary" disabled={busy || adding || moneyFormOpen} onClick={removeCharacter}>
            {deleting ? 'Excluindo…' : 'Excluir personagem'}
          </Button>}
          <Button type="button" disabled={busy} aria-pressed={editing} onClick={() => {
            if (editing) { cancelEditing(); return; }
            setDraft({ data: structuredClone(savedData), sheet: readDossier(savedData), pendingMoney: [] });
            setAdding(false); setMoneyFormOpen(false); setPromoneBets([]); setNotice(''); setError('');
          }}>Personalização</Button>
          {editing && <><Button type="submit" form="dossier-customization" className="dossier-save" disabled={busy || adding || moneyFormOpen}>{working ? 'Salvando…' : 'Salvar'}</Button>
            <Button type="button" className="secondary" disabled={working} onClick={cancelEditing}>Cancelar</Button></>}
        </div>}</div></div>
    {editing && <form id="dossier-customization" onSubmit={submitCustomization} /> }
    <div className="dossier-identity"><div className="dossier-avatar" aria-hidden="true">{identity.name.slice(0, 1)}</div>
      <div>{editing ? <Field label="Personagem" value={identity.name} required disabled={busy} onChange={(value) => changeData('caractheristics', 'name', value)} />
        : <><small>Personagem</small><h1>{identity.name}</h1></>}</div>
      <dl>{[['player-name', 'Jogador'], ['origin', 'Origem'], ['age', 'Idade'], ['formation', 'Formação'],
        ...(kind === 'threats' ? [['species', 'Espécie'], ['element', 'Elemento'], ['vd', 'VD'], ['size', 'Tamanho']]
          : [['class', 'Classe'], ['rank', 'Patente']])].map(([key, label]) => {
          const isIdentity = ['player-name', 'origin', 'age', 'formation'].includes(key);
          const value = isIdentity ? identity[key] : data[key];
          return <div key={key}><dt>{label}</dt><dd>{editing && key === 'class' && record.progressionCatalog
            ? <>
              <label className="dossier-field"><span>Classe</span><select form="dossier-customization" disabled={busy}
                value={progressionClass(data, record.progressionCatalog) ?? 'custom'} onChange={(event) => {
                  const classId = event.target.value;
                  setDraft((previous) => withProgressionClass(previous, classId, record.progressionCatalog));
                }}>
                {record.progressionCatalog.classes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                <option value="custom">Classe personalizada</option>
              </select></label>
              {!progressionClass(data, record.progressionCatalog) && <Field label="Nome da classe" value={value} required disabled={busy}
                onChange={(value) => setDraft((previous) => ({ ...previous, data: { ...previous.data, class: value } }))} />}
            </>
            : editing
            ? <Field label={label} value={value} type={key === 'vd' ? 'number' : 'text'} min={key === 'vd' ? 0 : undefined}
              required={['player-name', 'age', 'formation'].includes(key)} disabled={busy} onChange={(value) => {
                if (isIdentity) changeData('caractheristics', key, value);
                else setDraft((previous) => ({ ...previous, data: { ...previous.data, [key]: value } }));
              }} />
            : value == null || value === '' ? 'Não informado' : value}</dd></div>;
        })}</dl></div>
    {error && <p role="alert" className="dossier-message error">{error}</p>}
    <p role="status" className="dossier-message">{notice}</p>
    {!canEdit && <p className="dossier-hint">Ficha compartilhada · somente leitura.</p>}
    {editing && <p className="dossier-hint" role="status">Edite os campos na própria ficha e clique em Salvar para aplicar as alterações.</p>}
    <div className={'dossier-layout' + (editing ? ' is-editing' : '')}>
        <aside className="dossier-summary" aria-label="Atributos e recursos">
          <h2 className="sigil-heading">Habilidades do personagem</h2>
          <div className="attribute-orbit" role="group" aria-label="Cinco habilidades principais e três naturais">
            <img className="attribute-sigil" src="/images/character-circle.png" alt="" width="1254" height="1254" />
            {[[attributes, 'main', 'Principal'], [naturals, 'naturals', 'Natural']].flatMap(([entries, group, category]) =>
              entries.map(([key, label, abbr], index) => editing
                ? <div className={`sigil-node sigil-${group}-${index}`} key={key}>
                  <Field label={label} type="number" required value={data.habilities[group][key]} disabled={busy}
                    min={['inteligence', 'wisdom'].includes(key) ? 0 : undefined} step={1}
                    max={enforceRules && key === 'existance' ? existenceLimit : undefined}
                    onChange={(value) => setDraft((previous) => ({ ...previous, data: { ...previous.data,
                      habilities: { ...previous.data.habilities, [group]: { ...previous.data.habilities[group], [key]: value } } } }))} />
                  <b>{abbr}</b></div>
                : <Button type="button" className={`sigil-node sigil-${group}-${index}`}
                  key={key} title={`${label} · ${category}`} aria-label={`${data.habilities[group][key]} ${label} ${abbr} · ${category}. ${group === 'main' ? `Rolar ${Math.max(1, data.habilities[group][key])}d20 e usar o maior resultado` : `Rolar 1d20 com bônus ${data.habilities[group][key]}`}`}
                  onClick={() => group === 'main' ? roll(label, '1d20', 0, data.habilities[group][key]) : roll(label, '1d20', data.habilities[group][key])}>
                  <strong aria-hidden="true">{data.habilities[group][key]}</strong>{" "}<span>{label}</span>{" "}<b aria-hidden="true">{abbr}</b>
                </Button>))}
          </div>
          <p className="sigil-caption"><span>Externas · Principais</span><span>Internas · Naturais</span></p>
          <div className="dossier-attribute-key" aria-label="Legenda dos atributos">{[...attributes, ...naturals].map(([key, label, abbr]) => <span key={key} title={label}><Icon name={key} size="auxiliary" /><span>{label}</span><b>{abbr}</b></span>)}</div>
          <p className="dossier-hint">Atributos principais: um d20 por ponto, usando o maior resultado (mínimo de um dado). Naturais e perícias mantêm 1d20 + bônus.</p>
          <div className="dossier-metrics">{[['level', 'Nível', data.atributes.level], ['nex', 'NEX', sheet.nex], ['perTurn', 'PD / turno', sheet.perTurn], ['movement', 'Deslocamento', sheet.movement]].map(([key, label, value]) =>
            <div key={key}>{editing ? <Field label={label} value={value} type={key === 'movement' ? 'text' : 'number'} required={key !== 'movement'}
              min={key === 'nex' ? 0 : key === 'level' ? 1 : undefined} max={key === 'nex' ? 100 : undefined}
              step={key === 'nex' ? 5 : 1} disabled={busy}
              onChange={(value) => key === 'level' ? changeData('atributes', key, value) : changeSheet(key, value)} />
              : <><strong>{key === 'nex' ? value + '%' : value || (value === 0 ? 0 : '—')}</strong><span>{label}</span></>}</div>)}</div>
          {editing && <p className="dossier-hint">Por nível: +2 PV e +1 Defesa. Por 5% de NEX: +4 PV e +3 Sanidade. Reduzir esses valores reverte os ganhos; a Armadura acompanha a Defesa.</p>}
          {progression && Object.values(progression).some((delta) => delta !== 0) && <p className="dossier-hint" role="status">
            Ao salvar: {Object.entries({ life: 'PV', defense: 'Defesa', sanity: 'Sanidade', armor: 'Armadura' }).map(([key, label]) =>
              `${progression[key] >= 0 ? '+' : ''}${progression[key].toLocaleString('pt-BR')} ${label}`).join(' · ')}.
            {kind === 'agents' && ' Confira as escolhas na aba Habilidades.'}
          </p>}
          <div className="dossier-resource-list" aria-label="Recursos atuais e máximos">
            {resources.map(([key, label, color]) => {
              const { current, maximum } = sheet.resources[key];
              const annotation = key === 'shield' ? armorReductionLabel(current) : null;
              if (!editing) return <Resource key={key} icon={key} label={label} annotation={annotation} value={current} max={maximum} color={color} disabled={!canEdit || busy}
                onChange={(value) => saveSheet({ ...sheet, resources: { ...sheet.resources, [key]: { maximum, current: value } } })} />;
              const base = enforceRules ? derivedResources[key]?.[0] : undefined;
              return <div key={key} className={'dossier-resource ' + color}>
                <span>{label}{annotation && <> {annotation}</>}</span><div className="resource-editor-row">
                  <Field label={`${label} · Atual`} type="number" step="any" required value={current} disabled={busy}
                    onChange={(value) => changeResource(key, 'current', value)} />
                  <Field label={`${label} · Máximo`} type="number" step="any" required disabled={busy} readOnly={Boolean(base)}
                    value={base ? calculatedMaximum(key, sheet.resources[base].maximum) : maximum}
                    onChange={base ? undefined : (value) => changeResource(key, 'maximum', value)} />
                </div>
              </div>;
            })}
            {editing && enforceRules && <p className="dossier-hint">Os máximos da Armadura e da Determinação são calculados pela Defesa e pela Sanidade.</p>}
          </div>
          <PromoneProgression data={data} previous={savedData} nex={sheet.nex} editing={editing} busy={busy}
            bets={promoneBets} onBetsChange={setPromoneBets} onAffinityChange={(affinity) => {
              setDraft((previous) => ({ ...previous, data: { ...previous.data,
                habilities: { ...previous.data.habilities, 'super-ability-affinity': affinity || undefined } } }));
            }} />
          <div className="dossier-defenses">{[['pary', 'Bloqueio'], ['dodge', 'Esquiva']].map(([key, label]) =>
            <div key={key}>{editing ? <Field label={label} type="number" value={data.atributes[key]} disabled={busy} onChange={(value) => changeData('atributes', key, value)} />
              : <><strong>{data.atributes[key] ?? '—'}</strong><span>{label}</span></>}</div>)}</div>
          <dl className="dossier-notes">{[['protection', 'Proteção'], ['resistances', 'Resistências'], ['proficiencies', 'Proficiências']].map(([key, label]) =>
            <div key={key}><dt>{label}</dt><dd>{editing ? <Field label={label} value={sheet[key]} disabled={busy} onChange={(value) => changeSheet(key, value)} />
              : sheet[key] === '' || sheet[key] == null ? '—' : sheet[key]}</dd></div>)}</dl>
        </aside>
        <section className="dossier-skills" aria-labelledby="skills-title"><h2 id="skills-title">Perícias</h2>
          <table><thead><tr><th scope="col">Perícia</th><th scope="col">Bônus</th><th scope="col">Treino</th><th scope="col">Outros</th></tr></thead>
            <tbody>{skills.map(([key, label]) => {
              const { training, other } = sheet.skills[key];
              return <tr key={key} className={training >= 15 ? 'skill-expert' : training >= 5 ? 'skill-trained' : ''}>
                <th scope="row"><Button type="button" onClick={() => roll(label, '1d20', Number(training) + Number(other))} aria-label={`Rolar ${label}: 1d20 com bônus ${Number(training) + Number(other)}`}><Icon name="dice" size="auxiliary" /> {label}</Button></th>
                <td>{Number(training) + Number(other)}</td>{['training', 'other'].map((part) => <td key={part}>{editing
                  ? <Field label={`${label} · ${part === 'training' ? 'Treino' : 'Outros'}`} type="number" required value={sheet.skills[key][part]} disabled={busy}
                    onChange={(value) => changeSheet('skills', { ...sheet.skills, [key]: { ...sheet.skills[key], [part]: value } })} />
                  : sheet.skills[key][part]}</td>)}</tr>;
            })}</tbody></table>
          <p className="dossier-hint">Clique em uma perícia para rolar 1d20 + bônus. Os bônus seguem os valores registrados na ficha.</p>
        </section>
        <section className="dossier-content" aria-label="Detalhes do personagem">
          <div className="dossier-tabs" role="tablist" aria-label="Seções do dossiê">{tabs.map(([key, label]) =>
            <Button key={key} id={'tab-' + key} type="button" role="tab" aria-selected={tab === key} aria-controls="dossier-tab-panel" tabIndex={tab === key ? 0 : -1}
              onKeyDown={(event) => {
                const index = tabs.findIndex(([value]) => value === tab);
                const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
                  : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
                    : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
                if (next !== null) {
                  event.preventDefault(); selectTab(tabs[next][0]);
                  event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[next].focus();
                }
              }}
              onClick={() => selectTab(key)}><Icon name={key} size="auxiliary" />{label}</Button>)}</div>
          <form className="dossier-dice" onSubmit={(event) => { event.preventDefault(); roll(expression, expression); }}>
            <label htmlFor="dice-expression">Rolar dados</label><div><input id="dice-expression" value={expression} maxLength={30} onChange={(event) => setExpression(event.target.value)} required placeholder="2d6+3" />
              <Button aria-label="Rolar dados" title="Rolar dados">◇</Button></div></form>
          <div className="dossier-roll" aria-live="polite">{result ? <><span>{result.label}</span><strong>{result.total}</strong><small>Dados: {result.dice.join(', ')} · {result.selection === 'highest' ? 'maior resultado' : `bônus: ${result.bonus}`}</small></> : <span>Seu próximo teste começa aqui.</span>}</div>
          <p className="dossier-hint">Rolagens locais, sem registro na campanha. Use a mesa para registrar testes.</p>
          <div role="tabpanel" id="dossier-tab-panel" aria-labelledby={'tab-' + tab}>
            {tab === 'description' ? <div className="dossier-description">
              <div>
                {Object.entries({ age: 'Idade', formation: 'Formação', wishes: 'Desejos', personality: 'Personalidade', history: 'História' }).map(([key, label]) => <div key={key}><h3>{label}</h3>{editing && !['age', 'formation'].includes(key)
                  ? <textarea aria-label={label} form="dossier-customization" disabled={busy} maxLength={8192} rows={5} value={identity[key] || ''}
                    onChange={(event) => changeData('caractheristics', key, event.target.value)} />
                  : <p>{identity[key] || 'Ainda não informado.'}</p>}</div>)}
              </div>
            </div> : <>
              {tab === 'abilities' && kind === 'agents' && <ClassProgression data={data} sheet={sheet}
                catalog={record.progressionCatalog} editing={editing} busy={busy}
                onChange={(selection) => changeSheet('classProgression', selection)} />}
              <div className="dossier-section-heading"><h2>{tabs.find(([key]) => key === tab)[1]}</h2>{canEdit && !adding && <Button type="button" disabled={busy || moneyFormOpen} onClick={() => { setEntryIndex(null); setAdding(true); }}>
                + {{ attacks: 'Novo ataque', abilities: 'Nova habilidade', rituals: 'Novo ritual', inventory: 'Novo objeto' }[tab]}</Button>}</div>
              {tab === 'inventory' && <InventoryCapacity rank={data.rank} space={data.space}
                entries={sheet.inventory} linkedItems={linkedItems} editing={editing} busy={busy}
                onChange={(space) => setDraft((previous) => ({ ...previous, data: { ...previous.data, space } }))} />}
              {adding && (tab !== 'attacks' && entryIndex === null
                ? <DossierEntryAddition tab={tab} busy={busy} onCancel={() => setAdding(false)} onAdd={saveEntry} />
                : <EntryForm key={tab + ':' + entryIndex} tab={tab} busy={busy} editing={editing}
                  initial={entryIndex === null ? undefined : sheet[tab][entryIndex]} updating={entryIndex !== null}
                  progressionCatalog={record.progressionCatalog}
                  onCancel={() => setAdding(false)} onAdd={saveEntry} />)}
              {!sheet[tab].length && !adding && <div className="dossier-empty"><Icon name={tab} size="heading" /><h3>{{ attacks: 'Você ainda não possui ataques', abilities: 'Nenhuma habilidade cadastrada', rituals: 'Nenhum ritual cadastrado', inventory: 'Inventário vazio' }[tab]}</h3><p>Os registros do personagem aparecerão aqui.</p></div>}
              <div className="dossier-entries">{sheet[tab].map((entry, index) => <div className="dossier-entry" key={index}><h3>{entry.name}</h3>
                {tab === 'attacks' && <p className="attack-values">Bônus {entry.bonus >= 0 ? '+' : ''}{entry.bonus} · Dano {entry.damage || 'Não informado'}</p>}
                {tab === 'rituals' && <RitualValues entry={entry} />}
                {tab === 'inventory' ? <ObjectValues data={entry} />
                  : tab === 'abilities' && entry.category === 'ability' ? <AbilityValues data={{ ...entry, desc: entry.description }} />
                    : <p>{entry.description}</p>}
                {tab === 'abilities' && Array.isArray(entry.specialties) && <p>
                  <strong>Especialidades </strong>{entry.specialties.map((key) => skillLabels[key]).filter((label) => typeof label === 'string').join(', ')}
                </p>}
                <div className="dossier-actions">{tab === 'attacks' && <><Button type="button" onClick={() => roll(entry.name, '1d20', entry.bonus)}>Rolar ataque</Button>
                  {entry.damage && <Button type="button" className="secondary" onClick={() => roll('Dano · ' + entry.name, entry.damage)}>Rolar dano</Button>}</>}
                  {canEdit && ['abilities', 'rituals', 'inventory'].includes(tab) && <Button type="button" className="secondary" disabled={busy || adding || moneyFormOpen} onClick={() => {
                    setEntryIndex(index); setAdding(true);
                  }}>{{ abilities: 'Editar habilidade', rituals: 'Editar ritual', inventory: 'Editar objeto' }[tab]}</Button>}
                  {canEdit && !(tab === 'abilities' && entry.progression) && <Button type="button" className="secondary" disabled={busy || adding || moneyFormOpen} onClick={() => {
                    if (window.confirm(`Remover “${entry.name}” do dossiê?`)) saveSheet({ ...sheet, [tab]: sheet[tab].filter((_, position) => position !== index) });
                  }}>{tab === 'inventory' ? 'Excluir objeto' : 'Remover'}</Button>}</div></div>)}</div>
              {tab === 'inventory' && <LinkedObjects ids={linkedIds} linkedItems={linkedItems} canEdit={canEdit}
                busy={busy || adding || moneyFormOpen} onChange={changeLinkedObjects} />}
              {tab === 'inventory' && <CharacterMoney key={editing ? 'draft' : 'saved'} ids={data.habilities.money || []}
                balances={data.habilities['money-balances'] || {}} pending={draft?.pendingMoney ?? []} canEdit={canEdit} busy={busy || adding}
                onChange={changeMoney} onFormStateChange={setMoneyFormOpen} />}
            </>}
          </div>
        </section>
      </div>
  </article>;
}
