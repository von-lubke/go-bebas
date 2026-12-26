export type AppTab = 'roadmap' | 'workspace' | 'playground' | 'cheatsheet';

export interface ParsedUrlState {
  tab: AppTab;
  lessonId?: string;
  playgroundCode?: string;
  playgroundStdin?: string;
}

const VALID_TABS = new Set<AppTab>(['roadmap', 'workspace', 'playground', 'cheatsheet']);
const MAX_SHARE_CODE_CHARS = 8000;

export function encodeBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeBase64Url(encoded: string): string | null {
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
    const padded = normalized + pad;
    if (typeof atob === 'function') {
      const binary = atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder().decode(bytes);
    }
    return Buffer.from(padded, 'base64').toString('utf8');
  } catch {
    return null;
  }
}

export function parseAppUrlState(search: string): ParsedUrlState {
  const params = new URLSearchParams(search);
  const rawTab = params.get('tab') as AppTab | null;
  const lessonParam = params.get('lesson') ?? undefined;
  const autostart = params.get('autostart') === '1';
  const codeParam = params.get('code');
  const stdinParam = params.get('stdin');

  const decodedCode = codeParam ? decodeBase64Url(codeParam) ?? undefined : undefined;
  const decodedStdin = stdinParam ? decodeBase64Url(stdinParam) ?? undefined : undefined;

  if (decodedCode) {
    return {
      tab: 'playground',
      playgroundCode: decodedCode,
      playgroundStdin: decodedStdin,
    };
  }

  if (lessonParam) {
    return {
      tab: 'workspace',
      lessonId: lessonParam,
    };
  }

  if (rawTab && VALID_TABS.has(rawTab)) {
    return { tab: rawTab };
  }

  if (autostart) {
    return { tab: 'workspace' };
  }

  return { tab: 'roadmap' };
}

export function buildAppUrl(
  baseHref: string,
  state: { tab: AppTab; lessonId?: string },
): string {
  const url = new URL(baseHref);
  url.search = '';
  if (state.tab === 'workspace') {
    url.searchParams.set('tab', 'workspace');
    if (state.lessonId) {
      url.searchParams.set('lesson', state.lessonId);
    }
  } else if (state.tab !== 'roadmap') {
    url.searchParams.set('tab', state.tab);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function buildPlaygroundShareUrl(
  baseHref: string,
  code: string,
  stdin = '',
): { url: string | null; tooLarge: boolean } {
  if (code.length > MAX_SHARE_CODE_CHARS) {
    return { url: null, tooLarge: true };
  }
  const url = new URL(baseHref);
  url.search = '';
  url.searchParams.set('tab', 'playground');
  url.searchParams.set('code', encodeBase64Url(code));
  if (stdin.trim().length > 0) {
    url.searchParams.set('stdin', encodeBase64Url(stdin));
  }
  return { url: url.toString(), tooLarge: false };
}
