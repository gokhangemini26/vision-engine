export interface AssetIntent {
  category: string;
  type: string;
  generator: string;
  materials: string[];
}

export interface CameraIntent {
  profile: string;
  fov: number;
  movement: string;
}

export interface LightingIntent {
  style: string;
  key: string;
  mood: string;
}

export interface EnvironmentIntent {
  background: string;
  sky: string;
  atmosphere: string;
}

export interface TypographyIntent {
  headline: string;
  subtitle: string;
}

export interface SceneIntent {
  name?: string;
  asset: AssetIntent;
  camera: CameraIntent;
  lighting: LightingIntent;
  environment: EnvironmentIntent;
  typography: TypographyIntent;
}
