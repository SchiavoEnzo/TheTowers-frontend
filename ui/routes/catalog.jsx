import React from "react";
import {
  Form,
  Link,
  useLoaderData,
  useParams,
  useSearchParams,
} from "react-router";
import { api, catalogs, checkKind, recordName } from "../api";
export async function loader({ params, request }) {
  checkKind(params.kind);
  return api(params.kind + new URL(request.url).search);
}
export default function Catalog() {
  const { kind } = useParams(),
    rows = useLoaderData(),
    [query] = useSearchParams();
  const next = new URLSearchParams(query);
  if (rows.length) next.set("before", rows.at(-1)._id);
  return (
    <>
      <Link to="/central">← Central</Link>
      <h1>{catalogs[kind]}</h1>
      <Form method="get">
        {kind === "homebrews" && <label>Categoria<select name="category" defaultValue={query.get("category") || ""}>
          <option value="">Todas</option><option value="ritual">Rituais</option><option value="ability">Habilidades</option>
          <option value="threat">Ameaças</option><option value="item">Itens</option>
          <option value="object">Objetos</option><option value="money">Tipos de dinheiro</option>
        </select></label>}
        <label>
          Pesquisar por nome
          <input name="q" defaultValue={query.get("q") || ""} />
        </label>
        <button>Pesquisar</button>
      </Form>
      {kind === "campaigns" && (
        <p>
          <Link to="/campanhas/nova">+ Criar campanha</Link>
        </p>
      )}
      {kind === "agents" && (
        <p>
          <Link to="/agentes/novo">+ Criar agente</Link>
        </p>
      )}
      {kind === "homebrews" && <div className="catalog-actions">
        <Link to="/rituais/novo">+ Criar ritual</Link><Link to="/objetos/novo">+ Criar objeto</Link><Link to="/dinheiro/novo">+ Criar tipo de dinheiro</Link>
      </div>}
      {kind === "objects" && <p><Link to="/objetos/novo">+ Criar objeto</Link></p>}
      {kind === "money" && <p><Link to="/dinheiro/novo">+ Criar tipo de dinheiro</Link></p>}
      <nav>
        {rows.map(({ _id, data, kind: resource }) => {
          const target = kind === "homebrews" && ["objects", "money"].includes(resource) ? resource : kind;
          return <Link key={_id} to={"/ficha/" + target + "/" + _id}>
            <small>
              {data.class || data.element || data.category || catalogs[target]}
            </small>
            <h2>{recordName(data)}</h2>Abrir dossiê →
          </Link>
        })}
      </nav>
      {!rows.length && <p>Nenhum registro encontrado.</p>}
      {rows.length === 100 && <Link to={"?" + next}>Próxima página →</Link>}
    </>
  );
}
