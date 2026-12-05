import React from 'react';

export default function MoneyTypeFields({ initial = {}, disabled = false }) {
  return <>
    <label>Nome<input name="name" required pattern=".*\S.*" maxLength={8192} disabled={disabled} defaultValue={initial.name || ''} /></label>
    <label>Descrição<textarea name="desc" maxLength={8192} rows={4} disabled={disabled} defaultValue={initial.desc || ''} /></label>
  </>;
}
