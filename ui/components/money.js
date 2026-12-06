export function parseMoneyAmount(value) {
  const text = String(value ?? '').trim(), amount = Number(text);
  if (!text || !Number.isFinite(amount) || amount < 0 || amount > Number.MAX_SAFE_INTEGER)
    throw new Error('Informe uma quantidade válida, maior ou igual a zero.');
  return amount;
}

export function moneyTypeFromForm(form) {
  const name = String(form.get('name') ?? '').trim(), desc = String(form.get('desc') ?? '').trim();
  if (!name) throw new Error('Preencha o nome do tipo de dinheiro.');
  if (name.length > 8192 || desc.length > 8192) throw new Error('Use no máximo 8192 caracteres por campo.');
  return { name, ...(desc ? { desc } : {}) };
}

export function newMoneyTypeId() {
  const time = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return time + suffix;
}

export function withMoneyBalance(data, { id, amount, remove = false }) {
  if (!/^[a-f0-9]{24}$/.test(id)) throw new Error('Selecione um tipo de dinheiro válido.');
  const linked = data.habilities.money || [];
  const ids = remove ? linked.filter((key) => key !== id) : [...new Set([...linked, id])];
  if (ids.length > 500) throw new Error('Use no máximo 500 tipos de dinheiro por personagem.');
  const balances = { ...data.habilities['money-balances'] };
  if (remove) delete balances[id];
  else balances[id] = parseMoneyAmount(amount);
  return { ...data, habilities: { ...data.habilities, money: ids, 'money-balances': balances } };
}
