// store.onwan.link has its own small entry, so a shopper never downloads the page editor.
import { createRoot } from 'react-dom/client';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import Store from './app/store/Store';
import './styles/store.css';

createRoot(document.getElementById('root')!).render(<Store />);
