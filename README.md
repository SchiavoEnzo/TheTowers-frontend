# The Towers · Frontend

Interface do Arquivo de Campo, separada do backend `TheTowers`. Usa Next.js e React Router e mantém as telas de cadastro/login, central, agentes, campanhas, mesa, ameaças, homebrews e perfil.

## Comunicação com a API

Configure `BACKEND_URL` com a origem do backend, por exemplo `http://localhost:3000` ou `https://api.example.com`, sem `/api`. O padrão local é a porta 3000. O servidor Next.js encaminha `/api/:path*` para o backend antes da rota de telas. O cliente mantém URLs relativas e envia o token Bearer, sem precisar de CORS no navegador.

Não configure MongoDB nem copie segredos do backend para este repositório. O frontend depende apenas da API HTTP; não importa arquivos do outro repositório.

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

Agentes e ameaças exibem atributos, recursos, defesa e perícias em uma ficha responsiva. A interface reutiliza a paleta vinho, os destaques vermelhos e os estilos de painéis, botões e campos da página inicial. O proprietário pode personalizar a identificação, os valores e os bônus, ajustar vida e determinação e cadastrar ataques, habilidades, rituais e itens. Ao clicar em Personalização, os campos ficam editáveis na própria visualização do dossiê. O botão Salvar aparece à direita de Personalização e aplica o rascunho completo; Cancelar descarta as alterações. Novos registros e remoções feitos durante a personalização também aguardam esse salvamento. Fichas compartilhadas são somente leitura.

Os dados adicionais são salvos em `habilities.extras.dossier`, pela rota PUT já existente. Os valores de treino e outros bônus são somados em `habilities.lasts` para manter a mesa compatível. As oito habilidades do círculo vêm diretamente de `habilities.main` (cinco principais) e `habilities.naturals` (três naturais). Os recursos leem e salvam os máximos em `atributes.pv`, `dp`, `shield`, `defense`, `sanity` e `ammo`, e os atuais nas respectivas chaves `current-*`. Armadura (`shield`) e defesa (`defense`) são recursos distintos. Fichas antigas usam os máximos como atuais quando não há valor atual explícito; os valores de vida e determinação salvos pelo dossiê anterior são migrados no próximo salvamento quando não existem campos atuais no modelo. Os campos nativos têm prioridade, inclusive valores zero e negativos. A imagem do círculo fica em `public/images/character-circle.png`.

Os testes do dossiê usam `1d20 + bônus`, como a mesa atual; o atributo da perícia é informativo. Ataques permitem bônus e expressões de dano, como `2d6+3`. Rolagens do dossiê são locais e não entram no histórico da campanha.
