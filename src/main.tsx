import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// The page arrives already rendered (for search engines); React then takes it over.
createRoot(document.getElementById('root')!).render(<App />);
