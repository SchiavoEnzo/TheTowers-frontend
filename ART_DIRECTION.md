# The Towers · Gothic Futurism

## Diagnóstico e escopo

A auditoria de entrada inventariou os 66 arquivos de interface (`ui/`), as rotas declaradas em `FieldArchive.jsx`, as duas folhas CSS, os entrypoints Pages Router, as dependências e os recursos públicos. Base: commit `ea8b47f`, incluindo a cronologia horizontal já publicada. Branch isolada: `feat/gothic-futurism`.

A aplicação é Next.js 16.4.6 com React 19, React Router 7 e Tiptap. A navegação acontece no cliente; a API passa pelos rewrites existentes. Não houve troca de framework, de editor, de backend, de modelos ou dos contratos das requisições. Não há migração de dados.

Os problemas principais eram seletores globais de cabeçalho/navegação, excesso de botões carmesins, famílias tipográficas inconsistentes, ausência de iconografia compartilhada, pequenas áreas de interação e navegação centrada apenas nos cards da central. Idioma ausente no HTML e nomes acessíveis divergentes do texto visível também foram encontrados e corrigidos na validação.

## Direção

Obsidiana e ferro negro formam superfícies separadas por contornos finos. Carmesim identifica a ação principal e a seleção. Marfim e prata priorizam leitura. Cinzel fornece títulos monumentais; Inter organiza a operação; IBM Plex Mono identifica números e metadados; Cormorant Garamond aparece seletivamente no texto narrativo.

O símbolo original `public/towers-icon.svg` e a imagem `public/images/character-circle.png` foram preservados. A moldura geométrica da central é CSS, não um lugar, uma torre ou um símbolo canônico novo. Não há nomes, números de série, classificações ou estatísticas fictícias decorativas.

A ornamentação fica nos enquadramentos, nas linhas de separação e no diagrama autoral. Não há animação contínua, neon, textura fotográfica ou efeitos luminosos permanentes. A cronologia conserva excepcionalmente seu gradiente vermelho → branco e eixo vermelho → preto, conforme a solicitação anterior do autor.

## Execução incremental

1. Auditoria e isolamento a partir da versão atual da cronologia.
2. Tokens, quatro fontes locais, registro de ícones e componentes compartilhados.
3. Shell com navegação lateral e menu nativo expansível em telas menores; central e identificação.
4. Catálogos, formulários, dossiês, campanhas, The Architect e Arquivo de Ária.
5. Legibilidade, distinção semântica dos estados e ajustes responsivos.
6. Testes existentes, contraste, navegação, acessibilidade automatizada, comparação visual e build.

## Extensões regionais

As páginas podem definir `data-region` e um `--region-accent` aprovado pelo autor, mantendo os tokens e os componentes universais. Nenhuma cor foi atribuída a um reino sem informação autoral; o padrão continua carmesim. Não há novo dado canônico ou campo de banco para essa finalidade nesta alteração.

## Limites

O atlas cartográfico da fase dois não foi criado ou substituído por esta reformulação. Os testes de navegador usam APIs simuladas e registros fictícios; não fazem chamadas à OpenAI nem validam credenciais de produção. Datas desconhecidas e textos canônicos existentes permanecem como estavam. As verificações automáticas de acessibilidade complementam, mas não substituem, testes humanos com leitores de tela e dispositivos reais.
