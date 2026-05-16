import type { Monaco } from '@monaco-editor/react';

export const CODEBATTLE_THEME = 'codebattle-dark';

export function defineCodebattleDarkTheme(monaco: Monaco): void {
  monaco.editor.defineTheme(CODEBATTLE_THEME, {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: 'cfcfd5' },
      { token: 'comment', foreground: '5a5a64', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'ff8a5c' },
      { token: 'keyword.flow', foreground: 'ff8a5c' },
      { token: 'string', foreground: '8fcf9f' },
      { token: 'number', foreground: 'd29bf5' },
      { token: 'type', foreground: '6aa3ff' },
      { token: 'identifier', foreground: 'cfcfd5' },
      { token: 'delimiter', foreground: '7c7c85' },
      { token: 'operator', foreground: 'b6b6bd' },
      { token: 'function', foreground: 'f5d96a' },
      { token: 'variable', foreground: 'cfcfd5' },
      { token: 'tag', foreground: 'ff8a5c' },
      { token: 'attribute.name', foreground: 'f5d96a' },
    ],
    colors: {
      'editor.background': '#0e0e11',
      'editor.foreground': '#cfcfd5',
      'editorLineNumber.foreground': '#3a3a44',
      'editorLineNumber.activeForeground': '#7c7c85',
      'editor.selectionBackground': '#ff5b1f33',
      'editor.inactiveSelectionBackground': '#ff5b1f1a',
      'editor.lineHighlightBackground': '#15151a',
      'editor.lineHighlightBorder': '#15151a',
      'editorCursor.foreground': '#ff5b1f',
      'editorIndentGuide.background': '#1f1f25',
      'editorIndentGuide.activeBackground': '#2a2a32',
      'editorBracketMatch.background': '#ff5b1f1a',
      'editorBracketMatch.border': '#ff5b1f',
      'editorWidget.background': '#15151a',
      'editorWidget.border': '#2a2a32',
      'editorGutter.background': '#0e0e11',
      'scrollbarSlider.background': '#2a2a3266',
      'scrollbarSlider.hoverBackground': '#3a3a44aa',
      'scrollbarSlider.activeBackground': '#ff5b1f55',
      'minimap.background': '#0e0e11',
      'editorOverviewRuler.border': '#1f1f25',
    },
  });
}

export const MONACO_OPTIONS = {
  fontFamily: "'Geist Mono', ui-monospace, 'JetBrains Mono', 'SF Mono', Menlo, monospace",
  fontSize: 13,
  fontLigatures: true,
  minimap: { enabled: false },
  smoothScrolling: true,
  cursorBlinking: 'smooth' as const,
  renderLineHighlight: 'all' as const,
  scrollBeyondLastLine: false,
  padding: { top: 12, bottom: 12 },
  automaticLayout: true,
  scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
  guides: { indentation: true, highlightActiveIndentation: 'always' as const, bracketPairs: true },
  tabSize: 2,
  wordWrap: 'on' as const,
};
