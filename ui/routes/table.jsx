import React from "react";
import {
  Form,
  Link,
  useLoaderData,
  useActionData,
  useNavigation,
} from "react-router";
import { api, recordName } from "../api";
import template from "../../examples/agent.json";
export async function loader({ params }) {
  const path = "campaigns/" + encodeURIComponent(params.id);
  const [campaign, rolls, profile] = await Promise.all([
    api(path),
    api(path + "/rolls"),
    api("profile"),
  ]);
  const canManage = campaign.owner === profile._id;
  const [agents, members] = await Promise.all([
    Promise.all(campaign.data.users.map((id) => api("agents/" + id))),
    canManage ? api(path + "/members") : [],
  ]);
  return {
    campaign,
    rolls,
    agents: agents.filter((a) => canManage || a.owner === profile._id),
    canManage,
    members,
  };
}
export async function action({ request, params }) {
  const f = await request.formData();
  const path = "campaigns/" + encodeURIComponent(params.id);
  try {
    if (f.get("intent") === "remove-member") {
      await api(path + "/members", "DELETE", { member: f.get("target") });
      return { notice: "Participante removido da campanha." };
    }
    if (f.get("intent") === "remove-agent") {
      await api(path + "/agents", "DELETE", { agent: f.get("target") });
      return { notice: "Agente desvinculado da campanha." };
    }
    const [group, key] = String(f.get("skill") || "").split(".");
    await api(path + "/rolls", "POST", {
      agent: f.get("agent"),
      group,
      key,
    });
    return null;
  } catch (e) {
    if (e instanceof Response) throw e;
    return { error: e.message };
  }
}

function RemoveFromCampaign({ intent, target, label, description, confirmation, busy }) {
  return <Form method="post" className="campaign-remove" onSubmit={(event) => {
    if (!window.confirm(confirmation)) event.preventDefault();
  }}>
    <input name="intent" type="hidden" value={intent} />
    <input name="target" type="hidden" value={target} />
    <button className="secondary" disabled={busy} aria-label={`${label} ${description}`}>{label}</button>
  </Form>;
}

function CampaignPeople({ agents, members, busy }) {
  return <>
    <h2>Participantes</h2>
    {members.length ? <ul className="campaign-roster">{members.map(({ id, name }) => {
      const linked = agents.filter(({ owner }) => owner === id);
      const label = name || linked[0]?.data.caractheristics["player-name"] || `Participante ${id.slice(-6)}`;
      return <li key={id}>
        <div><strong>{label}</strong>{linked.length > 0 && <p>{linked.map(({ data }) => recordName(data)).join(", ")}</p>}</div>
        <RemoveFromCampaign intent="remove-member" target={id} label="Remover participante" description={label} busy={busy}
          confirmation={`Remover ${label} da campanha e desvincular seus agentes?`} />
      </li>;
    })}</ul> : <p>Nenhum participante convidado.</p>}
    <h2>Agentes vinculados</h2>
    {agents.length ? <ul className="campaign-roster">{agents.map(({ _id, data }) => <li key={_id}>
      <Link to={"/ficha/agents/" + _id}>{recordName(data)}</Link>
      <RemoveFromCampaign intent="remove-agent" target={_id} label="Desvincular agente" description={recordName(data)} busy={busy}
        confirmation={`Desvincular ${recordName(data)} desta campanha?`} />
    </li>)}</ul> : <p>Nenhum agente vinculado.</p>}
  </>;
}

export default function Table() {
  const { campaign, rolls, agents, members, canManage } = useLoaderData(),
    feedback = useActionData(),
    busy = useNavigation().state !== "idle";
  return (
    <>
      <Link to="/arquivo/campaigns">← Campanhas</Link>
      <h1>{campaign.data.name}</h1>
      {feedback?.error && <p role="alert">{feedback.error}</p>}
      {feedback?.notice && <p role="status">{feedback.notice}</p>}
      <h2>Mesa de rolagens</h2>
      {agents.length ? (
        <Form method="post">
          <label>
            Agente
            <select name="agent">
              {agents.map((a) => (
                <option key={a._id} value={a._id}>
                  {recordName(a.data)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Habilidade
            <select name="skill">
              {["naturals", "main", "lasts", "attack"].map((g) => (
                <optgroup
                  key={g}
                  label={
                    {
                      naturals: "Naturais",
                      main: "Principais",
                      lasts: "Perícias",
                      attack: "Ataque",
                    }[g]
                  }
                >
                  {(g === "attack"
                    ? ["fight", "acuracy"]
                    : Object.keys(template.habilities[g])
                  ).map((k) => (
                    <option key={k} value={g + "." + k}>
                      {k}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <button disabled={busy}>Rolar 1d20</button>
        </Form>
      ) : (
        <p>Nenhum agente disponível para rolar nesta mesa.</p>
      )}
      {canManage && <CampaignPeople agents={agents} members={members} busy={busy} />}
      <h2>Histórico</h2>
      {!rolls.length && <p>Nenhuma rolagem registrada.</p>}
      <ol>
        {rolls.map((r) => (
          <li key={r._id}>
            {r.key} · dado {r.die} + bônus {r.bonus} ={" "}
            <strong>{r.total}</strong>
          </li>
        ))}
      </ol>
    </>
  );
}
