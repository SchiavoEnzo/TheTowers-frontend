import Button from './Button.jsx';
import { Form, Link, NavLink, Outlet, useLoaderData, useLocation, useNavigation } from 'react-router';
import Icon from './Icon.jsx';
const groups = [
  { label: 'Operações', entries: [['/central', 'central', 'Central'], ['/arquivo/agents', 'agents', 'Agentes'], ['/arquivo/campaigns', 'campaigns', 'Campanhas'], ['/architect', 'architect', 'The Architect']] },
  { label: 'Criação e consulta', entries: [['/arquivo/threats', 'threats', 'Ameaças'], ['/arquivo/homebrews', 'homebrews', 'Homebrew'], ['/arquivo/public', 'public', 'Modelos públicos'], ['/arquivo/objects', 'objects', 'Objetos'], ['/arquivo/money', 'money', 'Dinheiro']] },
];
function Navigation({ admin }) {
  return <nav className="tt-navigation" aria-label="Navegação principal">{[...groups, ...(admin ? [{ label: 'Universo · administração', entries: [['/aria', 'aria', 'Arquivo de Ária'], ['/aria/cronologia', 'calendar', 'Cronologia']] }] : [])].map(group => <div className="tt-nav-group" key={group.label}><small>{group.label}</small>{group.entries.map(([to, icon, label]) => <NavLink end={to === '/aria' || to === '/central'} key={to} to={to}><Icon name={icon} size="navigation" /><span>{label}</span></NavLink>)}</div>)}</nav>;
}
export default function AppShell() {
  const account = useLoaderData(), navigation = useNavigation(), { pathname } = useLocation();
  const admin = account?.capabilities?.includes('aria:admin'), busy = navigation.state !== 'idle';
  return <div lang="pt-BR" className={`tt-shell ${account ? 'is-authenticated' : 'is-public'}`}>
    <a className="tt-skip-link" href="#conteudo">Ir para o conteúdo</a>
    <header className="tt-header"><Link className="tt-brand" to={account ? '/central' : '/'}><img src="/towers-icon.svg" width="36" height="36" alt="" /><span>THE TOWERS<small>Arquivo de campo</small></span></Link>
      {account ? <Link className="tt-account-link" to="/perfil"><Icon name="profile" /><span>{account.profile?.name || 'Meu perfil'}</span></Link> : <span className="tt-header-caption">Identificação de acesso</span>}
    </header>
    {account && <><aside className="tt-sidebar"><Navigation admin={admin} /><div className="tt-sidebar-account"><Link to="/perfil"><Icon name="profile" />Meu perfil</Link><Form method="post" action="/central"><Button className="secondary"><Icon name="logout" />Encerrar sessão</Button></Form></div></aside>
      <details className="tt-mobile-navigation" onClick={(event) => { if (event.target.closest('a')) event.currentTarget.open = false; }}><summary><Icon name="menu" />Menu de navegação<Icon name="expand" size="auxiliary" /></summary><Navigation admin={admin} /><Form method="post" action="/central"><Button className="secondary"><Icon name="logout" />Encerrar sessão</Button></Form></details></>}
    <main id="conteudo" className="tt-main" tabIndex={-1} aria-busy={busy} data-page={pathname.split('/')[1] || 'login'}><Outlet /></main>
    <div className="tt-navigation-status sr-only" role="status">{busy ? navigation.state === 'submitting' ? 'Enviando alterações…' : 'Carregando página…' : ''}</div>
    {busy && <div className="tt-route-progress" aria-hidden="true" />}
    <footer className="tt-site-footer"><span>The Towers · Arquivo de campo</span><details><summary>Créditos visuais</summary><p>Ícones <a href="https://lucide.dev/license" target="_blank" rel="noreferrer">Lucide · ISC</a> e <a href="https://game-icons.net/about.html" target="_blank" rel="noreferrer">Lorc / Game-icons.net · CC BY 3.0</a>. Ícones de RPG adaptados como máscaras monocromáticas. Fontes locais sob <a href="/licenses/README.txt">SIL Open Font License</a>.</p></details></footer>
  </div>;
}
