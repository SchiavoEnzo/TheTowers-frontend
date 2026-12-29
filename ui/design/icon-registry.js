export const iconSizes = Object.freeze({ auxiliary: 16, action: 20, navigation: 24, heading: 32, feature: 48 });
const lucide = (label) => ({ source: 'lucide', label });
const rpg = (file, label) => ({ source: 'game-icons', src: `/icons/rpg/${file}.svg`, author: 'Lorc', license: 'CC BY 3.0', label });
export const iconRegistry = Object.freeze({
  central: lucide('Central de operações'), agents: lucide('Agentes'), threats: lucide('Ameaças'), campaigns: lucide('Campanhas'),
  architect: lucide('The Architect'), aria: lucide('Arquivo de Ária'), homebrews: lucide('Homebrew'), public: lucide('Modelos públicos'),
  objects: lucide('Objetos'), money: lucide('Dinheiro'), profile: lucide('Perfil'), logout: lucide('Encerrar sessão'),
  search: lucide('Pesquisar'), filter: lucide('Filtrar'), edit: lucide('Editar'), remove: lucide('Excluir'), add: lucide('Adicionar'),
  save: lucide('Salvar'), close: lucide('Fechar'), back: lucide('Voltar'), forward: lucide('Abrir'), menu: lucide('Menu'),
  restore: lucide('Restaurar'), refresh: lucide('Atualizar'), reset: lucide('Zerar'), decrease: lucide('Diminuir'), increase: lucide('Aumentar'),
  settings: lucide('Configurações'), calendar: lucide('Cronologia'), document: lucide('Documento'), media: lucide('Biblioteca visual'),
  relations: lucide('Relações'), canon: lucide('Cânone'), dice: lucide('Rolagem de dados'), check: lucide('Concluído'),
  warning: lucide('Atenção'), info: lucide('Informação'), lock: lucide('Acesso reservado'), loading: lucide('Carregando'),
  expand: lucide('Expandir'), collapse: lucide('Recolher'), inventory: lucide('Inventário'), description: lucide('Descrição'),
  charisma: lucide('Carisma'), willing: rpg('third-eye', 'Vontade'), strengh: rpg('muscle-up', 'Força'), agility: rpg('sprint', 'Agilidade'),
  intelect: rpg('brain', 'Intelecto'), inteligence: rpg('brain', 'Inteligência'), wisdom: rpg('third-eye', 'Sabedoria'),
  pv: rpg('heart-organ', 'Vida'), dp: rpg('magic-swirl', 'Determinação'), shield: rpg('shield-reflect', 'Armadura'),
  defense: rpg('shield-reflect', 'Defesa'), sanity: rpg('brain', 'Sanidade'), ammo: rpg('bullets', 'Munição'),
  rituals: rpg('magic-swirl', 'Rituais'), abilities: rpg('third-eye', 'Habilidades'), attacks: lucide('Combate'),
  unknown: lucide('Símbolo ainda não definido'),
});
// Future authorial symbols are opt-in additions here; generic fallbacks assert no canon.
export function iconDefinition(name) { return iconRegistry[name] || iconRegistry.unknown; }
export function actionIcon(label = '') {
  const text = label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  if (/^(excluir|remover|apagar)/.test(text)) return 'remove';
  if (/^(salvar|registrar|publicar|aplicar|reaplicar|confirmar)/.test(text)) return 'save';
  if (/^(pesquisar|buscar|consultar)/.test(text)) return 'search';
  if (/^(filtrar)/.test(text)) return 'filter';
  if (/^(editar|personalizacao)/.test(text)) return 'edit';
  if (/^(adicionar|criar|novo|nova|gerar|\+)/.test(text)) return 'add';
  if (/^(rolar)/.test(text)) return 'dice';
  if (/^(cancelar|fechar|descartar)/.test(text)) return 'close';
  if (/^(encerrar sessao|desconectar)/.test(text)) return 'logout';
  if (/^(entrar|copiar|abrir|continuar)/.test(text)) return 'forward';
  if (/^(restaurar|recuperar)/.test(text)) return 'restore';
  if (/^(atualizar)/.test(text)) return 'refresh';
  if (/^(carregar)/.test(text)) return 'loading';
  if (/^(zerar)/.test(text)) return 'reset';
  if (/^(diminuir|reduzir)/.test(text)) return 'decrease';
  if (/^(aumentar|ampliar)/.test(text)) return 'increase';
  return null;
}
