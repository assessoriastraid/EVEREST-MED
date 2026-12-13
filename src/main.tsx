import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import '@fontsource-variable/geist';
import './components/ui/animated-value.css';
import './index.css';
import './performance.css';
import './ascent.css';
import './polish.css';
import './journey-headings.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
