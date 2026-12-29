import Button from '../components/Button.jsx';
import React from "react";
import Icon from "../components/Icon.jsx";
import { StatusMessage } from "../components/VisualSystem.jsx";
import { Form, redirect, useActionData, useLoaderData, useNavigation } from "react-router";
import { api } from "../api";
import { beginSession, readSession, sessionExpired } from '../session.js';
import { pendingInvitation } from '../components/campaign.js';
export function loader() {
  if (readSession()) throw redirect(pendingInvitation() || "/central");
  return { expired: sessionExpired() };
}
export async function action({ request }) {
  const { email, password, mode } = Object.fromEntries(
    await request.formData(),
  );
  try {
    if (mode === "register")
      await api("auth/register", "POST", { email, password });
    beginSession(await api("auth/login", "POST", { email, password }));
  } catch (e) {
    return e.message;
  }
  return redirect(pendingInvitation() || "/central");
}
export default function Login() {
  const { expired } = useLoaderData();
  const error = useActionData(),
    busy = useNavigation().state !== "idle";
  return (
    <section className="tt-login"><div className="tt-login-story"><img src="/towers-icon.svg" width="64" height="64" alt="" /><small className="tt-eyebrow">The Towers · Arquivo de campo</small>
      <h1>Histórias que<br />deixam marcas.</h1><p>Personagens, campanhas e as memórias de Ária.<br />Entre no arquivo do universo The Towers.</p></div><div className="tt-login-access"><Icon name="lock" size="heading" /><h2>Acesse o arquivo</h2>
      <p>Entre para consultar suas fichas e preparar a próxima sessão.</p>
      {expired && <StatusMessage tone="warning">Sua sessão expirou. Entre novamente.</StatusMessage>}
      <Form method="post">
        <label>
          E-mail
          <input required type="email" name="email" autoComplete="username" />
        </label>
        <label>
          Senha
          <input
            required
            type="password"
            name="password"
            minLength={10}
            maxLength={128}
          />
        </label>
        <p>Use de 10 a 128 caracteres no cadastro.</p>
        {error && <StatusMessage tone="danger">{error}</StatusMessage>}
        <div>
          <Button disabled={busy} name="mode" value="login">
            Entrar
          </Button>{" "}
          <Button
            className="secondary"
            disabled={busy}
            name="mode"
            value="register"
          >
            Criar conta
          </Button>
        </div>
      </Form></div>
    </section>
  );
}
