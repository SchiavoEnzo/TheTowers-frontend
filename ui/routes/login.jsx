import React from "react";
import { Form, redirect, useActionData, useLoaderData, useNavigation } from "react-router";
import { api } from "../api";
import { pendingInvitation } from '../components/campaign.js';
import { beginSession, readSession, sessionExpired } from '../session.js';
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
    const { token } = await api("auth/login", "POST", { email, password });
    beginSession(token);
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
    <section>
      <small>PROTOCOLO 01　/　IDENTIFICAÇÃO</small>
      <h1>The Towers</h1>
      <p>Entre para consultar suas fichas e preparar a próxima sessão.</p>
      {expired && <p role="status">Sua sessão expirou. Entre novamente.</p>}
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
        {error && <p role="alert">{error}</p>}
        <div>
          <button disabled={busy} name="mode" value="login">
            Entrar
          </button>{" "}
          <button
            className="secondary"
            disabled={busy}
            name="mode"
            value="register"
          >
            Criar conta
          </button>
        </div>
      </Form>
    </section>
  );
}
