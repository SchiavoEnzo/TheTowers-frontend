import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { sessionEndedEvent } from './session.js';

// Redirect only after an explicit logout or an invalid session response; no idle timer.
export function useSessionRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    const onEnd = () => navigate('/', { replace: true });
    window.addEventListener(sessionEndedEvent, onEnd);
    return () => window.removeEventListener(sessionEndedEvent, onEnd);
  }, [navigate]);
}
