import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ChaosProvider } from './context/ChaosContext';
import './styles/tokens.css';
import './styles/base.css';
import './styles/effects.css';
import './styles/layout.css';
import './styles/sections.css';
import './styles/micro.css';
import './styles/scanner.css';
import './styles/overload.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ChaosProvider>
      <App />
    </ChaosProvider>
  </React.StrictMode>,
);
