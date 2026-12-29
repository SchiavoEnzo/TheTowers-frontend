import Icon from '../components/Icon.jsx';
import React, { useEffect, useState } from 'react';
import { Link, redirect, useActionData, useLocation, useNavigate, useNavigation, useParams } from 'react-router';
import { readSession } from '../session.js';
import { api } from '../api';
import CampaignAgentPicker from '../components/CampaignAgentPicker.jsx';
import { campaignDate, clearInvitation, invitationPath, pendingInvitation, rememberInvitation } from '../components/campaign.js';

export async function action({ params, request }) {
  const form = await request.formData();
  try {
    await api(`campaigns/${encodeURIComponent(params.id)}/join`, 'POST', { code: form.get('code'), agent: form.get('agent') });
    clearInvitation(); return redirect(`/mesa/${params.id}?aba=agentes`);
  } catch (failure) { if (failure instanceof Response) throw failure; return failure.message; }
}
export default function JoinCampaign() {
  const { id } = useParams(), { hash } = useLocation(), navigate = useNavigate();
  const pending = pendingInvitation();
  const effectiveHash = hash || (pending?.startsWith(`/campanhas/${id}/entrar#`) ? pending.slice(pending.indexOf('#')) : '');
  const code = new URLSearchParams(effectiveHash.slice(1)).get('codigo');
  const [preview, setPreview] = useState(null);
  const error = useActionData(), busy = useNavigation().state !== 'idle';
  useEffect(() => {
    let active = true, path;
    try { path = invitationPath(id, code); }
    catch {
      clearInvitation(); setPreview({ code, error: 'Este link de convite está incompleto. Peça um novo link ao mestre.' });
      return;
    }
    rememberInvitation(path);
    if (!readSession()) { navigate('/', { replace: true }); return; }
    api(`campaigns/${id}/invites/preview`, 'POST', { code }).then((invite) => {
      if (active) setPreview({ ...invite, code });
    }).catch((failure) => {
      if (!active) return;
      if (failure instanceof Response) navigate('/', { replace: true });
      else { clearInvitation(); setPreview({ code, error: failure.message }); }
    });
    return () => { active = false; };
  }, [id, code, navigate]);
  const invite = preview?.code === code ? preview : null;
  if (!invite) return <p role="status">Consultando convite…</p>;
  return <>
    <Link to="/arquivo/campaigns" onClick={clearInvitation}><Icon name="back" size="auxiliary" /> Campanhas</Link>
    <h1>{invite.name ? `Convite: ${invite.name}` : 'Convite de campanha'}</h1>
    {invite.error ? <p role="alert">{invite.error}</p> : <>
      <p className="campaign-description">{invite.description}</p>
      <p>Escolha um agente seu para entrar nesta campanha. O convite vale até {campaignDate(invite.expires)}.</p>
      <CampaignAgentPicker busy={busy} submitLabel="Entrar na campanha" action={invitationPath(id, invite.code)}>
        <input type="hidden" name="code" value={invite.code} />
      </CampaignAgentPicker>
      <p>Ainda não tem um agente? <Link to="/agentes/novo">Criar agente e voltar ao convite</Link>.</p>
    </>}
    {error && <p role="alert">{error}</p>}
  </>;
}
