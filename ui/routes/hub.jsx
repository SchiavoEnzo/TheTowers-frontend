import React from 'react';
import { Link, redirect, useLoaderData } from 'react-router';
import { endSession } from '../session.js';
import { api } from '../api';
import Icon from '../components/Icon.jsx';
import { ModuleCard } from '../components/VisualSystem.jsx';
export const loader = () => api('profile');
export async function action() {
  await api('auth/logout', 'POST');
  endSession();
  return redirect('/');
}
export default function Hub() {
  const { profile, email, capabilities = [] } = useLoaderData();
  return <article className="tt-hub">
    <section className="tt-hub-hero"><div><small className="tt-eyebrow">Central de operações</small><h1>Arquivo<br />de campo</h1><p>Personagens, histórias e conhecimento.<br />O próximo capítulo começa nas suas decisões.</p><div className="tt-operator"><Icon name="profile" />{profile.name || email}</div>
      <div className="tt-actions"><Link className="tt-button primary" to="/agentes/novo"><Icon name="add" />Criar agente</Link><Link className="tt-button secondary" to="/arquivo/campaigns"><Icon name="campaigns" />Abrir campanhas</Link></div></div>
      <div className="tt-brand-monument" aria-hidden="true"><div className="tt-monument-frame"><img src="/towers-icon.svg" width="112" height="112" alt="" /></div><span>THE TOWERS</span></div>
    </section>
    <section className="tt-module-section"><div className="tt-section-title"><Icon name="campaigns" /><h2>Jogo e narrativa</h2><span>Prepare a próxima sessão</span></div><div className="tt-module-grid">
      <ModuleCard to="/arquivo/agents" icon="agents" title="Agentes" meta="Personagens">Fichas, atributos, equipamentos e progressão.</ModuleCard>
      <ModuleCard to="/arquivo/campaigns" icon="campaigns" title="Campanhas" meta="Mesas">Participantes, personagens e rolagens compartilhadas.</ModuleCard>
      <ModuleCard to="/architect" icon="architect" title="The Architect" meta="Narrador · IA">Uma história persistente construída em conjunto.</ModuleCard>
    </div></section>
    <section className="tt-module-section"><div className="tt-section-title"><Icon name="homebrews" /><h2>Criação e consulta</h2><span>Seus recursos de jogo</span></div><div className="tt-module-grid">
      <ModuleCard to="/arquivo/threats" icon="threats" title="Ameaças">Consulte e prepare os desafios das suas campanhas.</ModuleCard>
      <ModuleCard to="/arquivo/homebrews" icon="homebrews" title="Homebrew">Habilidades, rituais, objetos e criações próprias.</ModuleCard>
      <ModuleCard to="/arquivo/public" icon="public" title="Modelos públicos">Explore os modelos disponíveis para copiar.</ModuleCard>
    </div></section>
    {capabilities.includes('aria:admin') && <section className="tt-module-section"><div className="tt-section-title"><Icon name="aria" /><h2>O mundo de Ária</h2><span>Administração do universo</span></div><div className="tt-module-grid tt-world-grid">
      <ModuleCard to="/aria" icon="aria" title="Arquivo de Ária" meta="The Towers · Ária">Preserve entidades, documentos, imagens e relações.</ModuleCard>
      <ModuleCard to="/aria/cronologia" icon="calendar" title="Linha cronológica" meta="História">Explore os períodos e seus acontecimentos em um único eixo.</ModuleCard>
    </div></section>}
  </article>;
}
