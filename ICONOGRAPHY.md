# Iconografia

`ui/design/icon-registry.js` centraliza identificador, biblioteca, descrição, URL local, autoria e licença. `ui/components/Icon.jsx` mantém importações nomeadas de Lucide, sem importação dinâmica de toda a biblioteca. Dimensões: auxiliar 16, ação 20, navegação 24, cabeçalho 32, destaque 48 px. Cor padrão: `currentColor`; traço Lucide: 1.7.

Uso:

```jsx
<Icon name="search" />
<Button icon="save">Salvar</Button>
<Button type="button" aria-label="Fechar painel" icon="close" />
```

Não dê `label` a um ícone que apenas acompanha um texto já suficiente: isso duplicaria o anúncio. Use `label` quando a imagem transmitir informação independente. O botão pai de uma operação sem texto deve ter `aria-label`.

Game-icons é reservado à mecânica: Força, Agilidade, Intelecto, Inteligência, Sabedoria, Vontade, vida, determinação, defesa, armadura, sanidade, munição, habilidades e rituais. Os oito SVGs locais são de Lorc e têm créditos em `ASSET_CREDITS.md` e no rodapé do aplicativo. O CSS usa máscaras monocromáticas, sem executar SVG de origem externa no DOM. Nenhum SVG fornecido por usuários é aceito por esse registro.

`existance` e conceitos autorais ainda sem símbolo aprovado usam o fallback genérico `unknown`; isso não define uma representação canônica de Existência, promones, Torians ou torres. Para adicionar símbolos exclusivos, inclua somente arquivos locais revisados, sua licença/autoria e um identificador estável no registro. Não derive significados pela aparência.

O adaptador `Button` reconhece verbos operacionais conservadoramente. Em gráficos ou conteúdos narrativos, use `icon={false}` para que um título não seja interpretado como comando. Abas e categorias recebem o identificador explícito, mantendo a mesma semântica em todas as telas.
