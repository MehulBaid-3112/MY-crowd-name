export type LocationCategory = 'Mess' | 'Bus' | 'Lecture Hall' | 'Ground';

export interface Camera {
  id: string;
  name: string;
  category: LocationCategory;
  streamUrl: string;
  useWebcam: boolean;
}
