import { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';

export function useStationAccess() {
  const { isAdmin, assignments } = useAuth();

  const assignedStationIds = useMemo(
    () => new Set(assignments.map((a) => a.station_id)),
    [assignments]
  );

  const filterStations = <T extends { id: string }>(stations: T[]): T[] => {
    if (isAdmin) return stations;
    return stations.filter((s) => assignedStationIds.has(s.id));
  };

  const filterByStationId = <T extends { stationId: string }>(items: T[]): T[] => {
    if (isAdmin) return items;
    return items.filter((item) => assignedStationIds.has(item.stationId));
  };

  return { isAdmin, assignedStationIds, filterStations, filterByStationId };
}
