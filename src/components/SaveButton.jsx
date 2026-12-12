import { Check, Plus } from 'lucide-react'
import { useLibrary } from '../hooks/useLibrary'

export default function SaveButton({ video }) {
  const { saved, toggle } = useLibrary()
  const selected = saved.some(item => item.videoId === video.videoId)
  return (
    <button className="btn" data-nav="save" aria-pressed={selected} onClick={() => toggle(video)}>
      {selected ? <Check /> : <Plus />}
      {selected ? 'Salvo' : 'Salvar'}
    </button>
  )
}
