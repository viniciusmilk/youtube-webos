# YouTube webOS

Cliente **não oficial** em português para TVs LG, com modo **híbrido**:

- **Catálogo oficial (opcional):** com uma chave pessoal da [YouTube Data API v3](https://developers.google.com/youtube/v3), o início, a busca e os canais vêm diretamente da API do YouTube.
- **Alternativa Invidious:** sem chave, ou se a API do YouTube falhar (cota, chave inválida, rede), o app usa servidores [Invidious](https://invidious.io/).
- **Reprodução oficial:** na TV, “Assistir no app YouTube” abre o app oficial da LG (`youtube.leanback.v4`) diretamente no vídeo. Em um navegador comum, é usado o player incorporado do YouTube. O **player interno** (via Invidious) continua disponível como alternativa.

Não é preciso fazer login no YouTube. A chave da API dá acesso aos metadados (títulos, miniaturas, buscas), não às transmissões: por isso a reprodução oficial usa o app ou o player do próprio YouTube.

**Para instalar na TV:** use `com.youtubewebos.app_1.2.0_all.ipk` e siga o [guia de instalação](INSTALACAO.md). O pacote roda na TV; o PC não precisa continuar ligado.

## Antes de começar

- **Compatibilidade alvo:** webOS TV 22 ou mais recente (Chromium 87 ou posterior). O layout se adapta a 1280×720 e 1920×1080. Os testes em navegador não substituem o teste de codecs, controle e rede no modelo real da TV.
- **Online:** depende da disponibilidade do Invidious. Instâncias públicas podem ficar fora do ar, pedir CAPTCHA, bloquear a API ou não oferecer um formato compatível com a TV. Não há garantia de acesso a todos os vídeos.
- **Modo local:** enquanto conecta ou se nenhuma fonte responder, a tela inicial oferece cinco clipes de demonstração. São imagens geradas por IA com movimento e trilhas sintetizadas, incluídas no pacote para testar áudio, vídeo e navegação. **Não são vídeos do YouTube**. O motivo da falha aparece no alto da tela. Selecione o indicador de conexão para tentar de novo, ou o botão de atividade ao lado para abrir o **Diagnóstico**.
- **Biblioteca:** “Salvar” guarda referências e miniaturas no dispositivo, não baixa os vídeos. Os clipes locais sempre ficam disponíveis. Restaurar configurações não apaga a biblioteca.

## Controle remoto

| Ação | Como fazer |
| --- | --- |
| Navegar e abrir | Setas e **OK** (Enter no computador). Também aceita ponteiro. |
| Entrar e sair do menu | **←** no primeiro item de uma fileira. **→** ou **Voltar** retorna ao conteúdo. |
| Buscar | Escolha a lupa, use o teclado na tela ou digite no campo. Também aceita links de vídeos do YouTube. |
| Voltar | Botão **Voltar** (código 461), Esc ou Backspace fora de campos de texto. Nos resultados, volta ao teclado. |
| Pausar e retomar | **OK** no controle de reprodução ou os botões de mídia. |
| Mudar de posição | **← / →** no controle de reprodução: 10 s. Retrocesso / avanço rápido: 30 s. Não se aplica a transmissões sem duração definida. |
| Abrir canal ou salvar | **↑** durante a reprodução, depois **← / →** e **OK**. |
| A seguir | **↓** durante a reprodução. **Voltar** fecha a lista sem sair do vídeo. |
| Alterar preferências | Na engrenagem, **↑ / ↓** escolhe a opção e **← / →** altera o valor. |

## Modo híbrido e chave do YouTube

Em **Configurações**:

| Opção | Valores |
| --- | --- |
| **Fonte do catálogo** | **Híbrido** (padrão: YouTube com chave, Invidious sem chave ou em caso de falha), **Só YouTube** (nunca consulta o Invidious; exige chave) ou **Só Invidious** (nunca consulta o Google). |
| **Reprodução** (modo Híbrido) | **YouTube oficial** (padrão: app do YouTube na TV) ou **Player interno (Invidious)**. Uma tela permite trocar de opção a qualquer momento; se o player interno falhar, oferece o app oficial. |
| **Chave da API do YouTube** | Digite a chave e escolha se deve ser guardada na TV. **Remover chave** apaga a chave da TV. |
| **Diagnóstico de conexão** | Plataforma, origem, fonte ativa, situação da chave, teste separado da API do YouTube e de cada servidor Invidious e eventos recentes com o motivo de cada falha. |

Para criar a chave (gratuita, com cota diária padrão do Google):

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto.
2. Em **APIs e serviços › Biblioteca**, ative a **YouTube Data API v3**.
3. Em **APIs e serviços › Credenciais**, crie uma **chave de API**.
4. Em **Restrições da API**, limite a chave à **YouTube Data API v3**. **Não** use restrição por site (HTTP referrer): o app na TV não envia referrer e a origem dele é `file://`.
5. Na TV, abra **Configurações › Chave da API do YouTube**, digite a chave (o teclado da TV, um teclado USB ou o app LG ThinQ ajudam) e selecione **Salvar chave**. Depois, use **Diagnóstico › Testar conexões**.

A chave é pessoal: nunca é incluída no pacote nem no repositório, fica em um armazenamento separado das preferências e só é enviada a `https://youtube.googleapis.com`. Ela não aparece no diagnóstico, nas mensagens de erro, nos identificadores de cache nem nas consultas ao Invidious. Por ser uma chave de API (não uma senha), qualquer pessoa com acesso ao aparelho em modo desenvolvedor poderia extraí-la: limite-a à YouTube Data API v3 e, se necessário, revogue-a no Google Cloud. Cada carregamento do início gasta pouca cota; cada busca gasta 100 unidades da cota diária padrão de 10.000.

**Abrir o app YouTube:** o manifesto declara o grupo de acesso `application.launcher` para chamar `luna://com.webos.applicationManager/launch` com `{"id":"youtube.leanback.v4","params":{"contentTarget":"https://www.youtube.com/tv?v=ID"}}`. O app oficial do YouTube precisa estar instalado. Firmwares diferentes podem recusar a chamada a apps em modo desenvolvedor; nesse caso, a mensagem da TV aparece na tela e o player interno continua disponível.

## Servidores, privacidade e mídia

- Sem destaques regionais (o YouTube removeu a página agregada de “Em alta” e muitos servidores agora devolvem uma lista vazia), o início tenta a lista de populares do mesmo servidor antes do próximo. Servidores sem conexão são pulados diretamente.
- Os servidores públicos ficam em `src/services/settings.js`. O selecionado é consultado primeiro. Com **Servidores alternativos** ativados, uma consulta com falha pode ser enviada aos outros dois servidores, incluindo o texto pesquisado ou o identificador do vídeo. São até três tentativas de 3 s por consulta, sem repetição adicional do React Query.
- Para limitar as consultas, desligue essa opção ou configure um **Servidor próprio**. Informe a origem HTTPS de uma instância Invidious (por exemplo, `https://videos.exemplo.com`), sem caminho ou credenciais. Para uma origem própria não há troca automática para servidores públicos.
- A API `/api/v1` precisa funcionar sem login, com certificado confiável, e aceitar a origem do cliente. O app empacotado inicia em `file://` (origem `null`). O servidor de desenvolvimento não mascara problemas de CORS com um proxy. Miniaturas, manifestos e mídia podem ser carregados de outros domínios indicados pelo servidor.
- O player aceita mídia progressiva com áudio e vídeo, HLS nativo e DASH com áudio via Media Source Extensions. A preferência de resolução não cria qualidades que o servidor não disponibiliza. O volume inicial é o do player, não o volume do sistema.
- Os links “Abrir no YouTube” e “Buscar no YouTube” são saídas opcionais para o serviço oficial, fora do player. Dependem do navegador da TV e podem exibir anúncios.

## Desenvolvimento

Use Node.js 22.22.2+ na linha 22 ou 24.15+ na linha 24 e npm. O `npm ci` instala a CLI webOS do projeto. Na raiz do repositório:

```sh
npm ci
npm run dev
```

| Comando | Resultado |
| --- | --- |
| `npm run lint` | Oxlint; avisos também falham. |
| `npm test` | Vitest e Testing Library, sem depender de servidores externos. |
| `npm run test:watch` | Testes em modo interativo. |
| `npm run build` | Gera `dist/` e valida manifesto, versão, caminhos relativos, scripts e mídia. |
| `npm run preview` | Serve o build já gerado por HTTP. |
| `npm run package` | Faz o build e empacota com `ares-package` na raiz do projeto. |
| `npm run check` | Executa lint, testes, build e empacotamento. |
| `npm run test:tv` | Depois do build, abre `dist/index.html` via `file://` no Chrome, bloqueia a rede e verifica enquadramento, navegação, decodificação de áudio/vídeo e busca temporal. |

`test:tv` usa o Chrome instalado no computador. Para outro executável Chromium com suporte a H.264/AAC, defina `CHROME_BIN`. A integração contínua também extrai o IPK, compara seu conteúdo com `dist/` e roda o teste de navegador sobre os arquivos extraídos.

O manifesto e os ícones ficam em `public/`. Atualize a versão em **`package.json`, `package-lock.json` e `public/appinfo.json`** juntos ao publicar uma nova versão. O Vite gera um script clássico e caminhos relativos para que o app não precise de um servidor HTTP ou de importação de módulos a partir de `file://`.
