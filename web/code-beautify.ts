import { createApp } from 'vue';
import App from '@entrypoints/code-beautify/App.vue';
import '@entrypoints/shared/page-styles.scss';
import 'virtual:uno.css';
import '../entrypoints/shared/dark-mode.css';
import { initTheme } from '@entrypoints/shared/use-theme';
import './chrome-shim';

initTheme();

createApp(App).mount('#app');