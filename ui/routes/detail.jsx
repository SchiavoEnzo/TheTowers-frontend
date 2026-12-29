import Icon from '../components/Icon.jsx';
import React from "react";
import CharacterDossier from "../components/CharacterDossier";
import RitualDetail from "../components/RitualDetail";
import ObjectDetail from "../components/ObjectDetail";
import MoneyDetail from "../components/MoneyDetail";
import AbilityDetail from "../components/AbilityDetail.jsx";
import AbilityValues from "../components/AbilityValues.jsx";
import TemplateActions from "../components/TemplateActions.jsx";
import { ObjectValues } from "../components/ObjectFields";
import { RitualValues } from "../components/RitualFields";
import { Link, redirect, useLoaderData, useParams } from "react-router";
import { api, catalogs, checkKind, recordName } from "../api";
export async function loader({ params }) {
  checkKind(params.kind);
  if (params.kind === 'campaigns') return redirect('/mesa/' + encodeURIComponent(params.id));
  const record = await api(params.kind + "/" + encodeURIComponent(params.id));
  if (params.kind === "public") return { ...record, canEdit: false };
  if (["agents", "threats", "objects", "money", "homebrews"].includes(params.kind)) {
    const [profile, progressionCatalog] = await Promise.all([
      api("profile"), params.kind === "agents" ? api("agent-progression") : Promise.resolve(null),
    ]);
    return { ...record, canEdit: record.owner === profile._id, progressionCatalog };
  }
  return record;
}
const labels = {
  caractheristics: "Identificação",
  atributes: "Atributos",
  habilities: "Habilidades",
  naturals: "Naturais",
  main: "Principais",
  lasts: "Perícias",
  users: "Agentes vinculados",
  enemies: "Ameaças",
  desc: "Descrição",
  name: "Nome",
  "player-name": "Jogador",
  pv: "Pontos de vida",
  sanity: "Sanidade",
  dificulty: "Dificuldade",
};
function Values({ value }) {
  if (Array.isArray(value))
    return value.length ? (
      <ul>
        {value.map((v, i) => (
          <li key={i}>
            <Values value={v} />
          </li>
        ))}
      </ul>
    ) : (
      "Nenhum"
    );
  if (value && typeof value === "object")
    return (
      <dl>
        {Object.entries(value).map(([k, v]) => (
          <div key={k}>
            <dt>{labels[k] || k}</dt>
            <dd>
              <Values value={v} />
            </dd>
          </div>
        ))}
      </dl>
    );
  return String(value ?? "—");
}
export default function Detail() {
  const { kind } = useParams(), record = useLoaderData();
  const { data, _id: recordId } = record;
  if (kind === "public") return <>
    <Link to="/arquivo/public"><Icon name="back" size="auxiliary" /> Modelos públicos</Link>
    <h1>{recordName(data)}</h1>
    {record.kind === "objects" ? <ObjectValues data={data} />
      : data.category === "ability" ? <AbilityValues data={data} />
        : data.category === "ritual" ? <><p className="ritual-description">{data.desc}</p><RitualValues entry={data} /></>
          : record.kind === "money" ? <p className="money-description">{data.desc || 'Sem descrição.'}</p>
            : <Values value={data} />}
    <TemplateActions record={record} kind={record.kind} />
  </>;
  if (["agents", "threats"].includes(kind)) {
    return <><CharacterDossier key={kind + ":" + recordId} record={record} kind={kind} canEdit={record.canEdit} />
      {kind === "threats" && <TemplateActions key={recordId} record={record} kind={kind} />}</>;
  }
  const reusable = ["homebrews", "objects", "money"].includes(kind);
  const actions = reusable && <TemplateActions key={recordId} record={record} kind={kind} />;
  if (kind === "homebrews" && data.category === "ritual") return <><RitualDetail key={recordId} record={record} />{actions}</>;
  if (kind === "homebrews" && data.category === "ability") return <><AbilityDetail key={recordId} record={record} />{actions}</>;
  if (kind === "objects") return <><ObjectDetail key={recordId} record={record} />{actions}</>;
  if (kind === "money") return <><MoneyDetail key={recordId} record={record} />{actions}</>;
  return (
    <>
      <Link to={"/arquivo/" + kind}>← {catalogs[kind]}</Link>
      <h1>{recordName(data)}</h1>
      {kind === "campaigns" && (
        <p>
          <Link to={"/mesa/" + recordId}>Abrir mesa de rolagens →</Link>
        </p>
      )}
      <section>
        <Values value={data} />
      </section>
      {actions}
    </>
  );
}
