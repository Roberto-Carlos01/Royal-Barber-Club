import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { Aplicacion } from './aplicacion';

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <Aplicacion />
  </StrictMode>,
);
