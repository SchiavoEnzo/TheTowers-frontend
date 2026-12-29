# Design System · Gothic Futurism

## Estrutura

`ui/tokens.css` é a fonte dos tokens e das declarações WOFF2. `ui/style.css` preserva a geometria dos módulos e fornece os estilos HTML de base. `ui/dossier.css` mantém o diagrama e a ficha. `ui/gothic.css` organiza o shell, os componentes reutilizáveis e suas adaptações responsivas. As folhas entram nessa ordem em `pages/_app.jsx`; `pages/_document.jsx` declara `lang="pt-BR"`.

## Tokens

| Papel | Token | Valor |
|---|---|---|
| Fundo | `--background` | `#0B090B` |
| Superfícies | `--surface`, `--surface-secondary`, `--surface-elevated` | `#171416`, `#242126`, `#30292D` |
| Identidade | `--primary`, `--primary-hover`, `--primary-dark` | `#992B3A`, `#BA3B4D`, `#59151F` |
| Texto | `--text`, `--text-muted` | `#E8E1D6`, `#A7A2A0` |
| Borda de composição | `--line` | `#3D363C` |
| Borda de controles | `--input-border` | `#827982` |
| Links e seleção | `--accent` | `#DCA5AE` |
| Prata funcional | `--secondary-accent` | `#A3ADB8` |
| Sucesso | `--success` | `#7DB798` |
| Aviso | `--warning` | `#C49A58` |
| Perigo | `--danger` | `#F17D88` |
| Informação | `--information` | `#91B0D0` |

Prata, sucesso, perigo e informação foram clareados em relação à proposta para alcançar contraste AA também na superfície elevada. Contornos de controles usam uma cor mais clara que os divisores decorativos. Os testes verificam texto em todos os quatro fundos, texto sobre os três carmesins e bordas de controles. Desabilitados têm opacidade `.55`, estado nativo e cursor próprio; não devem carregar informação essencial exclusiva.

Espaçamento: 4, 8, 12, 16, 20, 24, 32, 40, 48 e 64 px. Borda: 1 px. Raio: 2 px. Transições: 140/200 ms, limitadas a propriedades específicas. Camadas: cabeçalho 10, recuperação de edição 100. Quebras de composição: 1600/1200 px; navegação móvel em 1024 px; composição compacta em 680 px. Os módulos existentes conservam suas quebras próprias quando necessárias à ficha.

## Tipografia e carregamento

Inter variável é a família funcional; Cinzel variável serve aos títulos. Ambas têm preload. IBM Plex Mono 400 e Cormorant Garamond 400 são carregadas pelo uso, sem preload. Total dos quatro arquivos: aproximadamente 110 KiB. Todos usam `font-display: swap`, fallback local e subset Latin que atende o português. Outros alfabetos recorrem ao fallback; acrescentar subset somente quando necessário.

## Componentes

- `AppShell`: cabeçalho, navegação por operação, perfil, encerramento de sessão, atalho para o conteúdo e anúncio de navegação. Recebe o perfil pelo loader existente da API; o acesso a Ária depende da capability do backend. Menu móvel é `details/summary`, operável por teclado.
- `Icon`: registro semântico único; ícone decorativo por padrão. `label` transforma o símbolo em imagem acessível. Tamanhos 16/20/24/32/48 px, traço Lucide 1.7.
- `Button`: adaptador do botão HTML nativo. Preserva `type`, `form`, `name/value`, `disabled`, `ref` e eventos. Ícones inferidos apenas por verbos operacionais conhecidos; `icon` permite definir ou desativar a inferência. Um ícone já presente não é duplicado. Não impõe `type="button"`: formulários preservam seus submitters.
- `PageHeading`, `ModuleCard`, `EmptyState`, `StatusMessage`: padrões de cabeçalho, acesso a módulo, ausência de registros e mensagens semânticas.
- HTML: campos, select, checkbox, radio, tabelas, details, alertas e foco compartilham a fundação. Controles usuais têm altura mínima de 44 px. A ficha compacta conserva controles especializados e alvos próximos ao diagrama.

Botões padrão são neutros. O envio principal de formulário e `.primary` usam carmesim; `.secondary` permanece neutro; `.danger` recebe rótulo, ícone e contorno de perigo. Abas usam estado ARIA e linha de seleção. Nunca diferencie sucesso/erro somente por cor. Botões apenas com ícone exigem nome acessível; não substitua rótulos úteis por símbolos.

Os formulários e painéis de recuperação de rascunho não foram reimplementados. O adaptador de botão encaminha as refs usadas pelo foco do diálogo de alterações não salvas. A proteção de revisão `If-Match` é mantida.

## Validação reproduzível

```sh
npm ci
npm test
npm run build
npm start
```

Verificação adicional de navegador, em outro terminal, com dependências opcionais fora do projeto:

```sh
npm install --prefix /tmp/thetowers-ui-tools playwright-core @axe-core/playwright
UI_TEST_TOOLS=/tmp/thetowers-ui-tools/node_modules \
UI_TEST_CHROMIUM=/caminho/para/chromium \
UI_TEST_URL=http://127.0.0.1:3001 \
UI_TEST_OUTPUT=/tmp/thetowers-ui-report \
node test-support/gothic-browser.mjs
```

O runner intercepta `/api/` com fixtures locais, gera capturas e `verification.json`, testa envio, pesquisa, rolagens, edição versionada, proteção de rascunhos, conflitos, cronologia, campanhas, chat e navegação móvel. Nenhuma chamada de IA é feita. Não use os tokens e usuários fictícios fora do runner. Fontes e ícones são servidos normalmente para detectar problemas reais de carregamento.

A auditoria automatizada usa as regras WCAG A/AA disponibilizadas pelo axe, incluindo WCAG 2.2 AA. As verificações de 360, 390 e 768 px cobrem overflow de nove telas principais. O desktop usa 1440 px. Respeita-se `prefers-reduced-motion`; não há efeitos contínuos.
