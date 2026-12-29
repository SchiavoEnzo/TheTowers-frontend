import { useSessionRedirect } from "./useSessionRedirect.js";
import { createBrowserRouter, Link, useRouteError } from "react-router";
import { RouterProvider } from "react-router/dom";
import AppShell from './components/AppShell.jsx';
import { api } from './api.js';
import { readSession } from './session.js';
import * as login from "./routes/login";
import * as hub from "./routes/hub";
import * as profile from "./routes/profile";
import * as catalog from "./routes/catalog";
import * as campaign from "./routes/new-campaign";
import * as table from "./routes/table";
import * as agent from "./routes/new-agent";
import * as detail from "./routes/detail";
import * as ritual from "./routes/ritual-form";
import * as object from "./routes/object-form";
import * as money from "./routes/money-form";
import * as ability from "./routes/ability-form";
import * as joinCampaign from './routes/join-campaign.jsx';
import * as architect from './routes/architect.jsx';
import * as architectRoom from './routes/architect-room.jsx';
import * as aria from './routes/aria.jsx';
import * as ariaTimeline from './routes/aria-timeline.jsx';
import * as ariaEntity from './routes/aria-entity.jsx';

function Layout() { useSessionRedirect(); return <AppShell />; }
async function shellLoader() { return readSession() ? api('profile') : null; }

function ErrorView() {
  useSessionRedirect();
  const error = useRouteError();
  return <main className="tt-error-page"><h1>Acesso interrompido</h1><p role="alert">{error.message || error.statusText || "Página indisponível."}</p><Link to="/central">Voltar à central</Link></main>;
}

function screen(path, { default: Component, loader, action, shouldRevalidate }) {
  return { path, Component, loader, action, shouldRevalidate };
}

const router = createBrowserRouter([{
  id: "shell",
  loader: shellLoader,
  Component: Layout,
  ErrorBoundary: ErrorView,
  HydrateFallback: () => <p>Carregando arquivo…</p>,
  children: [
    screen("/", login), screen("/central", hub), screen("/perfil", profile),
    screen("/arquivo/:kind", catalog), screen("/campanhas/nova", campaign),
    screen('/campanhas/:id/entrar', joinCampaign),
    screen('/architect', architect), screen('/architect/:id', architectRoom),
    screen('/aria', aria), screen('/aria/cronologia', ariaTimeline), screen('/aria/entidades/:id', ariaEntity), screen('/aria/documentos/:id', ariaEntity),
    screen("/mesa/:id", table), screen("/agentes/novo", agent),
    screen("/ficha/:kind/:id", detail),
    screen("/rituais/novo", ritual), screen("/rituais/:id/editar", ritual),
    screen("/objetos/novo", object), screen("/objetos/:id/editar", object),
    screen("/dinheiro/novo", money), screen("/dinheiro/:id/editar", money),
    screen("/habilidades/novo", ability), screen("/habilidades/:id/editar", ability),
  ],
}]);

export default function FieldArchive() {
  return <RouterProvider router={router} />;
}
