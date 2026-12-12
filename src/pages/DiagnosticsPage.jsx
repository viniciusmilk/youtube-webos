import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, ArrowLeft, CheckCircle2, Settings, Trash2, XCircle } from 'lucide-react'
import { version } from '../../package.json'
import { useSettings } from '../hooks/useSettings'
import { useBack } from '../hooks/useFocus'
import { runChecks } from '../services/catalog'
import { serversFor } from '../services/invidiousApi'
import { clearDiagnostics, environment, record, useDiagnostics } from '../services/diagnostics'
import { PLAYBACK, REGIONS, SOURCES } from '../services/settings'
import styles from './DiagnosticsPage.module.css'

function Result({ ok, label, message, detail }) {
  return (
    <li className={ok ? styles.ok : styles.fail}>
      {ok ? <CheckCircle2 aria-label="OK" /> : <XCircle aria-label="Falha" />}
      <span>
        <strong>{label}</strong>
        {detail && <small>{detail}</small>}
        {message && <span>{message}</span>}
      </span>
    </li>
  )
}

export default function DiagnosticsPage() {
  const back = useBack()
  const navigate = useNavigate()
  const { settings, access } = useSettings()
  const events = useDiagnostics()
  const [checks, setChecks] = useState(null)
  const [running, setRunning] = useState(false)
  const controller = useRef(null)
  const env = environment()
  useEffect(() => () => controller.current?.abort(), [])

  async function test() {
    controller.current?.abort()
    controller.current = new AbortController()
    setRunning(true)
    try {
      const results = await runChecks(settings, access.key, controller.current.signal)
      results.forEach(item =>
        record(item.label.includes('YouTube') ? 'youtube' : 'invidious', 'Teste', item.ok, item.message)
      )
      setChecks(results)
    } catch {
      // Leaving the screen cancels the test.
    } finally {
      if (!controller.current.signal.aborted) setRunning(false)
    }
  }

  const keyStatus = access.key
    ? access.stored
      ? 'Configurada e guardada nesta TV'
      : 'Configurada só nesta sessão'
    : 'Não configurada'
  const servers =
    settings.source === 'youtube'
      ? 'Não usados'
      : serversFor(settings)
          .map(o => o.slice(8))
          .join(', ')

  return (
    <div className="page">
      <div data-row className={styles.heading}>
        <button className="btn round" data-nav="back" aria-label="Voltar" onClick={back}>
          <ArrowLeft />
        </button>
        <h1>Diagnóstico</h1>
      </div>
      <div data-row className="actions">
        <button className="btn primary" data-nav="test" data-initial disabled={running} onClick={test}>
          <Activity /> {running ? 'Testando…' : 'Testar conexões'}
        </button>
        <button className="btn" data-nav="settings" onClick={() => navigate('/settings')}>
          <Settings /> Configurações
        </button>
        <button
          className="btn"
          data-nav="clear"
          onClick={() => {
            clearDiagnostics()
            setChecks(null)
          }}
        >
          <Trash2 /> Limpar registro
        </button>
      </div>
      <div className={styles.grid}>
        <section>
          <h2 className="section-title">Este aparelho</h2>
          <dl className={styles.facts}>
            <dt>App</dt>
            <dd>v{version}</dd>
            <dt>Plataforma</dt>
            <dd>
              {env.platform} · {env.engine}
            </dd>
            <dt>Origem do app</dt>
            <dd>{env.origin}</dd>
            <dt>Rede</dt>
            <dd>{env.network}</dd>
            <dt>Abrir app YouTube</dt>
            <dd>{env.launcher}</dd>
            <dt>Catálogo</dt>
            <dd>{SOURCES[settings.source]}</dd>
            <dt>Reprodução</dt>
            <dd>
              {settings.source === 'invidious'
                ? PLAYBACK.internal
                : settings.source === 'youtube'
                  ? PLAYBACK.official
                  : PLAYBACK[settings.playback]}
            </dd>
            <dt>Chave do YouTube</dt>
            <dd>{keyStatus}</dd>
            <dt>Região</dt>
            <dd>{REGIONS[settings.region]}</dd>
            <dt>Servidores Invidious</dt>
            <dd>{servers}</dd>
          </dl>
        </section>
        <section>
          <h2 className="section-title">Teste de conexão</h2>
          {checks ? (
            <ul className={styles.results} aria-live="polite">
              {checks.map(item => (
                <Result
                  key={item.label}
                  {...item}
                  detail={item.ms ? `${(item.ms / 1000).toFixed(1)} s` : ''}
                />
              ))}
            </ul>
          ) : (
            <p className="muted">Selecione “Testar conexões” para verificar cada fonte separadamente.</p>
          )}
          <h2 className="section-title">Eventos recentes</h2>
          {events.length ? (
            <ul className={styles.results}>
              {events.map(item => (
                <Result
                  key={item.id}
                  ok={item.ok}
                  label={`${item.provider === 'youtube' ? 'YouTube' : 'Invidious'} · ${item.action}`}
                  detail={item.at.toLocaleTimeString('pt-BR')}
                  message={item.message}
                />
              ))}
            </ul>
          ) : (
            <p className="muted">Nenhuma consulta online nesta sessão.</p>
          )}
        </section>
      </div>
    </div>
  )
}
