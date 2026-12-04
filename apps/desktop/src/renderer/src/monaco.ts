import * as monaco from 'monaco-editor'
import { loader } from '@monaco-editor/react'
import { PM_DTS } from './pm-types'
import { DEFAULT_ACCENT, accentOrDefault, accentTextColor } from '@shared/color'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import JsonWorker from 'monaco-editor/language/json/json.worker?worker'
import HtmlWorker from 'monaco-editor/language/html/html.worker?worker'
import TsWorker from 'monaco-editor/language/typescript/ts.worker?worker'

// Monaco local (sem CDN): os workers saem do próprio bundle.
self.MonacoEnvironment = {
  getWorker(_id: string, label: string) {
    if (label === 'json') return new JsonWorker()
    if (label === 'html' || label === 'handlebars' || label === 'razor') return new HtmlWorker()
    if (label === 'typescript' || label === 'javascript') return new TsWorker()
    return new EditorWorker()
  }
}

/**
 * Temas do editor com a cor de destaque: o texto entre aspas (laranja #CE9178 no vs-dark, vermelho #A31515
 * no vs) e o realce da busca (laranja #EA5C00, oliva e amarelo no vs) passam a seguir a cor escolhida.
 * O resto (chaves de JSON, palavras-chave, números) fica como no tema do VS Code.
 */
export function defineEditorThemes(accent: string): void {
  const dark = accentTextColor(accent, 'dark').slice(1)
  const light = accentTextColor(accent, 'light').slice(1)
  const base = accentOrDefault(accent)
  // tokens que o vs-dark pinta de laranja
  const darkTokens = ['string', 'string.value.json', 'keyword.json', 'attribute.value', 'meta.tag']
  monaco.editor.defineTheme('jeff-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: darkTokens.map((token) => ({ token, foreground: dark })),
    colors: {
      'editor.background': '#1e1e1e',
      'editorGutter.background': '#1e1e1e',
      'editor.lineHighlightBackground': '#262626',
      'editorLineNumber.foreground': '#5a5a5a',
      'editor.findMatchBackground': base + 'b3',
      'editor.findMatchHighlightBackground': base + '59',
      'editorOverviewRuler.findMatchForeground': base + 'b3'
    }
  })
  monaco.editor.defineTheme('jeff-light', {
    base: 'vs',
    inherit: true,
    rules: [{ token: 'string', foreground: light }],
    colors: {
      'editor.background': '#ffffff',
      'editor.lineHighlightBackground': '#f5f5f5',
      // busca: resultado atual (oliva no vs), os outros (laranja) e a linha do resultado (amarelo), tudo suave
      'editor.findMatchBackground': base + '4d',
      'editor.findMatchHighlightBackground': base + '24',
      'editor.rangeHighlightBackground': base + '0f',
      'editorOverviewRuler.findMatchForeground': base + '80'
    }
  })
}

defineEditorThemes(DEFAULT_ACCENT)

// autocompletar da API pm nos scripts
monaco.typescript.javascriptDefaults.setCompilerOptions({
  target: monaco.typescript.ScriptTarget.ES2020,
  allowNonTsExtensions: true,
  allowJs: true,
  checkJs: false,
  lib: ['es2020']
})
monaco.typescript.javascriptDefaults.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false })
monaco.typescript.javascriptDefaults.addExtraLib(PM_DTS, 'ts:pm.d.ts')

loader.config({ monaco })

export { monaco }
