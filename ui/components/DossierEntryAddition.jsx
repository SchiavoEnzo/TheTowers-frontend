import React from 'react';
import DossierAddition from './DossierAddition.jsx';
import AbilityFields from './AbilityFields.jsx';
import AbilityValues from './AbilityValues.jsx';
import { abilityFromForm, dossierAbility } from './ability.js';
import ObjectFields, { ObjectValues } from './ObjectFields.jsx';
import { objectFromForm, inventoryEntry } from './object.js';
import { RitualRecordFields, RitualValues } from './RitualFields.jsx';
import { ritualRecordFromForm, dossierRitual } from './ritual.js';

const entries = {
  abilities: {
    category: 'ability', label: 'habilidade', originLabel: 'Origem da habilidade', createLabel: 'Criar uma nova habilidade',
    Fields: AbilityFields, fromForm: abilityFromForm, toEntry: dossierAbility,
    preview: (data) => <AbilityValues data={data} />,
  },
  inventory: {
    category: 'object', label: 'objeto', originLabel: 'Origem do objeto', createLabel: 'Criar um novo objeto',
    Fields: ObjectFields, fromForm: objectFromForm, toEntry: inventoryEntry,
    preview: (data) => <ObjectValues data={data} />,
  },
  rituals: {
    category: 'ritual', label: 'ritual', originLabel: 'Origem do ritual', createLabel: 'Criar um novo ritual',
    Fields: RitualRecordFields, fromForm: ritualRecordFromForm, toEntry: dossierRitual,
    preview: (data) => <><p>{data.desc}</p><RitualValues entry={data} /></>,
  },
};

export default function DossierEntryAddition({ tab, busy, onCancel, onAdd }) {
  const { fromForm, toEntry, ...options } = entries[tab];
  const needsObjectFields = (record) => tab === 'inventory' && record &&
    (record.data.category === undefined || record.data.weight === undefined);
  return <DossierAddition {...options} busy={busy} onCancel={onCancel}
    extraFields={(disabled, record) => needsObjectFields(record) && <ObjectFields initial={record.data} disabled={disabled} />}
    onCreate={(form) => onAdd(toEntry(fromForm(form)))}
    onImport={(record, form) => onAdd(toEntry(needsObjectFields(record) ? fromForm(form) : record.data, record.source))} />;
}
