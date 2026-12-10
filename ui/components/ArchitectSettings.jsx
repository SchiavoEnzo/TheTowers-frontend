import React, { useState } from 'react';
import { modeNames } from './architect.js';

export function RequestKey() {
  const [key] = useState(() => crypto.randomUUID());
  return <input type="hidden" name="requestId" value={key} />;
}
export default function ArchitectSettings({ settings = {} }) {
  const [mode, setMode] = useState(settings.mode || 'solo');
  return <>
    <label>Modalidade<select name="mode" value={mode} onChange={(e) => setMode(e.target.value)}>
      {Object.entries(modeNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </select></label>
    <label>Vagas de jogadores<input type="number" name="maxPlayers" min={1} max={7} disabled={mode === 'solo'}
      defaultValue={settings.maxPlayers > 1 ? settings.maxPlayers : 7} required /></label>
    <label>Prazo da rodada em minutos<input type="number" name="roundMinutes" min={1} max={10080}
      defaultValue={(settings.roundSeconds ?? 86400) / 60} required /></label>
    <label>Jogadores ausentes<select name="absentPolicy" defaultValue={settings.absentPolicy || 'wait'}>
      <option value="wait">Aguardar todas as ações</option><option value="skip">Prosseguir sem os ausentes após o prazo</option>
    </select></label>
    <label>Ambientação<textarea name="setting" required maxLength={2000} rows={3} defaultValue={settings.setting || ''} /></label>
    <label>Estilo narrativo<input name="style" maxLength={500} required defaultValue={settings.style || 'Mistério e aventura, em português.'} /></label>
    <label>Cânone do universo<textarea name="canon" maxLength={12000} rows={4} defaultValue={settings.canon || ''}
      placeholder="Espaço reservado para as informações oficiais do TheTowers." /></label>
    <p>O cânone é público para o grupo. Informações privadas ficam nos acontecimentos com destinatários; compartilhe descobertas pelo painel administrativo.</p>
    <label>Dificuldade<input type="number" name="difficulty" min={1} max={5} defaultValue={settings.difficulty ?? 2} required /></label>
    <label>Nível de inteligência<select name="tier" defaultValue={settings.tier || 'economy'}>
      <option value="economy">Economy · padrão econômico</option><option value="standard">Standard · narrativa comum</option>
      <option value="advanced">Advanced · narrativa complexa</option>
    </select></label>
    <label>Orçamento mensal da campanha em USD<input type="number" name="monthlyBudgetUsd" min={0} max={100} step="0.01"
      defaultValue={settings.monthlyBudgetUsd ?? 3} required /></label>
  </>;
}
