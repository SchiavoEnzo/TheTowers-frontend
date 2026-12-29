# Relatório da reformulação visual

## Resultado

Base `ea8b47f`, branch `feat/gothic-futurism`. A central, a identificação, os catálogos, os formulários, os dossiês, as campanhas, The Architect e Ária compartilham a fundação Gothic Futurism. A navegação apresenta somente rotas existentes. Ária continua restrita à capability administrativa fornecida pelo backend.

Nenhum arquivo de backend, contrato de API, cálculo de RPG ou registro de banco foi alterado. O símbolo e o círculo de atributos autorais foram preservados. A cronologia permanece em um eixo horizontal; suas cores explícitas anteriores foram mantidas como exceção documentada.

## Arquivos e decisões

- Fundação: `ui/tokens.css`, `ui/gothic.css`, `ui/style.css` e `ui/dossier.css`.
- Componentes: `AppShell.jsx`, `Icon.jsx`, `Button.jsx`, `VisualSystem.jsx` e `ui/design/icon-registry.js`.
- Entrada: `FieldArchive.jsx`, `_app.jsx` e `_document.jsx`.
- Composições: `hub.jsx`, `catalog.jsx`, `login.jsx`, `CharacterDossier.jsx`, `RecordEditor.jsx`, áreas de Ária e campanhas.
- Demais componentes e rotas com botões passaram a usar o adaptador nativo compartilhado, preservando callbacks e submitters.
- Recursos locais: quatro WOFF2, oito SVGs Game-icons e respectivos avisos em `public/licenses/`.
- Única dependência adicional de runtime: `lucide-react` 1.96.0, travada no lockfile.
- Documentação: `DESIGN_SYSTEM.md`, `ART_DIRECTION.md`, `ICONOGRAPHY.md`, `ASSET_CREDITS.md`.
- Testes: `test/design-system.test.js` e runner opcional `test-support/gothic-browser.mjs`, com fixtures separadas.

A inferência de ícones é limitada a verbos de ações; um título narrativo não define um comando. Os gráficos desativam essa inferência. O botão mantém refs, nomes, valores, estado disabled e vinculação a formulários. Nenhuma proteção de rascunho foi trocada por um mecanismo visual novo.

## Validação concluída

- 15 arquivos de testes automatizados aprovados, incluindo regras existentes e contraste dos tokens.
- Build de produção Next.js concluída.
- 12 cenários de navegador aprovados: login/permissões, pesquisa, círculo e rolagens, edição versionada, conflito 412 e reaplicação, abas de campanha, checkbox da enciclopédia, cronologia, chat sem IA, criação de habilidade, responsividade e movimento reduzido.
- 11 verificações axe nas telas desktop e mobile, sem violações detectadas no conjunto de regras WCAG A/AA selecionado.
- Nove telas verificadas em 360, 390 e 768 px sem overflow do documento. A cronologia mantém sua própria rolagem horizontal.
- Nenhum erro JavaScript. A resposta 412 registrada no relatório é provocada pelo cenário de conflito e tratada pela interface.
- Capturas comparativas da identificação, central, catálogo, dossiê, campanha, Ária, cronologia, lobby e sala The Architect, com dados fictícios.

Os testes de navegador interceptam a API. Não usam usuários reais, não alteram MongoDB e não consomem OpenAI. São verificações de interface/contrato; não demonstram integração autenticada completa com produção.

## Desempenho

Soma dos arquivos JavaScript estáticos comprimidos individualmente por gzip: 340.137 → 350.197 bytes, aproximadamente +3%. CSS: 7.063 → 10.768 bytes. São medidas de artefatos locais, não Core Web Vitals ou tempos de rede reais. Os quatro WOFF2 somam 112.744 bytes; apenas Inter e Cinzel recebem preload, e o navegador carrega as demais famílias conforme o uso.

As fontes são hospedadas pelo próprio projeto. Não há novas solicitações para CDNs de fontes ou imagens. Não foram adicionadas bibliotecas de animação, CSS-in-JS, framework de componentes ou serviços pagos.

## Limitações e próximos passos

A declaração de idioma, os nomes dos controles e um seletor largo no celular foram corrigidos. As regras funcionais e os mecanismos de conflito existentes permanecem sob seus testes originais.

A validação automatizada deve ser complementada com leitor de tela e dispositivos físicos. O roteador ainda importa os módulos existentes em conjunto; um futuro trabalho de desempenho pode avaliar divisão por rotas e carregamento sob demanda do editor Tiptap com métricas reais. A expansão cartográfica permanece um trabalho separado. Símbolos autorais e cores de reinos exigem a definição do autor antes de receber significado canônico.
