import { render } from 'preact';
import { team } from '@content/copy/team';
import { HostSheet } from './HostSheet';
import '@fontsource/spectral/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './team.css';

document.title = team.pageTitle;
const root = document.getElementById('app');
if (!root) throw new Error('Missing #app');
render(<HostSheet />, root);
