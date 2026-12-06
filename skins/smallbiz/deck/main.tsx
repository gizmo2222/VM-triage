import { render } from 'preact';
import { deck } from '@content/copy/deck';
import { DeckSheet } from './DeckSheet';
import '@fontsource/spectral/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './deck.css';

document.title = deck.pageTitle;
const root = document.getElementById('app');
if (!root) throw new Error('Missing #app');
render(<DeckSheet />, root);
