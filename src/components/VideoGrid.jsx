import VideoCard from './VideoCard'
import styles from './VideoGrid.module.css'

export default function VideoGrid({ videos, group = 'videos', initial = false }) {
  return (
    <div className={styles.grid} data-row data-grid>
      {videos.map((video, i) => (
        <VideoCard initial={initial && i === 0} key={video.videoId} video={video} group={group} />
      ))}
    </div>
  )
}
