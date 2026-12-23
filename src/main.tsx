import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { start } from './app/store';
import './app/app.css';
void start().finally(() => createRoot(document.getElementById('app')!).render(<App />));
