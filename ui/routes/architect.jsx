import Icon from '../components/Icon.jsx';
import Button from '../components/Button.jsx';
import React from 'react';
import { Form, Link, redirect, useActionData, useLoaderData, useNavigation } from 'react-router';
import { api, recordName } from '../api';
import ArchitectSettings, { RequestKey } from '../components/ArchitectSettings.jsx';
import { settingsFromForm } from '../components/architect.js';

export async function loader() {
  const [campaigns, agents, connection] = await Promise.all([api('campaigns'), api('agents'), api('architect/connection')]);
  return { campaigns: campaigns.filter(({ architect }) => architect), agents, connection };
}
export async function action({ request }) {
  const form = await request.formData();
  try {
    switch (form.get('intent')) {
      case 'connect': {
        const { url } = await api('architect/connection', 'POST');
        if (new URL(url).origin !== 'https://auth.openai.com') throw new Error('Destino de autorização inválido.');
        return redirect(url);
      }
      case 'disconnect': {
        const result = await api('architect/connection', 'DELETE');
        return { notice: result.remoteRevocationConfirmed ? 'Conta ChatGPT desconectada.' : 'Desconectada no TheTowers. A revogação remota não foi confirmada; confira as configurações do ChatGPT.' };
      }
      case 'manual':
        await api('architect/usage-observation', 'POST', { fiveHourPercent: Number(form.get('fiveHourPercent')),
          weekPercent: Number(form.get('weekPercent')), note: form.get('note') });
        return { notice: 'Medição manual registrada. Esses valores não são uma consulta oficial de franquia.' };
      default: {
        const { _id } = await api('architect', 'POST', { requestId: form.get('requestId'), name: form.get('name'),
          description: form.get('description'), agent: form.get('agent'), settings: settingsFromForm(form) });
        return redirect('/architect/' + _id);
      }
    }
  } catch (e) { if (e instanceof Response) throw e; return { error: e.message }; }
}
export default function ArchitectLobby() {
  const { campaigns, agents, connection } = useLoaderData(), result = useActionData(), busy = useNavigation().state !== 'idle';
  return <article className="architect-lobby">
    <Link to="/central"><Icon name="back" size="auxiliary" /> Central</Link><small>　MOTOR NARRATIVO MULTIPLAYER</small><h1>The Architect</h1>
    <p>Uma história compartilhada, decisões de vocês. O servidor cuida das regras; o narrador desenvolve as consequências.</p>
    {result?.error && <p role="alert">{result.error}</p>}{result?.notice && <p role="status">{result.notice}</p>}
    <section><h2>Suas campanhas</h2>
      <nav>{campaigns.map((campaign) => <Link key={campaign._id} to={'/architect/' + campaign._id}><h3>{recordName(campaign.data)}</h3><p>{campaign.data.desc}</p>Abrir sala →</Link>)}</nav>
      {!campaigns.length && <p>Você ainda não participa de uma campanha The Architect.</p>}
      <p><Link to="/arquivo/campaigns">Todas as campanhas e páginas seguintes</Link></p>
    </section>
    <section><h2>Criar campanha</h2><p>Selecione um agente próprio. Sua ficha de jogo será independente da ficha original.</p>
      <Form method="post"><RequestKey /><input name="intent" type="hidden" value="create" />
        <label>Nome da campanha<input name="name" required maxLength={120} /></label>
        <label>Descrição<textarea name="description" required maxLength={2000} rows={2} /></label>
        <label>Seu agente<select name="agent" required defaultValue=""><option value="">Selecione seu agente</option>
          {agents.map((agent) => <option key={agent._id} value={agent._id}>{recordName(agent.data)}</option>)}
        </select></label>
        <p><Link to="/agentes/novo">Criar um novo agente</Link>. O seletor inicial mostra até 100 agentes.</p>
        <ArchitectSettings /><Button disabled={busy || !agents.length}>Criar campanha The Architect</Button>
      </Form>
    </section>
    <section className="architect-connection"><h2>Conexão ChatGPT e medições</h2>
      <p>{connection.enabled ? 'Cliente hospedado habilitado na configuração do servidor.' : 'Integração por assinatura desativada: depende de aprovação oficial para hospedagem remota.'}</p>
      <p>{connection.connected ? `Conta conectada. Uso do plano: ${connection.planPermission ? 'autorizado' : 'não autorizado'}.` : 'Nenhuma conta ChatGPT conectada.'}</p>
      <p>O login TheTowers é independente desta conexão. Não há troca automática para cobrança pela API.</p>
      <Form method="post"><Button name="intent" value="connect" disabled={busy || !connection.enabled}>Continue with ChatGPT</Button>
        <Button name="intent" value="disconnect" className="secondary" disabled={busy || !connection.canDisconnect}>Desconectar ChatGPT</Button>
      </Form>
      <p><a href="https://chatgpt.com/#settings/Usage" target="_blank" rel="noreferrer">Abrir configurações oficiais de uso do ChatGPT ↗</a></p>
      <p>Franquia oficial restante: indisponível para consulta automática. Registre os percentuais que você observar, antes e depois das sessões, para comparar seu uso. Os alertas são políticas internas.</p>
      <Form method="post"><input name="intent" type="hidden" value="manual" />
        <label>Uso observado em cinco horas (%)<input type="number" name="fiveHourPercent" min={0} max={100} step="0.1" defaultValue={connection.manualUsage?.fiveHourPercent ?? 0} required /></label>
        <label>Uso observado na semana (%)<input type="number" name="weekPercent" min={0} max={100} step="0.1" defaultValue={connection.manualUsage?.weekPercent ?? 0} required /></label>
        <label>Nota da medição<input name="note" maxLength={500} placeholder="Ex.: antes da sessão de hoje" /></label>
        <Button disabled={busy}>Registrar medição manual</Button>
      </Form>
    </section>
  </article>;
}
