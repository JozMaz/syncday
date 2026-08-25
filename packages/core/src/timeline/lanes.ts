import type { DaySegment } from '../domain';

export interface LaidOutSegment {
  segment: DaySegment;
  lane: number;
  laneCount: number;
}

function clusterize(segments: DaySegment[]): DaySegment[][] {
  const clusters: DaySegment[][] = [];
  let current: DaySegment[] = [];
  let clusterEnd = -1;

  for (const segment of segments) {
    if (current.length > 0 && segment.startMinute >= clusterEnd) {
      clusters.push(current);
      current = [];
      clusterEnd = -1;
    }
    current.push(segment);
    clusterEnd = Math.max(clusterEnd, segment.endMinute);
  }
  if (current.length > 0) clusters.push(current);
  return clusters;
}

function layoutCluster(cluster: DaySegment[]): LaidOutSegment[] {
  const laneEnds: number[] = [];
  const placed = cluster.map((segment) => {
    let lane = laneEnds.findIndex((end) => end <= segment.startMinute);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = segment.endMinute;
    return { segment, lane };
  });
  return placed.map((item) => ({ ...item, laneCount: laneEnds.length }));
}

export function assignLanes(segments: DaySegment[]): LaidOutSegment[] {
  return clusterize(segments).flatMap(layoutCluster);
}

export function hasOverlaps(segments: DaySegment[]): boolean {
  return assignLanes(segments).some((item) => item.laneCount > 1);
}
