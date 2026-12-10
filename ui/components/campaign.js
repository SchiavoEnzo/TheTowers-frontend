const invitationKey = 'torres.pendingInvitation';
const invitationPattern = /^\/campanhas\/[a-f0-9]{24}\/entrar#codigo=[a-f0-9]{64}$/;

export function invitationPath(id, code) {
  const path = `/campanhas/${id}/entrar#codigo=${code}`;
  if (!invitationPattern.test(path)) throw new Error('Convite inválido.');
  return path;
}
export function rememberInvitation(path) {
  if (invitationPattern.test(path)) sessionStorage.setItem(invitationKey, path);
}
export function pendingInvitation() {
  const path = sessionStorage.getItem(invitationKey);
  return invitationPattern.test(path ?? '') ? path : null;
}
export function clearInvitation() { sessionStorage.removeItem(invitationKey); }
export function campaignTab(value, canManage) {
  return ['informacoes', 'agentes', 'rolagens', ...(canManage ? ['convidados'] : [])].includes(value) ? value : 'informacoes';
}
export function campaignDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Não informado' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
export function addAgentOptions(previous, page, excluded = []) {
  const ids = new Set(excluded);
  return [...new Map([...previous, ...page].filter(({ _id }) => !ids.has(_id)).map((record) => [record._id, record])).values()];
}
