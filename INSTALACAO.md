# Instalar o YouTube webOS na TV LG

**Pacote:** `com.youtubewebos.app_1.2.0_all.ipk` · **ID:** `com.youtubewebos.app` · **Alvo:** webOS TV 22 ou mais recente.

Use o arquivo `.ipk` como está, sem descompactá-lo. A instalação é feita em modo desenvolvedor, não pela loja de aplicativos. O computador e a TV devem estar na mesma rede local.

## 1. Preparar a TV

1. Instale **Developer Mode** da LG na loja da TV.
2. Abra o aplicativo, entre com sua conta de desenvolvedor LG e ligue **Dev Mode Status**. Confirme a reinicialização.
3. Abra o Developer Mode novamente, anote o IP da TV e ative **Key Server**. Deixe essa tela aberta para consultar a **Passphrase** na hora do pareamento.

Se você já usa o **webOS Dev Manager** com a TV pareada, escolha **Install**, selecione o IPK e abra o app na TV. Não é necessário instalar a CLI nesse caso.

## 2. Preparar o computador para a instalação pela CLI

Se for usar o terminal, instale Node.js 22.22.2+ ou 24.15+ com npm. Execute os comandos na pasta onde salvou o IPK. Funcionam no PowerShell e em terminais Linux/macOS.

```sh
npm install -g @webos-tools/cli@3.2.6
ares-config --profile tv
```

Se já executou `npm ci` na raiz do projeto, pode dispensar a instalação global e usar `npx --no-install` antes de cada comando `ares-...`.

## 3. Parear o computador com a TV

Substitua `192.168.1.100` pelo IP da sua TV. `minha-tv` é o nome local do dispositivo; mantenha o mesmo nome nos outros comandos.

```sh
ares-setup-device --add minha-tv -i "host=192.168.1.100" -i "port=9922" -i "username=prisoner"
ares-novacom --device minha-tv --getkey
ares-device --device minha-tv --system-info
```

No segundo comando, digite a **Passphrase** que a TV exibe, apenas no terminal local. Não compartilhe esse código ou a chave SSH. Se `minha-tv` já estiver cadastrada, pule o primeiro comando ou use `--modify` no lugar de `--add` para mudar o IP.

## 4. Instalar e abrir

```sh
ares-install --device minha-tv ./com.youtubewebos.app_1.2.0_all.ipk
ares-launch --device minha-tv com.youtubewebos.app
```

Se já tinha a versão 1.0.0 ou 1.1.0, tente instalar a nova por cima (as preferências e a biblioteca são mantidas). Não é preciso desinstalar antes de atualizar. O app pode ser aberto pelo menu da TV após a instalação.

## 5. Conectar ao YouTube (opcional, recomendado)

1. Crie uma chave da **YouTube Data API v3** seguindo [Modo híbrido e chave do YouTube](README.md#modo-híbrido-e-chave-do-youtube). Restrinja a chave à API, sem restrição por site.
2. Na TV, abra a engrenagem, desça até **Chave da API do YouTube**, digite a chave e selecione **Salvar chave**.
3. Abra **Diagnóstico de conexão** e selecione **Testar conexões**. “YouTube Data API” deve aparecer com ✓ e a quantidade de vídeos populares.
4. Volte ao início. O indicador no alto deve mostrar **YouTube · Brasil** e a seção **Populares no YouTube · Brasil**.

Sem chave, o modo Híbrido continua usando o Invidious.

## 6. Conferir na TV

1. Pressione **←** a partir de “Assistir”, escolha **Biblioteca** no menu e abra um dos clipes locais com **OK**. Verifique imagem e som.
2. Teste **OK** para pausar/retomar, **→** para avançar 10 segundos e **↓** para abrir “A seguir”. **Voltar** fecha o painel; pressione de novo para sair do vídeo.
3. Entre em **Buscar**, pesquise “NASA” e abra um resultado. Com **Reprodução: YouTube oficial**, selecione **Assistir no app YouTube**: o app oficial deve abrir no vídeo escolhido. Teste também **Player interno (Invidious)**.
4. Confira a região, a qualidade preferida, o volume inicial e o servidor em **Configurações**. Feche e reabra o app para conferir a persistência.

## Se algo não funcionar

| Sintoma | O que verificar |
| --- | --- |
| `ares-...` não reconhecido | Reabra o terminal após instalar a CLI ou use a cópia local do projeto com `npx --no-install`. |
| `Unknown device` | Execute `ares-setup-device --list` e confira o nome e o IP atuais. |
| Conexão recusada ou erro de chave | Confira a rede, **Dev Mode Status**, **Key Server** e o tempo restante no Developer Mode. Repita `ares-novacom --device minha-tv --getkey`. |
| O app desapareceu | O modo desenvolvedor é temporário. Verifique o tempo restante na TV e renove pelo Developer Mode antes do vencimento. Se já expirou, pode ser preciso reativar o modo e reinstalar. |
| “Modo local” | Leia o motivo exibido no alto do início e abra o **Diagnóstico** (ícone de atividade ao lado). Configure a chave do YouTube ou troque de **Servidor Invidious**. Se os clipes reproduzem, a instalação e o player local estão funcionando. |
| “Cota do YouTube esgotada”, “Chave inválida” ou “Ative a YouTube Data API v3” | Confira a chave, a API ativada e as cotas no Google Cloud. Remova restrições por site (HTTP referrer). O modo Híbrido usa o Invidious enquanto isso. |
| “A TV recusou abrir o app YouTube” | Confirme que o app YouTube está instalado e atualizado. Alguns firmwares bloqueiam essa chamada a apps em modo desenvolvedor: use o **Player interno (Invidious)** ou o código de erro exibido para relatar o problema. |
| “Sem resposta… (CORS)” no diagnóstico | A TV não recebeu resposta válida: rede, DNS, certificado ou bloqueio da origem `file://` pelo servidor. Teste outro servidor. |
| A busca ou os vídeos online falham | Servidores públicos podem estar indisponíveis, bloqueados ou sem transmissões reproduzíveis. Tente outro servidor ou uma instância própria com HTTPS válido, API, CORS e entrega de mídia habilitados. Consulte [Servidores e mídia](README.md#servidores-privacidade-e-mídia). |
| Tela preta ao iniciar | Confirme a versão do webOS e o IPK instalado. Para inspecionar com a CLI: `ares-inspect --device minha-tv --app com.youtubewebos.app`. |

## Gerar outro pacote a partir do código

Na raiz do repositório:

```sh
npm ci
npm run check
```

O comando gera o IPK na mesma pasta. Repita o passo 4 com o nome da versão gerada. Para remover o app e seus dados locais, use `ares-install --device minha-tv --remove com.youtubewebos.app`.
