# Revisão de código da 0.3.0 (03/12/2026, JeffClient)

Três passes sobre tudo o que mudou desde a 0.2.1 (nome novo, migração da pasta de dados, cor de destaque, tela de abertura e ícone). Cada ajuste foi conferido com teste.

| # | Tipo | Achado | Ajuste |
|---|---|---|---|
| 1 | Bug | A migração rodava na carga do módulo, antes da linha que declarava a lista de pastas a pular (`SKIP_ON_COPY`): a cópia quebrava sempre ("Cannot read properties of undefined (reading 'has')"). Pego pelo teste novo de migração antes de ir para o instalador. | Constantes da migração declaradas antes da chamada. Teste e2e `migracao.spec.ts`. |
| 2 | Bug | Se a cópia falhasse, o app abria vazio e criava `jeffclient.db`; nas aberturas seguintes não tentava mais (o banco já existia) e os dados ficavam esquecidos na pasta antiga. | Na falha, caixa de erro e o app fecha sem criar banco; a próxima abertura tenta de novo. |
| 3 | Bug | Com o JEFF Postman aberto, a cópia podia pegar o banco no meio de uma gravação, e o que fosse editado nele depois não viria junto. | Antes de copiar, confere na lista de processos do Windows; aberto, pede para fechar e tentar de novo. |
| 4 | Bug | Sobra de uma tentativa que falhou (`jeffclient.db-wal`) podia ser aplicada pelo SQLite no banco copiado de novo. | Apaga `-wal` e `-shm` da pasta nova antes de copiar; o `-shm` antigo não é mais copiado (o SQLite refaz). |
| 5 | Bug | `app:setTheme` passava por todas as janelas e chamava `setTitleBarOverlay` também na tela de abertura (sem barra de título): falhava e parava o laço, e a principal podia ficar com a barra escura no tema claro. | A tela de abertura fica de fora (`isSplash`). |
| 6 | Refino | O anel de foco do Chromium continuava laranja (`#e59700`), fora da cor de destaque. | `:focus-visible` usa `--accent-text`. |
| 7 | Refino | O fundo escuro deixava ilegível o texto na cor de destaque roxa. | `--accent-text` calculado: mesmo matiz clareado (tema escuro) ou escurecido (tema claro) até 4,5:1. |
| 8 | Refino | A cor de destaque piscava no padrão ao abrir, até o banco responder. | Última cor guardada no armazenamento local da janela e aplicada antes da primeira pintura. |

Quarto passe (03/12, depois da logo de 3 s), sem bug novo no código; três refinos corrigidos:

| # | Tipo | Achado | Ajuste |
|---|---|---|---|
| 9 | Refino | Teste e2e gravava uma captura de tela numa pasta temporária fixa de outra sessão (sobra de depuração da 0.2.0). | Linha removida. |
| 10 | Refino | Abrir o app duas vezes criava duas instâncias, cada uma com a sua tela de abertura, gravando no mesmo banco (vinha de antes). | `requestSingleInstanceLock` antes da migração; a segunda abertura sai e traz a janela aberta para a frente. Teste e2e. |
| 11 | Refino | Arrastar no seletor de cor livre gravava no banco e avisava as outras janelas a cada pequena mudança. | Arrastando só muda na tela (`previewAccent`); grava ao soltar (`change`). Teste e2e. |

Conferido que as Settings cifradas abrem depois da migração (o Local State copiado vale já na primeira abertura): teste `migracao.spec.ts`. Testes: 116 automáticos e 19 de ponta a ponta. App empacotado conferido: tela de abertura (3 s), janela principal, `v0.3.0`, ícone do `.exe`, `jeffclient.cmd` e instância única.

Laranjas que sobraram, achados no uso (03/12, pedido do operador):

| # | Onde | Causa | Ajuste |
|---|---|---|---|
| 12 | Editor de código (scripts, corpo, snippet cURL) | Tema do VS Code: texto entre aspas `#CE9178` no escuro (também valores de JSON, `true/false/null`, atributos) e `#A31515` no claro. | `defineEditorThemes(accent)` em `monaco.ts`: esses tokens usam o tom de texto da cor de destaque; redefinido quando a cor muda, com o editor aberto. |
| 13 | Busca no editor (Ctrl+F) | Outros resultados com fundo `#EA5C00` translúcido, resultado atual oliva e linha amarela no tema claro, marcas laranja na rolagem. | Tudo na cor de destaque, em transparência baixa (suave no claro). |
| 14 | `{{variável}}` não resolvida | Vermelho-coral `#ef6f6f`, que parecia laranja. | Cor de destaque com sublinhado vermelho ondulado (a dica continua dizendo UNRESOLVED). No histórico, as `{{variáveis}}` da URL também ganham a cor. |
| 15 | Etiqueta do arrasto de aba | Borda `#ff6c37` (laranja do Postman) escrita no processo principal. | A tela manda o tom da cor de destaque; o principal só aceita `#rrggbb` válido. |
| 16 | Tema claro, item selecionado | Cinza neutro `#e6e6e6` (medido na captura; o tom quente vinha da suavização das letras). | Tom suave da cor de destaque (14% sobre o fundo) na lateral e nas listas. No escuro continua cinza. |
| 17 | Lista de environments | Bolinha de ativar pouco acabada; clicar na linha só abria. | Bolinha removida; o clique ativa e abre. O ativo tem o fundo marcado e nome em negrito (no escuro, o cinza do ativo e o de passar o mouse quase se confundem). Desativar: "No environment" no topo. |

Teste e2e novo cobre a lista (clique ativa, clicar de novo não desativa), a cor da variável no histórico e a do texto entre aspas no editor; falharia antes (bolinha presente, aspas em `rgb(206, 145, 120)`). Testes: 116 automáticos e 20 de ponta a ponta. Conferido em capturas nos dois temas e com a cor trocada para verde com o editor aberto.

Versões para Ubuntu e macOS (03/12):

| # | Onde | Achado | Ajuste |
|---|---|---|---|
| 18 | Ícone das janelas | Só havia `.ico` (Windows). | Linux usa `icon.png`; `build/icons/` de 16 a 512 px para o menu (o tema hicolor ignora o de 1024). |
| 19 | Barra de título | Overlay e 150 px de folga à direita são do Windows; no Mac os botões ficam à esquerda e `setTitleBarOverlay` não existe. | Mac: `trafficLightPosition` e folga à esquerda (`data-platform='mac'`); a troca de tema não chama o overlay no Mac. Linux usa o overlay como o Windows. |
| 20 | Comando de terminal | Só `jeffclient.cmd`. | `build/jeffclient` (sh) acha o executável do .deb ou do .app. Os arquivos de cada sistema vão só no pacote dele. |
| 21 | .deb | Não declarava `libgbm1` nem `libasound2` (no WSL o Electron nem abria sem elas). | Declaradas, com `libasound2t64` como alternativa do 24.04. Também `homepage` e `desktopName` (exigência do .deb e associação da janela ao ícone da barra). |
| 22 | Fonte | Segoe UI só existe no Windows. | Fontes nativas de Mac (`-apple-system`, Menlo) e Ubuntu (`Ubuntu`, `Ubuntu Mono`) na lista. |

No Linux (Ubuntu 22.04 no WSL, com tela): 116 unitários e 20 de ponta a ponta passaram; AppImage aberto (logo 3 s, depois a principal), `jeffclient --help` e conteúdo do .deb conferidos. O Mac não pôde ser gerado nem testado aqui: fica o fluxo `.github/workflows/mac.yml`.

# Ajustes da 0.2.1 (26/11/2026, uso real)

| # | Tipo | Achado | Ajuste |
|---|---|---|---|
| 1 | Bug | Ao anexar, a aba que voltava apagava a aba vazia que o usuário já tinha na principal (a regra de "a aba vazia dá lugar" valia para qualquer aba vazia). Com duas janelas e abas vazias, parecia que o Anexar só fechava a janela. | Só a aba vazia que o próprio app abriu ao esvaziar a janela pode ser substituída. Teste e2e do cenário. |
| 2 | Refino | Arrastar a aba usava o arrasto nativo do navegador: fora da janela aparecia o círculo de proibido e não havia sinal de onde ela iria. | Arrasto próprio com o mouse capturado: cursor de mover o tempo todo, etiqueta "Nova janela: …" / "Anexar aqui: …" seguindo o mouse e a barra de abas da janela de destino acesa. Esc cancela. Teste e2e da reordenação com o mouse. |
| 3 | Bug | A etiqueta do arrasto crescia a cada movimento (setPosition no Windows com escala de tela). | Posição e tamanho juntos (setBounds). Conferido no app real. |
| 4 | Bug | A etiqueta ficava atrás das janelas: no Windows o alwaysOnTop do construtor não vale para janela que não recebe foco. | setAlwaysOnTop(true, 'screen-saver') e moveTop ao mostrar. Conferido (isAlwaysOnTop) e o conteúdo capturado. |

# Revisão de código (26/11/2026, versão 0.2.0)

Revisão das entregas de 25 e 26/11: Runner com detalhe e Pause, barra lateral ajustável, PDF e imagem, Console na resposta e no Runner, barra de abas com scroll e abas em janela separada.

| # | Tipo | Achado | Ajuste |
|---|---|---|---|
| 1 | Bug | Soltar uma aba arrastada sobre a URL ou um editor colava o nome da aba ali (o arrasto usava `text/plain`). | Tipo próprio no arrasto (`application/x-jeff-postman-tab`), que nenhum campo aceita. |
| 2 | Bug | A cada envio a resposta voltava para Pretty, mesmo com Raw escolhido (a resposta é recriada a cada envio). | O último modo escolhido para texto vale nos envios seguintes; binário abre em Preview. Teste e2e. |
| 3 | Falha | Arrastar uma aba da principal sobre uma janela destacada criava outra janela em vez de juntar a aba àquela. | O main acha a janela do app sob o mouse (a mais recente em foco) e a aba vai para ela (`window:moveTo`). |
| 4 | Falha | Na janela destacada, abrir pela busca uma requisição aberta na principal criava uma segunda cópia editável. | Todas as janelas informam as requisições abertas; abrir uma que está em outra janela traz aquela janela. Teste e2e. |
| 5 | Refino | Reordenar arrastando "pulava" entre abas de larguras diferentes. | Só troca de lugar depois de passar do meio da aba. |
| 6 | Refino | No detalhe do Runner, a aba escolhida (Console, Headers) voltava para Response a cada linha. | A aba e a sub-aba ficam as mesmas ao trocar de linha. Teste e2e. |
| 7 | Refino | O menu de clique direito da aba podia sair da janela perto da borda. | Posição limitada à janela. |
| 8 | Refino | A largura da barra lateral e do detalhe do Runner não se reajustava quando a janela diminuía. | Ao redimensionar, vale a largura gravada dentro do limite da janela atual. |

Testes: 111 automáticos e 13 de ponta a ponta. O arrasto real de uma aba para fora da janela (soltar sobre a área de trabalho) não é simulável no Playwright; destacar pelo menu, mover, anexar, fechar e sincronizar estão cobertos.

# Revisão de código (25/11/2026)

Revisão completa do app depois das 9 fases: processo principal (envio HTTP, execução, Runner, OAuth, banco, IPC), sandbox dos scripts, código compartilhado (variáveis, auth, cookies, cURL, Postman, geração de código, data files), tela e CLI. Cada ajuste tem teste novo, e os testes de segurança foram conferidos falhando sem a correção.

## Segurança

| # | Achado | Ajuste |
|---|---|---|
| 1 | A janela podia navegar para outra página (soltar um `.html` fora da área de import, link, redirect). A página nova recebia o preload e, com ele, o IPC inteiro: ler arquivo do disco e mandar para a rede por um form-data, por exemplo. | `will-navigate` só deixa ficar na tela do app; `will-attach-webview` recusado; cada chamada de IPC confere se veio da tela do app (`event.senderFrame.url`). Teste e2e novo, que falha sem a correção. |
| 2 | O limite de tamanho da resposta valia só para o corpo compactado. Uma resposta gzip/br de poucos KB podia abrir em gigabytes (zip bomb) e derrubar o app. | `decode` usa `maxOutputLength` com o mesmo limite de Settings; acima dele, erro claro. Testes com gzip, br e deflate, e um envio real. |
| 3 | O renderer podia ler e sobrescrever `settings_enc` (as Settings cifradas) pelo `state:get/set`. | Chave reservada: `state:get` devolve nada e `state:set` recusa. |

## Bugs

| # | Achado | Ajuste |
|---|---|---|
| 4 | Se o `http:send` lançasse exceção (banco, IPC, refresh), a aba ficava em "Sending..." para sempre e não deixava enviar de novo. | `sendActive` trata a exceção e mostra o erro na resposta. |
| 5 | Falha no auto-refresh do OAuth 2.0 subia como exceção; no Runner, parava a execução inteira. | Vira erro só daquela requisição (`OAUTH2_REFRESH`), com a orientação de pedir token novo. |
| 6 | O pedido de token (client credentials, password, code, refresh) usava o `fetch` do Node: ignorava proxy, verificação SSL, CA extra, certificado de cliente e timeout, e podia ficar pendurado. | O pedido de token sai pelo mesmo envio das requisições, com as Settings; sem timeout configurado, 60 s. Testes contra servidor local (Basic, corpo, resposta em form, erro, timeout, refresh). |
| 7 | A captura do callback do OAuth 2.0 era por prefixo de texto: com o login e o callback no mesmo endereço (callback `http://localhost:3000`, login em `/oauth/authorize`) concluía na hora, sem code; e `.../callbackEVIL` também passava. | `isRedirectTarget` compara esquema, host, porta e caminho. Testes. |
| 8 | Fechar uma aba (X, botão do meio, Ctrl+W) ou o app com alterações não salvas perdia tudo sem aviso. | A aba pede confirmação; o app pergunta "Sair sem salvar" ao fechar. Teste e2e novo. |
| 9 | Cancel e timeout não derrubavam o túnel CONNECT do proxy HTTPS enquanto o proxy não respondia. | O CONNECT usa o mesmo signal da requisição. |
| 10 | Dois envios ao mesmo tempo gravavam o jar de cookies inteiro, e o último apagava os cookies que o outro tinha recebido. | O jar guarda só o que mudou (`changes`) e o banco aplica essas mudanças. |

## Refinos

| # | Achado | Ajuste |
|---|---|---|
| 11 | Cookie com valor entre aspas perdia as aspas ao voltar (a RFC 6265 e os navegadores mantêm). | Valor guardado como veio. |
| 12 | O "Copy as cURL (cmd)" do Chrome e do Edge (`^"`, `^&`, `^\^"`) não importava. | O escape com `^` é desfeito antes de ler o comando. Teste com um comando real desse formato. |
| 13 | No cURL gerado, `--form` com `"` ou `\` no valor quebrava o comando. | Valor escapado. |
| 14 | O JSON da API do Postman (`{ "collection": {...} }`, `{ "environment": {...} }`) não importava. | Reconhecido. |
| 15 | A versão do CLI estava escrita à mão. | Sai do `package.json` no build. |
| 16 | O Runner, com "Keep variable values", gravava as variáveis com campos internos, e dava erro se o environment fosse apagado durante a execução. | Grava só os campos do Postman e confere se o environment existe. |

## Visto e mantido

- **Isolamento dos scripts:** o `__host` sai do contexto antes do script do usuário, só texto cruza a fronteira e há tempo limite em todo código do usuário. Os 11 testes de fuga continuam passando.
- **Client auth Basic do OAuth 2.0** usa `encodeURIComponent` no id e no segredo, como manda a RFC 6749 (2.3.1). Servidor que não decodifica pode recusar segredo com `+`, `/` ou `=`. Nesse caso, use "Send client credentials in body".
- **Segredos em texto puro** no corpo das requisições salvas e no histórico, igual ao Postman. Só os tokens OAuth e as Settings são cifrados.
- **Sem lista de sufixos públicos (PSL) nos cookies:** um `Domain=com` seria aceito. Tem pouco efeito num app local.

## Testes

- `npm test`: 101 automáticos (eram 82; os 19 novos estão em `http.test.ts`, `oauth2-core.test.ts`, cookies, cURL, codegen e postman).
- `npm run test:e2e`: 6 de ponta a ponta (eram 4; os novos são a confirmação ao fechar aba e o bloqueio de navegação).
