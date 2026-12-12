import { useQuery } from '@tanstack/react-query';
import type { EventDTO, VenueListItemDTO } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { MapLibreView } from '../components/MapLibreView';

export function MapPage() {
  const { data: clubsData } = useQuery({
    queryKey: ['map-clubs'],
    queryFn: () => apiFetch<{ venues: VenueListItemDTO[] }>('/api/v1/venues?kind=club'),
  });
  const { data: barsData } = useQuery({
    queryKey: ['map-bars'],
    queryFn: () => apiFetch<{ venues: VenueListItemDTO[] }>('/api/v1/venues?kind=bar'),
  });
  const { data: eventsData } = useQuery({
    queryKey: ['map-events'],
    queryFn: () => apiFetch<{ events: EventDTO[] }>('/api/v1/events'),
  });

  return (
    <MapLibreView
      clubs={clubsData?.venues || []}
      bars={barsData?.venues || []}
      events={eventsData?.events || []}
      heightClass="h-[calc(100vh-4rem)]"
    />
  );
}
