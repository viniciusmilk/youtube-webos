import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getChannel, getChannelVideos } from '../services/invidiousApi';
import VideoGrid from '../components/VideoGrid';
import Layout from '../components/Layout';

export default function ChannelPage() {
  const { channelId } = useParams();

  const { data: channelData, isLoading: isChannelLoading } = useQuery({
    queryKey: ['channel', channelId],
    queryFn: () => getChannel(channelId),
  });

  const { data: videos, isLoading: isVideosLoading } = useQuery({
    queryKey: ['channelVideos', channelId],
    queryFn: () => getChannelVideos(channelId),
  });

  if (isChannelLoading || isVideosLoading) return <div>Carregando...</div>;

  return (
    <Layout>
      {channelData && (
        <>
          <h1>{channelData.author}</h1>
          <p>{channelData.description}</p>
        </>
      )}
      <h2>Vídeos</h2>
      {videos && <VideoGrid videos={videos.videos} />}
    </Layout>
  );
}
