# The Towers · Frontend

Interface do Arquivo de Campo, separada do backend `TheTowers`. Usa Next.js e React Router e mantém as telas de cadastro/login, central, agentes, campanhas, mesa, ameaças, homebrews e perfil.

## Comunicação com a API

Em **Recursos iniciais**, **Facilidade com super habilidade** permite escolher Inteligência (favorece Campo de promone) ou Sabedoria (favorece Capacidade de promones). Ambos os valores de promone começam em zero. A ficha mostra os totais, a prévia da progressão das naturais e as apostas disponíveis por marco de NEX. As escolhas são resolvidas ao salvar a personalização, com 60% de sucesso na opção favorecida e 25% na outra; cada resultado fica registrado no histórico e é reaproveitado se o NEX baixar e voltar a subir.

Cada avanço de 5% de NEX concede +1 em ambas as naturais. Inteligência aumenta Intelecto a cada 5 pontos e Vontade a cada 15; Sabedoria aumenta Vontade a cada 5 e Intelecto a cada 15. As fichas antigas iniciam essa progressão no NEX já salvo. Não apostar mantém o ganho das naturais, mas não concede pontos de promone.

Na ficha, nível é inteiro positivo e NEX varia de 0% a 100% em passos de 5%. A personalização mostra os ajustes que serão aplicados ao salvar: +2 PV e +1 Defesa por nível; +4 PV e +3 Sanidade por 5% de NEX, com reversão ao diminuir. Os valores dos campos de recursos são a base anterior à aplicação desses ajustes. A aba Habilidades permite escolher a trilha e os poderes liberados, incluindo Versatilidade. Habilidades fixas entram e saem automaticamente ao salvar; habilidades manuais e de origem permanecem. A classe personalizada não recebe habilidades automáticas. O backend precisa disponibilizar `GET /api/agent-progression`.

A área **Modelos públicos**, também acessível pelo seletor de catálogo do Homebrew, permite buscar modelos por categoria, classe, trilha e nome. O catálogo inicial contém 104 habilidades das páginas impressas 23–34 do PDF de Ordem Paranormal, com custos, pré-requisitos e referência à página. Use **Copiar para meu Homebrew** para criar uma versão pessoal editável. As habilidades têm telas de criação, edição e exclusão; modelos públicos também podem representar rituais, itens, objetos, tipos de dinheiro e ameaças.

Em um registro próprio, **Publicar como modelo** cria uma cópia disponível para todos os usuários autenticados. A publicação é independente das alterações posteriores no registro pessoal. O frontend requer as rotas `/api/public`, `/api/public/:id` e `/api/public/:id/copy` do backend.

O cadastro de agentes oferece as 26 origens do PDF de Ordem Paranormal e uma opção personalizada. A seleção cadastra automaticamente as duas perícias treinadas (+5) e o poder de origem na ficha. Amnésico pede duas perícias definidas pelo mestre; Engenheiro, Operário e Cultista Arrependido pedem as escolhas do poder. Perícias repetidas com a classe permitem escolher substitutas, e Perito também aceita especialidades treinadas pela origem. Bônus em recursos, dano e efeitos condicionais permanecem descritos nas habilidades para aplicação manual. O backend deve disponibilizar `GET /api/agent-origins` junto de `GET /api/agent-classes`.

Configure `BACKEND_URL` com a origem do backend, por exemplo `http://localhost:3000` ou `https://api.example.com`, sem `/api`. O padrão local é a porta 3000. O servidor Next.js encaminha `/api/:path*` para o backend antes da rota de telas. O cliente mantém URLs relativas e envia o token Bearer, sem precisar de CORS no navegador.

Não configure MongoDB nem copie segredos do backend para este repositório. O frontend depende apenas da API HTTP; não importa arquivos do outro repositório.

## Campanhas e convidados

A campanha abre em `/mesa/:id`, organizada nas abas **Informações**, **Agentes**, **Rolagens** e, para o mestre, **Convidados**. Informações reúne descrição, período, dificuldade e totais dos vínculos. Agentes mostra nomes, classe, patente e jogador; cada cartão abre a ficha correspondente. Participantes podem vincular agentes próprios; somente o mestre pode desvincular agentes ou remover convidados. Fichas de outros participantes são somente leitura.

Em **Convidados**, o mestre gera e copia um link válido por 24 horas. Gerar outro link invalida o anterior. O código fica no fragmento `#codigo=`, fora da URL enviada ao servidor. Ao abrir o link, o convidado faz login e precisa selecionar um agente próprio antes de entrar; se criar um agente nesse percurso, retorna ao convite. O retorno pendente fica no `sessionStorage`, validado para aceitar somente o caminho interno de convite. A seleção permite pesquisar e paginar os agentes da conta.

O frontend requer `GET /api/campaigns/:id/agents` e `POST /api/campaigns/:id/invites/preview`. O aceite envia `{ code, agent }` a `POST /api/campaigns/:id/join`; os dois projetos precisam acompanhar esse contrato. URLs antigas `/ficha/campaigns/:id` abrem a mesma tela organizada.

## The Architect

A Central possui a entrada **The Architect** (`/architect`). Selecione um agente próprio, defina modalidade, ambientação, dificuldade e orçamento e crie uma sala. O cânone começa vazio. A sala (`/architect/:id`) reúne narrativa, jogadores, ficha de jogo, inventário, missões, NPCs, dados, rodadas e chat. O administrador gera convites, gerencia participantes, pausa/retoma gerações, recupera rodadas/snapshots e acompanha o consumo. As fichas de jogo são independentes das fichas originais.

O chat não chama a IA e preserva o rascunho durante as atualizações de cinco segundos. Modos síncronos reúnem as ações numa única resolução coletiva; o modo assíncrono confirma os acontecimentos pela ordem do servidor. Histórico e chat continuam disponíveis quando a geração está pausada ou limitada. Textos recebidos são exibidos como texto React, sem interpretar HTML.

A página de conexão mantém OAuth desativado enquanto o backend não possuir aprovação e configuração oficiais. O login do TheTowers continua independente. Percentuais de franquia são medições manuais, identificadas como tais, com link para as configurações oficiais do ChatGPT. Nenhuma chave ou token OpenAI pertence ao frontend.

O backend deve disponibilizar `/api/architect` e as extensões dos convites existentes; use o mesmo branch da funcionalidade nos dois projetos. A documentação completa está em `TheTowers/docs/the-architect.md` no repositório backend. Execute `npm test` e `npm run build` para validar esta interface. Nenhum deploy é feito por esses comandos.

## Estrutura

- `pages/`: entrada Next.js, estilos globais e acesso direto às telas.
- `ui/`: navegação React Router, telas, estilos e cliente HTTP.
- `examples/agent.json`: modelo local usado pelo formulário e pela mesa. Mantenha compatível com os contratos do backend.
- `next.config.mjs`: encaminhamento de `/api` para `BACKEND_URL`.

## Produção

Configure `BACKEND_URL` com a origem HTTPS do backend **antes do build** e execute:

```sh
npm run build
npm start
```

O servidor local de produção usa a porta 3001. Para outra porta, execute `npx next start --port 4000`.
Publique este repositório como um projeto Next.js separado. Alterar `BACKEND_URL` requer novo build/deploy. O encaminhamento exige um servidor Next.js; exportação estática não é suportada por esta configuração.

Após iniciar os dois projetos, valide cadastro/login, edição de perfil, criação de agente/campanha e rolagem na mesa. Recarregue uma URL interna para conferir o acesso direto às telas.

## Dossiê de personagem

### Proteção de edições

Os formulários de objetos, habilidades, rituais e tipos de dinheiro e o dossiê enviam a revisão da versão que o usuário abriu. Quando outra aba salva primeiro, a API recusa a cópia antiga e o formulário mantém seu rascunho. Use **Comparar com versão salva**: campos alterados independentemente são reunidos; campos sobrepostos e listas exigem escolher qual valor manter. **Reaplicar alterações para revisar** preenche um novo rascunho, que ainda precisa ser salvo. A comparação não autoriza sobrescrever uma terceira alteração posterior.

É possível baixar o rascunho no painel de conflito. Ao navegar com alterações pendentes, a interface pede confirmação; ao recarregar ou fechar a aba, usa o aviso nativo do navegador. O rascunho fica em memória, sem gravação automática no armazenamento do navegador; os avisos dependem do suporte do navegador e não substituem salvar ou baixar a cópia. Cancelar um conflito no dossiê pede confirmação antes de descartar o rascunho e carregar os dados salvos.

A publicação deste frontend deve acompanhar o backend que exige `If-Match` em salvamentos/exclusões e retorna `revision`. O cliente HTTP nunca busca uma revisão nova para reenviar silenciosamente dados antigos.

Agentes e ameaças exibem atributos, recursos, defesa e perícias em uma ficha responsiva. A interface reutiliza a paleta vinho, os destaques vermelhos e os estilos de painéis, botões e campos da página inicial. O proprietário pode personalizar a identificação, os valores e os bônus, ajustar vida e determinação e cadastrar ataques, habilidades, rituais e itens. Ao clicar em Personalização, os campos ficam editáveis na própria visualização do dossiê. O botão Salvar aparece à direita de Personalização e aplica o rascunho completo; Cancelar descarta as alterações. Novos registros e remoções feitos durante a personalização também aguardam esse salvamento. Fichas compartilhadas são somente leitura.

Os dados adicionais são salvos em `habilities.extras.dossier`, pela rota PUT já existente. Os valores de treino e outros bônus são somados em `habilities.lasts` para manter a mesa compatível. As oito habilidades do círculo vêm diretamente de `habilities.main` (cinco principais) e `habilities.naturals` (três naturais). Os recursos leem e salvam os máximos em `atributes.pv`, `dp`, `shield`, `defense`, `sanity` e `ammo`, e os atuais nas respectivas chaves `current-*`. Armadura (`shield`) e defesa (`defense`) são recursos distintos. Fichas antigas usam os máximos como atuais quando não há valor atual explícito; os valores de vida e determinação salvos pelo dossiê anterior são migrados no próximo salvamento quando não existem campos atuais no modelo. Os campos nativos têm prioridade, inclusive valores zero e negativos. A imagem do círculo fica em `public/images/character-circle.png`.

Os testes do dossiê usam `1d20 + bônus`, como a mesa atual; o atributo da perícia é informativo. Ataques permitem bônus e expressões de dano, como `2d6+3`. Rolagens do dossiê são locais e não entram no histórico da campanha.

## Objetos de inventário

Na Central, abra **Homebrew** e filtre a categoria **Objetos**, com busca por nome e paginação. Use **Criar objeto**, preencha os dados de identificação, estado, recursos, danos e benefícios e salve. Ao abrir um objeto, os botões **Editar objeto** e **Excluir objeto** usam o CRUD de `/api/objects`. A exclusão pede confirmação e a API impede excluir objetos ainda vinculados a fichas. O acesso antigo por `/arquivo/objects` continua disponível.

Na aba **Inventário** das fichas, **Novo objeto** cria uma entrada com todos os campos do modelo base. As entradas podem ser editadas e excluídas; notas antigas são preservadas e podem ser complementadas ao editar. Fora da Personalização, as alterações são salvas imediatamente. Durante a Personalização, aplique as alterações da entrada e depois salve a ficha; Cancelar descarta o rascunho.

Em **Objetos vinculados**, pesquise um objeto do catálogo e clique em **Vincular objeto**. A ficha exibe seus dados e permite abrir o registro ou **Desvincular objeto**. Desvincular remove apenas a referência; para excluir o registro, salve a desvinculação em todas as fichas e use a exclusão no catálogo. Esses vínculos também respeitam o salvamento e cancelamento da Personalização. Fichas compartilhadas são somente leitura.

Os campos obrigatórios seguem o modelo da API: nome, descrição, idade/tempo de existência, formação/fabricação, estado do objeto e descrição/estado dos benefícios. Os campos opcionais vazios são omitidos; zero, valores negativos e frações são preservados nos campos numéricos. Os testes de objetos cobrem a conversão do formulário, validação, permissões, proteção de vínculos e compatibilidade com inventários antigos.

## Tipos de dinheiro e quantias

O **Homebrew** reúne objetos, tipos de dinheiro e os cadastros anteriores. O filtro **Tipos de dinheiro** lista os tipos cadastrados. Use **Criar tipo de dinheiro** para informar nome e descrição; a consulta do tipo permite editar ou excluir. A quantidade é individual de cada personagem. A consulta unificada usa o campo `kind` dos resultados para abrir o detalhe correto, sem duplicar registros entre catálogos.

Na aba **Inventário**, a seção **Dinheiro do personagem** permite **Adicionar dinheiro**: pesquise um tipo cadastrado, selecione-o e informe a quantidade. Use **Editar quantia** para atualizar o valor ou **Remover dinheiro** para retirar o vínculo da ficha. Zero e valores fracionários são aceitos; quantidades negativas são rejeitadas. Vínculos antigos aparecem com **Quantidade não informada** até receberem um valor.

Fora da Personalização, as alterações usam `PUT` ou `DELETE /api/money/{tipoId}/balance`, com o ID e tipo da ficha; o controller atualiza apenas o dinheiro desse personagem. Durante a Personalização, **Adicionar quantia** ou **Aplicar quantia** prepara o rascunho: clique em **Salvar** na ficha para persistir ou **Cancelar** para descartá-lo. O salvamento da ficha fica desabilitado enquanto o formulário de quantia estiver aberto. As quantidades ficam em `habilities["money-balances"]`, associadas aos tipos de `habilities.money`.

Tipos em uso por qualquer ficha não podem ser excluídos do Homebrew; primeiro remova os vínculos e salve as fichas. A API exige propriedade tanto do personagem quanto do tipo para alterar quantias. Fichas compartilhadas exibem quantidades em modo somente leitura e não revelam cadastros de tipos privados aos quais o visitante não tem acesso.

## Rituais

Em **Homebrew**, filtre a categoria **Rituais** e use **Criar ritual**. O formulário (`/rituais/novo`) inclui nome, descrição, elementos separados por vírgula, área, círculo, execução, alcance, efeito, resistências, dados base e dados finais máximos. Ao abrir o ritual, use **Editar ritual** ou **Excluir ritual**; a exclusão pede confirmação. Os dados usam o CRUD autenticado de `/api/homebrews`, com `category: "ritual"`, e só o proprietário pode alterá-los.

A aba **Rituais** das fichas de agentes e ameaças também permite adicionar, editar e remover entradas com todos esses campos. Fora da Personalização, a alteração é salva imediatamente; durante a Personalização, use **Aplicar alterações** no ritual e depois **Salvar** na ficha. Cancelar a Personalização descarta o rascunho. Fichas compartilhadas continuam somente leitura. Rituais já existentes podem ser abertos e complementados sem migração.

Dados base e dados finais máximos são quantidades inteiras não negativas, como `2` e `6`, e o máximo final não pode ficar abaixo da base. Esses campos registram os limites do ritual; não executam rolagens automaticamente. Execute `npm test` para validar a leitura de rituais antigos, os formulários e a preservação dos dados nas fichas.

### Validade da sessão

A sessão permanece válida por 24 horas desde o login, sem temporizador de inatividade ou sinais periódicos de atividade. O logout manual continua disponível; uma sessão inválida ou vencida no servidor exige novo login. O navegador descarta os metadados antigos de inatividade ao carregar a correção.

## Identidade visual

A interface usa o Design System Gothic Futurism. Consulte [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) para tokens, componentes e testes; [ART_DIRECTION.md](ART_DIRECTION.md) para auditoria e direção artística; [ICONOGRAPHY.md](ICONOGRAPHY.md) e [ASSET_CREDITS.md](ASSET_CREDITS.md) para ícones e licenças. Os resultados e limites da validação estão em [VISUAL_REVIEW.md](VISUAL_REVIEW.md).
