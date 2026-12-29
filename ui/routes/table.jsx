import Button from '../components/Button.jsx';
import React, { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Form, Link, redirect, useActionData, useLoaderData, useNavigation, useSearchParams } from 'react-router';
import { api, recordName } from '../api';
import template from '../../examples/agent.json';
import CampaignAgentPicker from '../components/CampaignAgentPicker.jsx';
import { campaignDate, campaignTab, invitationPath } from '../components/campaign.js';
import { attributes, naturals, skills, d20Description } from '../components/character.js';

const skillNames = Object.fromEntries([...attributes, ...naturals, ...skills].map(([key, label]) => [key, label]));

export async function loader({ params }) {
  const path = 'campaigns/' + encodeURIComponent(params.id);
  const [campaign, rolls, profile, agents] = await Promise.all([
    api(path), api(path + '/rolls'), api('profile'), api(path + '/agents'),
  ]);
  const canManage = campaign.owner === profile._id;
  if (campaign.architect) return redirect('/architect/' + params.id);
  const members = canManage ? await api(path + '/members') : [];
  return { campaign, rolls, agents, profile, canManage, members };
}
export async function action({ request, params }) {
  const form = await request.formData(), path = 'campaigns/' + encodeURIComponent(params.id);
  try {
    switch (form.get('intent')) {
      case 'invite': return { invite: await api(path + '/invites', 'POST'), notice: 'Convite criado.' };
      case 'add-agent':
        await api(path + '/agents', 'POST', { agent: form.get('agent') });
        return { notice: 'Agente adicionado à campanha.' };
      case 'remove-member':
        await api(path + '/members', 'DELETE', { member: form.get('target') });
        return { notice: 'Convidado removido da campanha.' };
      case 'remove-agent':
        await api(path + '/agents', 'DELETE', { agent: form.get('target') });
        return { notice: 'Agente desvinculado da campanha.' };
      case 'roll': {
        const [group, key] = String(form.get('skill') || '').split('.');
        await api(path + '/rolls', 'POST', { agent: form.get('agent'), group, key });
        return null;
      }
      default: return { error: 'Selecione uma ação da campanha.' };
    }
  } catch (failure) { if (failure instanceof Response) throw failure; return { error: failure.message }; }
}

function RemoveFromCampaign({ intent, target, label, name, confirmation, busy }) {
  return <Form method="post" className="campaign-remove" onSubmit={(event) => {
    if (!window.confirm(confirmation)) event.preventDefault();
  }}>
    <input name="intent" type="hidden" value={intent} /><input name="target" type="hidden" value={target} />
    <Button className="secondary" disabled={busy} aria-label={`${label}: ${name}`}>{label}</Button>
  </Form>;
}

function CampaignInformation({ campaign, agents, canManage }) {
  const { data } = campaign;
  return <section className="campaign-information">
    <h2>Sobre a campanha</h2><p className="campaign-description">{data.desc}</p>
    <dl className="campaign-facts">
      <div><dt>Seu papel</dt><dd>{canManage ? 'Mestre' : 'Convidado'}</dd></div>
      <div><dt>Início</dt><dd><time dateTime={data.start}>{campaignDate(data.start)}</time></dd></div>
      <div><dt>Fim</dt><dd><time dateTime={data.end}>{campaignDate(data.end)}</time></dd></div>
      <div><dt>Dificuldade</dt><dd>{data.dificulty.level}</dd></div>
      <div><dt>Mínimo da rolagem</dt><dd>{data.dificulty['rolling-minimum-level']}</dd></div>
      <div><dt>Teto da rolagem</dt><dd>{data.dificulty['rolling-level-cap'] ?? 'Não definido'}</dd></div>
    </dl>
    <div className="campaign-counts">
      {[[agents.length, 'Agentes'], [(campaign.members ?? []).filter((id) => id !== campaign.owner).length, 'Convidados'],
        [data.enemies.length, 'Ameaças'], [data.allies?.length ?? 0, 'Aliados'], [data.locals.length, 'Locais'],
        [data.dates?.length ?? 0, 'Datas']].map(([count, name]) => <div key={name}><strong>{count}</strong><span>{name}</span></div>)}
    </div>
  </section>;
}

function CampaignAgents({ campaign, agents, canManage, busy }) {
  const [adding, setAdding] = useState(false);
  return <section>
    <div className="campaign-section-heading"><h2>Agentes da campanha</h2>
      <Button type="button" disabled={busy} aria-expanded={adding} aria-controls="campaign-agent-picker"
        onClick={() => setAdding((value) => !value)}>{adding ? 'Fechar seleção' : canManage ? 'Adicionar agente' : 'Vincular meu agente'}</Button>
    </div>
    {adding && <div id="campaign-agent-picker"><p>Selecione um dos seus agentes. Os convidados escolhem seus próprios agentes ao aceitar o convite.</p>
      <CampaignAgentPicker excludeIds={campaign.data.users} busy={busy} />
    </div>}
    {!agents.length && <p>A campanha ainda não tem agentes. Adicione um agente ou convide alguém para participar.</p>}
    <ul className="campaign-agent-cards">{agents.map((agent) => <li key={agent._id}>
      <Link className="campaign-agent-link" to={'/ficha/agents/' + agent._id}>
        <strong>{recordName(agent.data)}</strong>
        <span>{[agent.data.class, agent.data.rank].filter(Boolean).join(' · ') || 'Agente'}</span>
        <span>Jogador: {agent.data.caractheristics['player-name'] || 'Não informado'}</span>
        <span>Abrir ficha →</span>
      </Link>
      {canManage && <RemoveFromCampaign intent="remove-agent" target={agent._id} label="Desvincular agente"
        name={recordName(agent.data)} busy={busy} confirmation={`Desvincular ${recordName(agent.data)} desta campanha?`} />}
    </li>)}</ul>
  </section>;
}

function CampaignGuests({ members, agents, feedback, busy }) {
  const [copied, setCopied] = useState(null), [copyError, setCopyError] = useState('');
  const invite = feedback?.invite;
  const link = invite ? new URL(invitationPath(invite.campaign, invite.code), window.location.origin).href : '';
  return <section>
    <h2>Convidar participantes</h2>
    <p>Envie o link a quem deseja convidar. A pessoa fará login e escolherá um agente próprio antes de entrar.</p>
    <Form method="post"><Button name="intent" value="invite" disabled={busy}>{invite ? 'Gerar novo convite' : 'Gerar link de convite'}</Button>
      <p>O link vale por 24 horas. Gerar um novo convite substitui o anterior.</p>
    </Form>
    {invite && <div className="campaign-invite-result">
      <label>Link de convite<input type="url" readOnly value={link} onFocus={(event) => event.target.select()} /></label>
      <p>Válido até {campaignDate(invite.expires)}.</p>
      <Button type="button" onClick={async () => {
        try { await navigator.clipboard.writeText(link); setCopied(invite.code); setCopyError(''); }
        catch { setCopyError('Não foi possível copiar automaticamente. Selecione e copie o link acima.'); }
      }}>{copied === invite.code ? 'Link copiado' : 'Copiar link'}</Button>
      {copyError && <p role="status">{copyError}</p>}
    </div>}
    <h2>Convidados da campanha</h2>
    {!members.length && <p>Nenhum convidado entrou na campanha ainda.</p>}
    <ul className="campaign-roster">{members.map(({ id, name }) => {
      const linked = agents.filter(({ owner }) => owner === id);
      const label = name || linked[0]?.data.caractheristics['player-name'] || 'Convidado';
      return <li key={id}><div><strong>{label}</strong>
        {linked.length ? <ul>{linked.map((agent) => <li key={agent._id}><Link to={'/ficha/agents/' + agent._id}>{recordName(agent.data)}</Link></li>)}</ul>
          : <p>Sem agente vinculado.</p>}</div>
        <RemoveFromCampaign intent="remove-member" target={id} label="Remover convidado" name={label} busy={busy}
          confirmation={`Remover ${label} e desvincular seus agentes desta campanha?`} />
      </li>;
    })}</ul>
  </section>;
}

function CampaignRolls({ agents, rolls, canManage, profile, busy }) {
  const available = agents.filter(({ owner }) => canManage || owner === profile._id);
  const names = new Map(agents.map((agent) => [agent._id, recordName(agent.data)]));
  return <section><h2>Mesa de rolagens</h2>
    {available.length ? <Form method="post">
      <label>Agente<select name="agent">{available.map((agent) => <option key={agent._id} value={agent._id}>{recordName(agent.data)}</option>)}</select></label>
      <label>Habilidade<select name="skill">{['naturals', 'main', 'lasts', 'attack'].map((group) =>
        <optgroup key={group} label={{ naturals: 'Naturais', main: 'Principais', lasts: 'Perícias', attack: 'Ataque' }[group]}>
          {(group === 'attack' ? ['fight', 'acuracy'] : Object.keys(template.habilities[group])).map((key) =>
            <option key={key} value={group + '.' + key}>{skillNames[key] || key}</option>)}
        </optgroup>)}</select></label>
      <p>Atributos principais usam um d20 por ponto e ficam com o maior resultado. Naturais, perícias e ataques usam 1d20 + bônus.</p>
      <Button name="intent" value="roll" disabled={busy}>Rolar dados</Button>
    </Form> : <p>Vincule um agente seu à campanha para fazer rolagens.</p>}
    <h2>Histórico</h2>{!rolls.length && <p>Nenhuma rolagem registrada.</p>}
    <ol className="campaign-rolls">{rolls.map((roll) => <li key={roll._id}>
      <div><strong>{skillNames[roll.key] || roll.key}</strong><span>{names.get(roll.agent) || 'Agente desvinculado'}</span></div>
      <p>{d20Description(roll)} = <strong>{roll.total}</strong></p>
    </li>)}</ol>
  </section>;
}

export default function Campaign() {
  const state = useLoaderData(), feedback = useActionData(), busy = useNavigation().state !== 'idle';
  const [query, setQuery] = useSearchParams();
  const tab = campaignTab(query.get('aba'), state.canManage);
  const tabs = [['informacoes', 'Informações'], ['agentes', 'Agentes'], ['rolagens', 'Rolagens'],
    ...(state.canManage ? [['convidados', 'Convidados']] : [])];
  function select(key) { setQuery({ aba: key }, { replace: true }); }
  return <article className="campaign-page">
    <Link to="/arquivo/campaigns"><Icon name="back" size="auxiliary" /> Campanhas</Link>
    <div className="campaign-heading"><div><small>CAMPANHA</small><h1>{state.campaign.data.name}</h1></div>
      <span className="campaign-role">{state.canManage ? 'Mestre' : 'Convidado'}</span></div>
    {feedback?.error && <p role="alert">{feedback.error}</p>}
    {feedback?.notice && <p role="status">{feedback.notice}</p>}
    <div className="campaign-tabs" role="tablist" aria-label="Seções da campanha">
      {tabs.map(([key, label], index) => <Button key={key} id={'campaign-tab-' + key} type="button" role="tab"
        aria-selected={tab === key} aria-controls="campaign-panel" tabIndex={tab === key ? 0 : -1}
        onClick={() => select(key)} onKeyDown={(event) => {
          let next;
          if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
          if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
          if (event.key === 'Home') next = 0;
          if (event.key === 'End') next = tabs.length - 1;
          if (next === undefined) return;
          event.preventDefault(); select(tabs[next][0]); document.getElementById('campaign-tab-' + tabs[next][0])?.focus();
        }}><Icon name={{ informacoes: "info", agentes: "agents", convidados: "profile", rolagens: "dice" }[key]} size="auxiliary" />{label}{key === 'agentes' ? ` (${state.agents.length})` : ''}</Button>)}
    </div>
    <div id="campaign-panel" role="tabpanel" aria-labelledby={'campaign-tab-' + tab} tabIndex={0}>
      {tab === 'informacoes' && <CampaignInformation {...state} />}
      {tab === 'agentes' && <CampaignAgents {...state} busy={busy} />}
      {tab === 'convidados' && <CampaignGuests {...state} feedback={feedback} busy={busy} />}
      {tab === 'rolagens' && <CampaignRolls {...state} busy={busy} />}
    </div>
  </article>;
}
