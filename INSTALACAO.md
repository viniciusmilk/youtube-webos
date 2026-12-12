# Como Instalar o YouTube WebOS na sua TV LG

## Pré-requisitos

- TV LG com webOS (2016 em diante)
- PC com Windows conectado na mesma rede Wi-Fi da TV
- O arquivo `com.youtubewebos.app_1.0.0_all.ipk` em `C:\Users\vmilk\youtube-webos\`

---

## Passo 1 — Ativar o Modo Desenvolvedor na TV

1. Na sua TV LG, abra a **LG Content Store**
2. Busque por **"Developer Mode"** e instale o app
3. Abra o app **Developer Mode**
4. Faça login com sua **conta LG** (a mesma usada na TV)
5. Ative a chave **"Dev Mode Status" → ON**
6. A TV vai pedir para reiniciar — confirme
7. Após reiniciar, abra o app Developer Mode novamente
8. Anote o **IP da TV** exibido na tela (ex: `192.168.1.100`)

---

## Passo 2 — Configurar o Dispositivo no PC

Abra o **PowerShell** no seu PC e execute:

```powershell
ares-setup-device
```

Siga o assistente interativo:

| Campo      | Valor                              |
| ---------- | ---------------------------------- |
| `name`     | `minha-tv`                         |
| `ip`       | IP da sua TV (ex: `192.168.1.100`) |
| `port`     | `9922`                             |
| `username` | `prisoner`                         |

Quando perguntado sobre chave SSH, confirme com **Enter**.

---

## Passo 3 — Aceitar a conexão na TV

Após o passo anterior, sua TV vai exibir um **popup pedindo permissão** para conectar o PC.

- Selecione **"Accept"** com o controle remoto

---

## Passo 4 — Instalar o App

No PowerShell, execute:

```powershell
ares-install --device minha-tv "C:\Users\vmilk\youtube-webos\com.youtubewebos.app_1.0.0_all.ipk"
```

Aguarde a mensagem:

```
Install com.youtubewebos.app_1.0.0_all.ipk to minha-tv
Success
```

---

## Passo 5 — Abrir o App na TV

```powershell
ares-launch --device minha-tv com.youtubewebos.app
```

O app vai abrir direto na TV. Você também pode encontrá-lo na **lista de apps** da TV.

---

## Solução de Problemas

**Erro: "Connection refused"**

- Verifique se o Developer Mode ainda está ativo na TV
- O Developer Mode expira após 24 horas — reative pelo app se necessário

**Erro: "Unknown device"**

- Rode `ares-setup-device --list` para ver os dispositivos configurados
- Verifique se o IP da TV não mudou (use IP fixo ou DHCP reservado no roteador)

**Erro: "Failed to install"**

- Certifique-se de que o Developer Mode está com status **ON**
- Tente desinstalar uma versão anterior: `ares-install --device minha-tv --remove com.youtubewebos.app`

**App não aparece na lista da TV**

- Pressione o botão **Home** do controle e procure em "Meus Apps"
- Ou execute `ares-launch` novamente para abrir diretamente

---

## Desinstalar

```powershell
ares-install --device minha-tv --remove com.youtubewebos.app
```

---

## Atualizar o App

Sempre que fizer alterações no código:

```powershell
# 1. Rebuildar
Set-Location "C:\Users\vmilk\youtube-webos"
npm run build

# 2. Reempacotar
Set-Location "C:\Users\vmilk\youtube-webos\dist"
ares-package . --outdir "C:\Users\vmilk\youtube-webos" --no-minify

# 3. Reinstalar
ares-install --device minha-tv "C:\Users\vmilk\youtube-webos\com.youtubewebos.app_1.0.0_all.ipk"
```
