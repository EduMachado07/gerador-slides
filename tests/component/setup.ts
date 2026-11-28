/* Etapa 4: asserções do DOM (toBeInTheDocument, toHaveFocus...) para os testes de componente (T4.01).
   Sem os globais do Vitest, a Testing Library não limpa a tela sozinha entre os testes. */
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';

afterEach(async () => {
  if (typeof document === 'undefined') return;
  const { cleanup } = await import('@testing-library/react');
  cleanup();
});
