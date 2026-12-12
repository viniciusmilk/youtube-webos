import { useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  KeyRound,
  Layers,
  Play,
  ChevronLeft,
  ChevronRight,
  Globe,
  MonitorPlay,
  RotateCcw,
  Server,
  SlidersHorizontal,
  Volume2,
  Waypoints,
} from 'lucide-react'
import { version } from '../../package.json'
import { useSettings } from '../hooks/useSettings'
import { keyName } from '../hooks/useKeyboard'
import { focusTarget, useBack } from '../hooks/useFocus'
import { INSTANCES, PLAYBACK, QUALITIES, REGIONS, SOURCES, serverOrigin } from '../services/settings'
import { validKey } from '../services/youtubeKey'
import styles from './SettingsPage.module.css'

function Setting({ label, value, onChange, icon: Icon, initial }) {
  function handleKey(event) {
    const key = keyName(event)
    if (key === 'LEFT' || key === 'RIGHT') {
      event.preventDefault()
      onChange(key === 'LEFT' ? -1 : 1)
    }
  }
  return (
    <div data-row>
      <button
        className={styles.row}
        data-nav={label}
        data-initial={initial ? '' : undefined}
        onKeyDown={handleKey}
        onClick={event => onChange(event.target.closest('[data-previous]') ? -1 : 1)}
      >
        <Icon /> <span>{label}</span>
        <span className={styles.value}>
          <span data-previous>
            <ChevronLeft />
          </span>
          <span>{value}</span>
          <span>
            <ChevronRight />
          </span>
        </span>
      </button>
    </div>
  )
}

function CustomServer({ onClose }) {
  const { settings, update } = useSettings()
  const [value, setValue] = useState(
    INSTANCES.includes(settings.invidiousInstance) ? '' : settings.invidiousInstance
  )
  const [error, setError] = useState(false)
  const input = useRef(null)
  useLayoutEffect(() => {
    focusTarget(input.current)
  }, [])
  function save(event) {
    event.preventDefault()
    const origin = serverOrigin(value.trim())
    if (!origin) {
      setError(true)
      focusTarget(input.current)
      return
    }
    update({ invidiousInstance: origin, allowFailover: false })
    onClose()
  }

  return (
    <form
      className={styles.custom}
      onSubmit={save}
      onKeyDown={event => {
        if (keyName(event) === 'BACK' && event.keyCode !== 8 && event.key !== 'Backspace') {
          event.preventDefault()
          onClose()
        }
      }}
    >
      <div data-row>
        <input
          ref={input}
          data-nav="url"
          value={value}
          aria-label="Endereço do servidor"
          autoComplete="off"
          placeholder="https://servidor.exemplo"
          onChange={event => setValue(event.target.value)}
        />
      </div>
      {error && <p role="alert">Informe apenas a origem HTTPS, sem caminho, usuário ou senha.</p>}
      <div data-row className="actions">
        <button data-nav="apply" className="btn primary" type="submit">
          Aplicar
        </button>
        <button data-nav="cancel" className="btn" type="button" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

function KeyForm({ onClose }) {
  const { access, changeKey } = useSettings()
  const [value, setValue] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const input = useRef(null)
  useLayoutEffect(() => {
    focusTarget(input.current)
  }, [])

  function save(event) {
    event.preventDefault()
    const key = value.trim()
    if (!validKey(key)) {
      setError('A chave deve ter de 20 a 128 letras, números, “-”, “_” ou “.”.')
      focusTarget(input.current)
      return
    }
    if (!changeKey(key, remember) && remember) {
      setError('Não foi possível guardar na TV. A chave vale só nesta sessão.')
      return
    }
    onClose()
  }

  return (
    <form
      className={styles.custom}
      onSubmit={save}
      onKeyDown={event => {
        if (keyName(event) === 'BACK' && event.keyCode !== 8 && event.key !== 'Backspace') {
          event.preventDefault()
          onClose()
        }
      }}
    >
      <div data-row>
        <input
          ref={input}
          data-nav="api-key"
          type="password"
          value={value}
          aria-label="Chave da API do YouTube"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={128}
          placeholder={
            access.key ? 'Digite uma nova chave para substituir' : 'Cole ou digite sua chave (AIza…)'
          }
          onChange={event => setValue(event.target.value)}
        />
      </div>
      {error && <p role="alert">{error}</p>}
      <div data-row className="actions">
        <button data-nav="save-key" className="btn primary" type="submit">
          Salvar chave
        </button>
        <button
          data-nav="remember"
          className="btn"
          type="button"
          aria-pressed={remember}
          onClick={() => setRemember(!remember)}
        >
          {remember ? 'Guardar nesta TV: sim' : 'Guardar nesta TV: não'}
        </button>
        {access.key && (
          <button
            data-nav="remove-key"
            className="btn"
            type="button"
            onClick={() => {
              changeKey('')
              onClose()
            }}
          >
            Remover chave
          </button>
        )}
        <button data-nav="cancel-key" className="btn" type="button" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

export default function SettingsPage() {
  const { settings, update, reset, persisted, access } = useSettings()
  const navigate = useNavigate()
  const [editingKey, setEditingKey] = useState(false)
  const keyButton = useRef(null)
  const [editing, setEditing] = useState(false)
  const [restored, setRestored] = useState(false)
  const customButton = useRef(null)
  const back = useBack()
  const server = settings.invidiousInstance
  const custom = !INSTANCES.includes(server)

  function cycle(field, values) {
    return direction => {
      const index = values.indexOf(settings[field])
      update({
        [field]: values[(index + direction + values.length) % values.length],
      })
    }
  }

  return (
    <div className="page">
      <div data-row className={styles.heading}>
        <button className="btn round" data-nav="back" aria-label="Voltar" onClick={back}>
          <ArrowLeft />
        </button>
        <h1>Configurações</h1>
      </div>
      <div className={styles.content}>
        <div className={styles.list} onClick={() => setRestored(false)} onKeyDown={() => setRestored(false)}>
          <Setting
            initial
            icon={Layers}
            label="Fonte do catálogo"
            value={SOURCES[settings.source]}
            onChange={cycle('source', Object.keys(SOURCES))}
          />
          {settings.source === 'hybrid' && (
            <Setting
              icon={Play}
              label="Reprodução"
              value={PLAYBACK[settings.playback]}
              onChange={cycle('playback', Object.keys(PLAYBACK))}
            />
          )}
          {settings.source !== 'invidious' && (
            <div data-row>
              <button
                data-nav="youtube-key"
                className={styles.row}
                ref={keyButton}
                onClick={() => setEditingKey(!editingKey)}
              >
                <KeyRound /> Chave da API do YouTube
                <span className={styles.value}>
                  {access.key ? (access.stored ? 'Configurada' : 'Só nesta sessão') : 'Não configurada'}
                </span>
              </button>
            </div>
          )}
          {editingKey && settings.source !== 'invidious' && (
            <KeyForm
              onClose={() => {
                setEditingKey(false)
                focusTarget(keyButton.current)
              }}
            />
          )}
          <Setting
            icon={Globe}
            label="Região"
            value={REGIONS[settings.region]}
            onChange={cycle('region', Object.keys(REGIONS))}
          />
          <Setting
            icon={MonitorPlay}
            label="Qualidade preferida"
            value={`${settings.defaultQuality}p`}
            onChange={cycle('defaultQuality', QUALITIES)}
          />
          <Setting
            icon={Volume2}
            label="Volume inicial"
            value={`${settings.volume}%`}
            onChange={direction => update({ volume: settings.volume + direction * 5 })}
          />
          <Setting
            icon={Server}
            label="Servidor Invidious"
            value={server.slice(8)}
            onChange={cycle('invidiousInstance', custom ? [server, ...INSTANCES] : INSTANCES)}
          />
          {!custom && (
            <Setting
              icon={Waypoints}
              label="Servidores alternativos"
              value={settings.allowFailover ? 'Ativados' : 'Desativados'}
              onChange={() => update({ allowFailover: !settings.allowFailover })}
            />
          )}
          <div data-row>
            <button
              data-nav="custom"
              className={styles.row}
              ref={customButton}
              onClick={() => setEditing(!editing)}
            >
              <SlidersHorizontal /> Servidor próprio <ChevronRight className={styles.end} />
            </button>
          </div>
          {editing && (
            <CustomServer
              onClose={() => {
                setEditing(false)
                focusTarget(customButton.current)
              }}
            />
          )}
          <div data-row>
            <button data-nav="diagnostics" className={styles.row} onClick={() => navigate('/diagnostics')}>
              <Activity /> Diagnóstico de conexão <ChevronRight className={styles.end} />
            </button>
          </div>
        </div>
        <aside className={styles.notes}>
          <h2>Como ajustar</h2>
          <p>
            Use as setas esquerda e direita para alterar um valor. A qualidade depende dos formatos oferecidos
            pelo vídeo.
          </p>
          <p>
            {settings.allowFailover && !custom
              ? 'Se o servidor não responder, a mesma consulta poderá ser enviada aos outros servidores públicos da lista.'
              : 'As consultas vão apenas para o servidor selecionado.'}
          </p>
          <p>
            {settings.source === 'invidious'
              ? 'Catálogo e vídeos vêm apenas do servidor Invidious.'
              : access.key
                ? settings.source === 'hybrid'
                  ? 'O catálogo usa a API oficial do YouTube e recorre ao Invidious se ela falhar.'
                  : 'O catálogo usa apenas a API oficial do YouTube.'
                : 'Sem chave, o modo híbrido usa o Invidious. A chave é pessoal e fica somente nesta TV.'}
          </p>
          <p>Sem conexão, você pode testar imagem e som nos clipes locais da Biblioteca.</p>
          <div data-row>
            <button
              data-nav="reset"
              className="btn"
              onClick={() => {
                reset()
                setEditing(false)
                setEditingKey(false)
                setRestored(true)
              }}
            >
              <RotateCcw /> Restaurar padrões
            </button>
          </div>
          {!persisted ? (
            <p role="alert">Armazenamento indisponível. Alterações válidas apenas nesta sessão.</p>
          ) : (
            restored && <p role="status">Configurações restauradas.</p>
          )}
          <small>YouTube webOS · v{version}</small>
        </aside>
      </div>
    </div>
  )
}
