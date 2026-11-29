import React from 'react';
import {createRoot} from 'react-dom/client';
import {html} from './lib/html.js';
import {App} from './App.js';
import './tokens.css';
import './app.css';
createRoot(document.getElementById('root')).render(html`<${App}/>`);
