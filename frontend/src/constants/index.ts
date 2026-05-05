import type { HistoryItemSeed } from '../types';

const BANNER = `
 ████████╗███████╗██████╗ ███╗   ███╗██╗███████╗██╗  ██╗ ██████╗ ██████╗ 
 ╚══██╔══╝██╔════╝██╔══██╗████╗ ████║██║██╔════╝██║  ██║██╔═══██╗██╔══██╗
    ██║   █████╗  ██████╔╝██╔████╔██║██║███████╗███████║██║   ██║██████╔╝
    ██║   ██╔══╝  ██╔══██╗██║╚██╔╝██║██║╚════██║██╔══██║██║   ██║██╔═══╝ 
    ██║   ███████╗██║  ██║██║ ╚═╝ ██║██║███████║██║  ██║╚██████╔╝██║     
    ╚═╝   ╚══════╝╚═╝  ╚═╝╚═╝     ╚═╝╚═╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝     
`.trimEnd();

export const MOTD: HistoryItemSeed[] = [
  { type: 'ascii', content: BANNER },
  { type: 'text', content: '' },
  { type: 'text', content: '  Termishop OS v1.0.0 [Build 8452.1] — Secure Marketplace Terminal', cls: 'text-muted' },
  { type: 'text', content: '  Last login: ' + new Date().toLocaleString(), cls: 'text-muted' },
  { type: 'text', content: '' },
  { type: 'text', content: '  Type "help" for available commands.', cls: 'text-green' },
  { type: 'text', content: '' },
];

export const API_URL = 'http://localhost:8080/api';
