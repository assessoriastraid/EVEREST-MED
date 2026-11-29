import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import '@fontsource-variable/geist';
import '@fontsource-variable/cinzel';
import '@fontsource/barlow-condensed/latin-700.css';
import './index.css';
import './performance.css';
import './ascent.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
