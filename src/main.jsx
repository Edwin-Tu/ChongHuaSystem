import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AppProvider } from './context/AppContext.jsx';
import './index.css';

const root = createRoot(document.getElementById('root'));
if (import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && new URLSearchParams(location.search).has('admin-preview')) {
  import('./pages/AdminDatabasePreview.jsx').then(({ default: Preview }) => root.render(<Preview />));
} else {
  root.render(<AppProvider><App /></AppProvider>);
}
