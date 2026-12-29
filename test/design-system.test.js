import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { iconRegistry, iconDefinition, actionIcon } from '../ui/design/icon-registry.js';
const css = readFileSync(new URL('../ui/tokens.css', import.meta.url), 'utf8');
const color = name => css.match(new RegExp(`--${name}: (#[a-f0-9]{6})`, 'i'))?.[1];
function luminance(hex) { return hex.slice(1).match(/../g).map(c => parseInt(c, 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0); }
function contrast(a,b) { const values=[luminance(a),luminance(b)].sort((a,b)=>b-a);return (values[0]+.05)/(values[1]+.05); }
test('cores funcionais e botões preservam contraste AA nos níveis de superfície',()=>{
  for (const foreground of ['text','text-muted','accent','success','warning','danger','information'])
    for(const background of ['background','surface','surface-secondary','surface-elevated'])
      assert.ok(contrast(color(foreground),color(background))>=4.5,`${foreground}/${background}: ${contrast(color(foreground),color(background)).toFixed(2)}`);
  for(const background of ['primary','primary-hover','primary-dark'])assert.ok(contrast(color('on-primary'),color(background))>=4.5);
  for(const background of ['background','surface','surface-secondary'])assert.ok(contrast(color('input-border'),color(background))>=3);
});
test('ícones especializados são locais, seguros e acessíveis pelo registro; ações têm fallback',()=>{
  assert.equal(iconDefinition('simbolo-autoral-futuro').source,'lucide');
  for(const icon of Object.values(iconRegistry))if(icon.source==='game-icons') {
    const svg=readFileSync(new URL('../public'+icon.src,import.meta.url),'utf8');assert.match(svg,/<svg\b/);assert.doesNotMatch(svg,/<script|foreignObject|\bon\w+=|https?:\/\/.*(?:href|src)=/i);assert.equal(icon.license,'CC BY 3.0');
  }
  assert.equal(actionIcon('Excluir objeto'),'remove');assert.equal(actionIcon('Salvar rascunho'),'save');assert.equal(actionIcon('Pesquisar'),'search');assert.equal(actionIcon('Era de Ária'),null);
  for(const family of ['inter-latin-wght-normal','cinzel-latin-wght-normal','ibm-plex-mono-latin-400-normal','cormorant-garamond-latin-400-normal'])assert.ok(existsSync(new URL(`../public/fonts/${family}.woff2`,import.meta.url)));
});
