import VideoGrid from '../components/VideoGrid'
import { useLibrary } from '../hooks/useLibrary'
import { clips } from '../services/clips'

export default function LibraryPage() {
  const { saved, persisted } = useLibrary()
  return (
    <div className="page">
      <h1>Biblioteca</h1>
      <section className="section">
        <h2 className="section-title">Vídeos salvos</h2>
        {!persisted && (
          <p role="alert">Armazenamento indisponível. Alterações válidas apenas nesta sessão.</p>
        )}
        {saved.length ? (
          <VideoGrid videos={saved} group="saved" />
        ) : (
          <p className="muted">
            Selecione “Salvar” no início ou durante a reprodução para guardar um vídeo nesta TV.
          </p>
        )}
      </section>
      <section className="section">
        <h2 className="section-title">Clipes locais</h2>
        <VideoGrid videos={clips} group="local" />
      </section>
    </div>
  )
}
