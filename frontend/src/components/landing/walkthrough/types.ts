export interface CameraStop {
  t: number;
  room: string;
  floor: number;
  fov: number;
  pos: [number, number, number];
  look: [number, number, number];
}

export interface CameraPathData {
  units: string;
  plot: { x: [number, number]; z: [number, number] };
  house: { x: [number, number]; z: [number, number]; gf_y: number; uf_y: number; ceil_h: number };
  pool: { x: [number, number]; z: [number, number] };
  doors: {
    mainDoorRange: [number, number];
    terraceDoorRange: [number, number];
  };
  stops: CameraStop[];
}
