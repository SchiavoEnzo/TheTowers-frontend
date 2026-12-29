import Icon from '../components/Icon.jsx';
import Button from '../components/Button.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { Form, Link, redirect, useActionData, useFetcher, useLoaderData, useNavigation, useRevalidator } from 'react-router';
import { api } from '../api';
import ArchitectSettings, { RequestKey } from '../components/ArchitectSettings.jsx';
import { mergeEvents, modeNames, roundNames, settingsFromForm, skillNames } from '../components/architect.js';
import { campaignDate, invitationPath } from '../components/campaign.js';
import { d20Description } from '../components/character.js';

export const loader = ({ params }) => api('architect/' + encodeURIComponent(params.id));
export async function action({ params, request }) {
  const form = await request.formData(), path = 'architect/' + encodeURIComponent(params.id), intent = form.get('intent');
  const version = Number(form.get('version')), requestId = form.get('requestId');
  try {
    switch (intent) {
      case 'chat': await api(path + '/chat', 'POST', { requestId, text: form.get('chat') }); return { notice: 'Mensagem enviada.', chatSentId: requestId };
      case 'action': {
        const result = await api(path + '/actions', 'POST', { requestId, version, round: Number(form.get('round')),
          text: form.get('text'), kind: form.get('kind'), target: form.get('target') || '', skill: form.get('skill') || '' });
        return { notice: result.resolutionError || 'Ação registrada. Os resultados aparecerão na narrativa.', accepted: true };
      }
      case 'resolve': await api(path + '/resolve', 'POST', { requestId, version }); break;
      case 'invite': return { invite: await api('campaigns/' + params.id + '/invites', 'POST') };
      case 'remove': await api('campaigns/' + params.id + '/members', 'DELETE', { member: form.get('target') }); break;
      case 'leave': await api(path + '/leave', 'POST'); return redirect('/architect');
      case 'settings': {
        const game = await api(path + '/settings', 'PUT', { requestId, version, settings: settingsFromForm(form) });
        return { notice: 'Configurações salvas.', settingsVersion: game.version };
      }
      default: await api(path + '/commands', 'POST', { requestId, version, command: intent,
        ...(form.get('snapshot') ? { snapshot: form.get('snapshot') } : {}),
        ...(form.get('target') ? { target: form.get('target') } : {}), ...(form.get('discovery') ? { text: form.get('discovery') } : {}) });
    }
    return { notice: intent === 'chat' ? 'Mensagem enviada.' : 'Campanha atualizada.' };
  } catch (e) { if (e instanceof Response) throw e; return { error: e.message }; }
}
function Command({ game, command, children, label, confirm }) {
  return <Form method="post" onSubmit={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
    <RequestKey key={`${command}:${game.round.number}:${game.version}`} /><input type="hidden" name="version" value={game.version} />
    {children}<Button name="intent" value={command}>{label}</Button>
  </Form>;
}
function Character({ character }) {
  if (!character) return null;
  return <section className="architect-character"><h2>{character.name}</h2>
    <p>Ficha de jogo desta campanha · <Link to={'/ficha/agents/' + character.agent}>Abrir agente original</Link></p>
    <dl><div><dt>Vida</dt><dd>{character.hp} / {character.maxHp}</dd></div>
      <div><dt>Energia</dt><dd>{character.energy} / {character.maxEnergy}</dd></div>
      <div><dt>Nível / XP</dt><dd>{character.level} / {character.xp}</dd></div>
      <div><dt>Defesa / Armadura</dt><dd>{character.defense} / {character.armor}</dd></div></dl>
    <details><summary>Atributos e perícias</summary><dl>{Object.entries({ ...character.attributes, ...character.naturals, ...character.skills }).map(([key, value]) =>
      <div key={key}><dt>{skillNames[key] || key}</dt><dd>{value}</dd></div>)}</dl></details>
    <details><summary>Inventário</summary>{character.inventory.length ? <ul>{character.inventory.map((item) => <li key={item.id}>{item.name} × {item.quantity}</li>)}</ul> : <p>Inventário vazio.</p>}</details>
    <details><summary>Habilidades e efeitos</summary><ul>{character.abilities.map((ability) => <li key={ability.id}><strong>{ability.name}</strong><p>{ability.description}</p></li>)}</ul>
      {character.effects.map((effect, index) => <p key={index}>{effect.name} · rodada {effect.expiresRound}</p>)}</details>
  </section>;
}
function PlayerAction({ game, character, busy }) {
  const [kind, setKind] = useState('narrative');
  if (!character) return null;
  const pending = game.world.pendingChecks.find(({ agent }) => agent === character.agent);
  if (game.round.ownAction) return <p role="status">Sua ação foi registrada: {game.round.ownAction.text}</p>;
  const targets = kind === 'attack' ? game.world.npcs.filter(({ hp }) => hp > 0).map(({ id, name }) => ({ id, name }))
    : kind === 'item' ? character.inventory.filter(({ quantity }) => quantity > 0) : kind === 'ability' ? character.abilities : [];
  return <Form method="post" className="architect-action"><RequestKey />
    <input type="hidden" name="round" value={game.round.number} /><input type="hidden" name="version" value={game.version} />
    <h2>Sua ação</h2>{pending && <p>Teste sugerido: {skillNames[pending.skill] || pending.skill} — {pending.reason}</p>}
    <label>Tipo de ação<select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
      <option value="narrative">Decisão narrativa</option><option value="check">Teste de habilidade</option><option value="attack">Atacar NPC</option>
      <option value="defend">Defender</option><option value="item">Usar objeto</option><option value="ability">Usar habilidade</option><option value="rest">Descansar fora de combate</option>
    </select></label>
    {['check', 'attack', 'ability'].includes(kind) && <label>{kind === 'check' ? 'Atributo ou perícia' : 'Perícia'}<select name="skill" required defaultValue={pending?.skill || 'fight'}>
      {(kind === 'check' ? [['Atributos principais', character.attributes], ['Naturais', character.naturals], ['Perícias', character.skills]]
        : [['Perícias', character.skills]]).map(([label, values]) => <optgroup key={label} label={label}>
          {Object.keys(values ?? {}).filter((key) => kind !== 'attack' || ['fight', 'acuracy'].includes(key)).map((key) => <option key={key} value={key}>{skillNames[key] || key}</option>)}
        </optgroup>)}
    </select></label>}
    {['attack', 'item', 'ability'].includes(kind) && <label>Alvo ou recurso<select name="target" required defaultValue="">
      <option value="">Selecione</option>{targets.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </select></label>}
    <label>O que seu agente faz?<textarea name="text" rows={3} required maxLength={1200} placeholder="Descreva uma intenção. O servidor rola os dados quando necessário." /></label>
    <Button name="intent" value="action" disabled={busy || game.paused || game.round.status !== 'open'}>Enviar ação da rodada</Button>
  </Form>;
}
function NarrativeEvent({ event, names }) {
  return <article className={'architect-event architect-event-' + event.type}>
    <div className="architect-event-heading"><strong>{({ narration: 'THE ARCHITECT', chat: names.get(event.user) || 'Jogador',
      private: 'ACONTECIMENTO PRIVADO · para você', discovery: 'DESCOBERTA', system: 'SISTEMA' })[event.type] || 'SISTEMA'}</strong>
      <small>{event.round ? `RODADA ${event.round}` : ''}</small></div>
    <p>{event.narration || event.text}</p>
    {event.npcDialogues?.map((dialogue, i) => <blockquote key={i}><strong>{dialogue.name}</strong><p>{dialogue.text}</p></blockquote>)}
    {event.outcomes?.map((outcome, i) => <p key={i} className="architect-dice">
      {outcome.check ? `${skillNames[outcome.check.skill] || outcome.check.skill}: ${d20Description(outcome.check)} = ${outcome.check.total} / dificuldade ${outcome.check.difficulty} · ${outcome.check.success ? 'sucesso' : 'falha'}`
        : outcome.kind === 'npc_attack' ? `Ataque de NPC: d20 ${outcome.die} · dano ${outcome.damage}` : `${names.get(outcome.user) || 'Agente'}: ${outcome.text}`}
      {outcome.damage !== undefined && outcome.check ? ` · dano ${outcome.damage}` : ''}{outcome.rewardXp ? ` · +${outcome.rewardXp} XP ao grupo` : ''}
    </p>)}
  </article>;
}
function GroupChat({ busy }) {
  const sender = useFetcher(), [draft, setDraft] = useState(''), [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const submitted = useRef(null), handled = useRef(null);
  useEffect(() => {
    const sent = sender.data?.chatSentId;
    if (!sent || handled.current === sent) return;
    handled.current = sent;
    // An acknowledgement must never clear text typed after the submission.
    if (submitted.current?.id === sent) setDraft((current) => current === submitted.current.text ? '' : current);
    setRequestId(crypto.randomUUID());
  }, [sender.data?.chatSentId]);
  return <sender.Form method="post" onSubmit={() => { submitted.current = { id: requestId, text: draft }; }}>
    <input type="hidden" name="requestId" value={requestId} />
    <label>Mensagem ao grupo<textarea name="chat" required maxLength={1200} rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} /></label>
    <Button name="intent" value="chat" disabled={busy || sender.state !== 'idle'}>Enviar mensagem sem IA</Button>
    {sender.data?.error && <p role="alert">{sender.data.error}</p>}
    {sender.data?.notice && <p role="status">{sender.data.notice}</p>}
  </sender.Form>;
}
function Usage({ campaign }) {
  const [report, setReport] = useState(null), [error, setError] = useState('');
  async function refresh() { try { setError(''); setReport(await api('architect/' + campaign + '/usage')); } catch (e) { setError(e.message); } }
  useEffect(() => { let active = true; api('architect/' + campaign + '/usage').then((value) => { if (active) setReport(value); }).catch((e) => { if (active) setError(e.message); }); return () => { active = false; }; }, [campaign]);
  return <section><h2>Consumo de inteligência artificial</h2>{error && <p role="alert">{error}</p>}
    <Button className="secondary" onClick={refresh}>Atualizar consumo</Button>
    {report && <>
      <p>Provedor: {report.provider}. {report.alert ? 'Alerta: orçamento global próximo do limite.' : ''}</p>
      <dl><div><dt>Global neste mês</dt><dd>US$ {report.globalSpentUsd.toFixed(4)} + {report.globalReservedUsd.toFixed(4)} reservados / {report.monthlyLimitUsd.toFixed(2)}</dd></div>
        <div><dt>Campanha neste mês</dt><dd>US$ {report.campaignSpentUsd.toFixed(4)} + {report.campaignReservedUsd.toFixed(4)} reservados</dd></div>
        <div><dt>Últimas cinco horas</dt><dd>{report.fiveHours.calls} chamadas · {report.fiveHours.input} entrada / {report.fiveHours.output} saída</dd></div>
        <div><dt>Últimos sete dias</dt><dd>{report.sevenDays.calls} chamadas · {report.sevenDays.cached} tokens em cache / {report.sevenDays.reasoning} raciocínio (incluído na saída)</dd></div>
        <div><dt>Projeção de mais 30 rodadas pela API</dt><dd>{report.projectionNext30RoundsUsd === null ? 'Ainda sem amostra' : `US$ ${report.projectionNext30RoundsUsd.toFixed(4)}`}</dd></div></dl>
      <p>Franquia oficial restante: não consultável automaticamente. A medição manual fica na <Link to="/architect">página de conexão</Link>. Custos e projeções são calculados pelo TheTowers, não uma fatura oficial.</p>
      <p>Chamadas coletivas são atribuídas à conta responsável pelo consumo. Não há divisão artificial de tokens entre os jogadores.</p>
      {!!report.calibrations?.length && <details><summary>Comparar medições manuais entre sessões</summary><ul>{report.calibrations.map((entry, index) => <li key={index}>
        {campaignDate(entry.created)} · 5h: {entry.fiveHourPercent}% / semana: {entry.weekPercent}% · {entry.note}
      </li>)}</ul>{report.calibrationComparison && <>
        <p>Variação observada: {report.calibrationComparison.deltaFiveHourPoints.toFixed(1)} pontos percentuais em 5h e {report.calibrationComparison.deltaWeekPoints.toFixed(1)} na semana.
          Tokens informados nesta campanha entre as medições: {report.calibrationComparison.reportedCampaignTokens}.</p>
        {report.calibrationComparison.experimentalTokensPerObservedPoint !== null && <p>Calibração experimental: {Math.round(report.calibrationComparison.experimentalTokensPerObservedPoint)} tokens desta campanha por ponto observado.</p>}
        <p>Outros aplicativos e renovações também afetam os percentuais. Esta amostra não calcula nem garante uma franquia oficial.</p>
        {!report.calibrationComparison.completeWindow && <p>A medição inicial é anterior à janela de sete dias; a contagem de tokens do intervalo está incompleta.</p>}
      </>}</details>}
      {report.truncated && <p>A comparação detalhada está limitada às 2.000 chamadas mais recentes; os totais financeiros mensais vêm do livro de orçamento.</p>}
      <div className="architect-table-scroll"><table><caption>Chamadas recentes por rodada e modelo</caption><thead><tr><th>Rodada</th><th>Modelo</th><th>Origem da medição</th><th>Tokens entrada / saída</th><th>Estado</th><th>USD</th></tr></thead>
        <tbody>{report.recent.map((row) => <tr key={row._id}><td>{row.round}</td><td>{row.model}</td><td>{row.usageSource === 'reported' ? 'Informado pela API' : row.usageSource === 'mock' ? 'Simulação' : 'Desconhecido; reserva conservadora'}</td>
          <td>{row.usage ? `${row.usage.input} / ${row.usage.output}` : 'Indisponível'}</td><td>{{ completed: 'Concluída', failed: 'Falhou', reserved: 'Reservada', recovered: 'Recuperada', not_sent: 'Não enviada' }[row.status] || row.status}</td><td>{row.chargedUsd.toFixed(4)}</td></tr>)}</tbody></table></div>
    </>}
  </section>;
}
function Administration({ game, feedback }) {
  const [version] = useState(game.version);
  const invite = feedback?.invite ? new URL(invitationPath(feedback.invite.campaign, feedback.invite.code), window.location.origin).href : '';
  return <div className="architect-admin">
    <section><h2>Administração</h2>
      <Command game={game} command={game.paused ? 'resume' : 'pause'} label={game.paused ? 'Retomar geração' : 'Pausar geração'} />
      <Command game={game} command="next-arc" label="Iniciar próximo arco" />
      {game.round.recoverable && <Command game={game} command="recover" label="Recuperar rodada sem nova chamada" confirm="Aplicar o resultado salvo, ou somente os dados determinísticos, sem repetir a chamada de IA?" />}
      <h3>Convidados</h3><Command game={game} command="invite" label="Gerar link de convite" />
      {invite && <label>Link de convite<input readOnly value={invite} onFocus={(e) => e.target.select()} /></label>}
      <p>Válido por 24 horas. Cada pessoa deve entrar com um agente próprio. O limite inclui o administrador.</p>
      {game.characters.filter(({ user }) => user !== game.owner).map((character) => <Command key={character.user} game={game} command="remove"
        label={'Remover ' + character.name} confirm="Remover este participante e revogar seu acesso à campanha?">
        <input name="target" type="hidden" value={character.user} />
      </Command>)}
      <h3>Descobertas e recompensas</h3><Command game={game} command="reveal" label="Compartilhar descoberta">
        <label>Descoberta pública<textarea name="discovery" required maxLength={2000} /></label></Command>
      {game.world.quests.filter(({ status, rewarded }) => status === 'completed' && !rewarded).map((quest) =>
        <Command key={quest.id} game={game} command="reward" label={'Aprovar 25 XP: ' + quest.title}><input name="target" type="hidden" value={quest.id} /></Command>)}
      <h3>Recuperar estado anterior</h3>{game.snapshots.length ? <Command game={game} command="restore" label="Restaurar snapshot"
        confirm="Restaurar o estado de jogo anterior em uma nova rodada? Histórico e consumo serão preservados.">
        <label>Snapshot<select name="snapshot">{game.snapshots.map((snapshot) => <option key={snapshot._id} value={snapshot._id}>Antes da rodada {snapshot.round} · {campaignDate(snapshot.created)}</option>)}</select></label>
      </Command> : <p>Os snapshots serão criados antes de processar as rodadas.</p>}
    </section>
    <section><h2>Configurações narrativas</h2><p>Alterações exigem rodada aberta e sem ações recebidas. Em caso de conflito, o rascunho permanece no formulário.</p>
      <Form method="post" key={feedback?.settingsVersion ?? 'initial'}><RequestKey /><input type="hidden" name="intent" value="settings" />
        <input type="hidden" name="version" value={feedback?.settingsVersion ?? version} /><ArchitectSettings settings={game.settings} />
        <Button>Salvar configurações narrativas</Button></Form>
    </section>
    <Usage campaign={game._id} />
  </div>;
}
function Room({ game }) {
  const feedback = useActionData(), navigation = useNavigation(), revalidator = useRevalidator(), automatic = useFetcher();
  const [tab, setTab] = useState('narrative'), [older, setOlder] = useState([]), [before, setBefore] = useState(null), [historyError, setHistoryError] = useState('');
  const attempted = useRef(''), busy = navigation.state !== 'idle';
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === 'visible' && revalidator.state === 'idle' && navigation.state === 'idle') revalidator.revalidate(); }, 5000);
    return () => clearInterval(timer);
  }, [revalidator, navigation.state]);
  useEffect(() => {
    const key = `${game.round.number}:${game.version}`;
    if (!game.paused && game.round.status === 'open' && game.round.ready && automatic.state === 'idle' && attempted.current !== key) {
      attempted.current = key;
      automatic.submit({ intent: 'resolve', version: game.version, requestId: crypto.randomUUID() }, { method: 'post' });
    }
  }, [game.round.number, game.round.status, game.round.ready, game.version, game.paused, automatic]);
  const names = new Map(game.characters.map(({ user, name }) => [user, name]));
  const own = game.characters.find(({ agent }) => agent === game.ownAgent);
  const events = mergeEvents(older, game.events).filter(({ type }) => tab === 'chat' ? type === 'chat' : type !== 'chat');
  async function moreHistory() {
    try { setHistoryError(''); const page = await api('architect/' + game._id + '?before=' + encodeURIComponent(before || game.before));
      setOlder((old) => mergeEvents(old, page.events)); setBefore(page.before || 'end');
    } catch (error) { setHistoryError(error.message); }
  }
  return <article className="architect-room">
    <Link to="/architect"><Icon name="back" size="auxiliary" /> The Architect</Link><small>　{modeNames[game.settings.mode]} · {game.provider === 'mock' ? 'SIMULAÇÃO SEM CONSUMO' : 'NARRADOR IA'}</small>
    <h1><Icon name="architect" size="heading" />{game.name}</h1><p>{game.description}</p>
    {feedback?.error && <p role="alert">{feedback.error}</p>}{feedback?.notice && <p role="status">{feedback.notice}</p>}
    {automatic.data?.error && <p role="alert">{automatic.data.error}</p>}
    <div className="architect-grid"><aside>
      <section><h2>Jogadores · {game.characters.length}/{game.settings.maxPlayers}</h2><ul>{game.characters.map((character) =>
        <li key={character.user}><Link to={'/ficha/agents/' + character.agent}>{character.name}</Link> · {character.hp}/{character.maxHp} PV</li>)}</ul></section>
      <Character character={own} />
    </aside><div className="architect-center">
      <div className="architect-nav" aria-label="Painéis da campanha">{[['narrative', 'Narrativa e histórico'], ['chat', 'Chat do grupo'], ...(game.canManage ? [['admin', 'Administração e consumo']] : [])].map(([key, name]) =>
        <Button type="button" key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{name}</Button>)}</div>
      {tab === 'admin' ? <Administration game={game} feedback={feedback} /> : <>
        <section className="architect-feed" aria-label={tab === 'chat' ? 'Mensagens dos jogadores' : 'Histórico narrativo'}>
          {((before && before !== 'end') || (!before && game.before)) && <Button className="secondary" onClick={moreHistory}>Carregar acontecimentos anteriores</Button>}
          {historyError && <p role="alert">{historyError}</p>}
          {!events.length && <p>{tab === 'chat' ? 'Converse com o grupo. Estas mensagens não usam IA.' : 'Envie sua primeira ação para iniciar a história.'}</p>}
          {events.map((event) => <NarrativeEvent key={event._id} event={event} names={names} />)}
        </section>
        {tab === 'chat' ? <GroupChat busy={busy} />
          : <PlayerAction key={game.round.number} game={game} character={own} busy={busy} />}
      </>}
    </div><aside>
      <section className="architect-round" aria-live="polite"><h2>Rodada {game.round.number}</h2>
        <p>{game.paused ? 'Geração pausada' : roundNames[game.round.status] || game.round.status}</p>
        <p>{game.round.submitted.length} / {game.round.expected.length} ações recebidas</p><p>Prazo: {campaignDate(game.round.deadline)}</p>
        {game.round.error && <p role="alert">{game.round.error}</p>}
        {game.round.ready && game.round.status === 'open' && <Command game={game} command="resolve" label="Resolver rodada" />}
        {game.round.recoverable && <p>O administrador pode recuperar esta rodada sem repetir a chamada.</p>}
        <p>Atualização automática a cada 5 segundos enquanto esta página estiver visível.</p>
      </section>
      <section><h2>Capítulo {game.world.chapter} · Arco {game.world.arc}</h2><p>{game.world.location || game.settings.setting}</p><p>{game.world.objective}</p>
        <h3>Missões</h3>{game.world.quests.map((quest) => <article key={quest.id}><strong>{quest.title}</strong><p>{quest.description}</p><small>{{ active: 'Em curso', completed: 'Concluída', failed: 'Falhou' }[quest.status]}</small></article>)}
        <h3>Possibilidades</h3><ul>{game.world.nextActions.map((text, i) => <li key={i}>{text}</li>)}</ul>
        <h3>NPCs conhecidos</h3><ul>{game.world.npcs.map((npc) => <li key={npc.id}>{npc.name}{npc.hostile ? ` · ${npc.hp}/${npc.maxHp} PV` : ''}</li>)}</ul>
        {!!game.world.relationships?.length && <details><summary>Relações conhecidas</summary><ul>{game.world.relationships.map((entry, index) => <li key={index}>
          {game.world.npcs.find(({ id }) => id === entry.npcId)?.name} · {{ neutral: 'Neutro', friendly: 'Amigável', hostile: 'Hostil' }[entry.attitude]}: {entry.note}
        </li>)}</ul></details>}
        {!!game.world.locations.length && <details><summary>Locais descobertos</summary><ul>{game.world.locations.map((name) => <li key={name}>{name}</li>)}</ul></details>}
      </section>
      {!game.canManage && <Command game={game} command="leave" label="Sair desta campanha" confirm="Sair da campanha e revogar seu acesso?" />}
    </aside></div>
  </article>;
}
export default function ArchitectRoom() { const game = useLoaderData(); return <Room key={game._id} game={game} />; }
