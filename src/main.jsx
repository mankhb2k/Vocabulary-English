import { createRoot } from 'react-dom/client';
// Base and shared control styles load first so that view styles can position them.
import './styles/base.css';
import './components/ui/index.js';
import { App } from './components/App/App.jsx';

createRoot(document.getElementById('app')).render(<App />);
