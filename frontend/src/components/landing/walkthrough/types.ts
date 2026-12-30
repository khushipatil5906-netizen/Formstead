export interface CameraStop {
  t: number;
  room: string;
  stage?: "table" | "plan" | "rise" | "outside" | "inside" | "model";
  floor: number;
  fov: number;
  pos: [number, number, number];
  look: [number, number, number];
}

export interface CameraPathData {
  units: string;
  plot: { x: [number, number]; z: [number, number] };
  table?: { x?: [number, number]; z?: [number, number]; radius?: number };
  house: { x: [number, number]; z: [number, number]; gf_y: number; uf_y: number; ceil_h: number };
  pool: { x: [number, number]; z: [number, number] };
  timeline?: {
    tableEnd: number;
    planStart: number;
    planEnd: number;
    riseStart: number;
    riseEnd: number;
    tourStart: number;
    tourEnd: number;
    pullbackStart: number;
  };
  doors: {
    mainDoorRange: [number, number];
    terraceDoorRange: [number, number];
  };
  stops: CameraStop[];
}

export interface FloorPlanDoorArc {
  hinge: [number, number];
  radius: number;
  a0: number;
  a1: number;
}

export interface FloorPlanLabel {
  text: string;
  x: number;
  z: number;
}

export interface FloorPlanData {
  walls: [number, number, number, number][];
  windows: [number, number, number, number][];
  doors: FloorPlanDoorArc[];
  stairs: [number, number, number, number][];
  pool: [number, number, number, number][];
  plot: [number, number, number, number][];
  labels: FloorPlanLabel[];
  northArrow: { x: number; z: number; len: number };
}

export interface FurnitureAnchor {
  name: string;
  room: string;
  floor: number;
  pos: [number, number, number];
  size: [number, number, number];
  rotY: number;
  category: string;
}

export interface VillaDebugMetrics {
  drawCalls: number;
  triangles: number;
  textures: number;
  geometries: number;
  p: number;
  targetP: number;
  speedMps: number;
  label: string;
  inView: boolean;
  mobileMode: boolean;
  reducedMotion: boolean;
  camPos: [number, number, number];
}
