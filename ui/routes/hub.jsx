import React from "react";
import { Form, Link, redirect, useLoaderData } from "react-router";
import { endSession } from "../session.js";
import { api, catalogs } from "../api";
export const loader = () => api("profile");
export async function action() {
  await api("auth/logout", "POST");
  endSession();
  return redirect("/");
}
export default function Hub() {
  const { profile, email, capabilities = [] } = useLoaderData();
  return (
    <>
      <small>CENTRAL　/　OPERAÇÕES</small>
      <h1>Arquivo de campo</h1>
      <p>Operador · {profile.name || email}</p>
      <nav>
        {capabilities.includes('aria:admin') && <Link to="/aria"><small>THE TOWERS　/　ÁRIA</small><h2>Arquivo de Ária</h2>Explorar e administrar o universo →</Link>}
        <Link to="/architect"><small>NARRADOR　/　IA</small><h2>The Architect</h2>Criar e continuar uma história compartilhada →</Link>
        {Object.entries(catalogs).filter(([key]) => !["objects", "money"].includes(key)).map(([key, label], i) => (
          <Link key={key} to={"/arquivo/" + key}>
            <small>DOSSIÊ　0{i + 1}</small>
            <h2>{label}</h2>Abrir arquivo →
          </Link>
        ))}
      </nav>
      <footer>
        <Link to="/perfil">Meu perfil</Link>
        <Form method="post">
          <button className="secondary">Encerrar sessão</button>
        </Form>
      </footer>
    </>
  );
}
