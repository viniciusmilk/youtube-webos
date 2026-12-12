// Short, self-contained sound and picture checks. Never reported as YouTube results.
export const CLIP_CHANNEL = 'clipes-locais'
export const CLIP_AUTHOR = 'Cenas do mundo'
export const clips = [
  [
    'dunas',
    'Lençóis Maranhenses',
    'Maranhão, Brasil',
    24,
    'O sol se põe entre as dunas e lagoas de águas cristalinas do Maranhão.',
  ],
  [
    'aurora',
    'Luzes do norte',
    'Lofoten, Noruega',
    20,
    'A aurora ilumina o céu e as águas tranquilas dos fiordes.',
  ],
  [
    'toquio',
    'Tóquio à noite',
    'Shinjuku, Japão',
    18,
    'Um passeio entre as lanternas e os reflexos da cidade em uma noite de chuva.',
  ],
  [
    'ondas',
    'Na crista da onda',
    'Nazaré, Portugal',
    22,
    'O encontro da luz dourada com as ondas do Atlântico.',
  ],
  [
    'amazonia',
    'Cores da Amazônia',
    'Amazonas, Brasil',
    16,
    'Uma arara-canindé entre as folhas da floresta tropical.',
  ],
].map(([name, title, place, lengthSeconds, description]) => ({
  videoId: `local-${name}`,
  title,
  place,
  lengthSeconds,
  description,
  author: CLIP_AUTHOR,
  authorId: CLIP_CHANNEL,
  thumbnail: `./clips/${name}.jpg`,
  file: `./clips/${name}.mp4`,
}))

export function searchClips(query) {
  const fold = value =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  return clips.filter(clip => fold(`${clip.title} ${clip.place} ${clip.description}`).includes(fold(query)))
}
