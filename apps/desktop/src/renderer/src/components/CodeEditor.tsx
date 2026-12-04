import Editor from '@monaco-editor/react'
import { useEffect } from 'react'
import { defineEditorThemes, monaco } from '../monaco'
import { useStore } from '../store'

/** cor de destaque já aplicada aos temas do editor (os temas do Monaco valem para todos os editores) */
let themedAccent = ''
function syncEditorAccent(accent: string): void {
  if (accent === themedAccent) return
  themedAccent = accent
  defineEditorThemes(accent)
}

interface Props {
  value: string
  language: string
  onChange?(v: string): void
  readOnly?: boolean
  wordWrap?: boolean
}

export function CodeEditor({ value, language, onChange, readOnly, wordWrap }: Props) {
  const theme = useStore((s) => s.theme)
  const accent = useStore((s) => s.accent)
  const themeName = theme === 'dark' ? 'jeff-dark' : 'jeff-light'
  // antes de montar: o editor já nasce com a cor certa
  syncEditorAccent(accent)
  useEffect(() => {
    // trocar a cor com o editor aberto: redefine os temas e reaplica o atual
    syncEditorAccent(accent)
    monaco.editor.setTheme(themeName)
  }, [accent, themeName])
  return (
    <div className="code-editor">
      <Editor
        value={value}
        language={language}
        theme={themeName}
        onChange={(v) => onChange?.(v ?? '')}
        options={{
          readOnly,
          domReadOnly: readOnly,
          minimap: { enabled: false },
          fontSize: 13,
          fontFamily: "'Cascadia Code', Consolas, Menlo, 'Ubuntu Mono', 'DejaVu Sans Mono', monospace",
          lineNumbersMinChars: 3,
          scrollBeyondLastLine: false,
          automaticLayout: true,
          wordWrap: wordWrap ? 'on' : 'off',
          folding: true,
          renderLineHighlight: readOnly ? 'none' : 'line',
          tabSize: 2,
          stickyScroll: { enabled: false },
          scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 }
        }}
      />
    </div>
  )
}
