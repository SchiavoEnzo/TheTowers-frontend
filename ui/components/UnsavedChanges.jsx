import Button from './Button.jsx';
import React, { useCallback, useEffect, useRef } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router';

export function useUnsavedChanges(when) {
  const allowed = useRef(false);
  const blocker = useBlocker(useCallback(() => when && !allowed.current, [when]));
  useBeforeUnload(useCallback((event) => {
    if (when && !allowed.current) { event.preventDefault(); event.returnValue = ''; }
  }, [when]));
  return { blocker, allowNavigation() { allowed.current = true; } };
}

export default function UnsavedChanges({ blocker }) {
  const stay = useRef(null);
  useEffect(() => { if (blocker.state === 'blocked') stay.current?.focus(); }, [blocker.state]);
  if (blocker.state !== 'blocked') return null;
  return <div className="editing-guard" role="alertdialog" aria-modal="true" aria-label="Alterações não salvas" onKeyDown={(event) => {
    if (event.key === 'Escape') { event.preventDefault(); blocker.reset(); }
    if (event.key === 'Tab') {
      const buttons = event.currentTarget.querySelectorAll('button');
      if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons[1].focus(); }
      if (!event.shiftKey && document.activeElement === buttons[1]) { event.preventDefault(); buttons[0].focus(); }
    }
  }}>
    <div><h2>Há alterações não salvas</h2><p>Se sair agora, este rascunho será descartado.</p>
      <Button type="button" ref={stay} onClick={() => blocker.reset()}>Continuar editando</Button>{' '}
      <Button type="button" className="secondary" onClick={() => blocker.proceed()}>Sair sem salvar</Button>
    </div>
  </div>;
}
