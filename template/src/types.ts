import type { Caption } from '@remotion/captions';

export interface StepAudioTiming {
  stepId: string;
  startMs: number;
  endMs: number;
  durationMs: number;
}

export interface AudioInfo {
  durationMs: number;
  steps: Record<string, number>;
  stepTimings: StepAudioTiming[];
}

export interface BrowserSegment {
  id: string;
  type: 'browser';
  src: string;
  segmentIndex: number;
  startTimeMs: number;
  endTimeMs: number;
  audioDurationMs: number;
  videoDurationMs: number;
  playbackRate: number;
  stepIds: string[];
}

export interface ObsClip {
  id: string;
  type: 'obs';
  src: string;
  mode?: 'manual' | 'mcp';
  duration?: number;
}

export type Clip = BrowserSegment | ObsClip;

export interface Metadata {
  fps: number;
  durationInFrames: number;
  videoDuration: number;
  audioDuration: number;
  playbackRate: number;
  segments: BrowserSegment[];
  captions: Caption[];
  clickActions: ClickAction[];
  stepTimeline: StepTimeline;
  clips: Clip[];
  config: TutorialConfig;
  intro: IntroCard | null;
  outro: OutroCard | null;
  sections: SectionTitle[];
}

export interface IntroCard {
  title: string;
  subtitle?: string;
  startFrame: number;
  durationInFrames: number;
}

export interface OutroCard {
  text: string;
  startFrame: number;
  durationInFrames: number;
}

export interface SectionTitle {
  id: string;
  title: string;
  subtitle?: string;
  stepNumber: number;
  startFrame: number;
  durationInFrames: number;
}

export interface StepTimeline {
  steps: Array<{
    id: string;
    type: string;
    startTimeMs: number;
  }>;
}

export interface ClickAction {
  id: string;
  timeMs: number;
  x: number;
  y: number;
  width?: number;
  height?: number;
  highlight?: boolean;
  glow?: {
    enabled?: boolean;
    color?: string;
    width?: number;
  };
  spotlight?: boolean;
  zoom?: number;
  cursor?: boolean;
  cursorMoveDurationMs?: number;
}

export interface TutorialConfig {
  metadata: {
    title: string;
    description?: string;
    resolution?: string;
    fps?: number;
    bitrate?: string;
    output_filename?: string;
  };
  tts: {
    provider?: string;
    voice?: string;
    rate?: string;
    volume?: string;
    pitch?: string;
  };
  style: {
    camera_mode?: 'flat' | '2.5d';
    screen?: {
      enabled?: boolean;
      rotate_x?: number;
      rotate_y?: number;
      rotate_z?: number;
      scale?: number;
      radius?: number;
      border_width?: number;
      border_color?: string;
      shadow_color?: string;
      shadow_blur?: number;
      shadow_offset_x?: number;
      shadow_offset_y?: number;
      reflection_enabled?: boolean;
      reflection_alpha?: number;
      reflection_height?: number;
      background_type?: 'solid' | 'gradient' | 'image' | 'particle-wave' | 'flowing-grid';
      background_color?: string;
      background_gradient?: string;
      background_image?: string;
      background_size?: 'cover' | 'contain';
      particle?: {
        color?: string;
        count?: number;
        size?: number;
        wave_speed?: number;
        wave_amplitude?: number;
        wave_frequency?: number;
      };
      grid?: {
        line_color?: string;
        spacing?: number;
        speed?: number;
        angle?: number;
        line_width?: number;
      };
      animation?: 'none' | 'tilt-in';
      animation_duration_frames?: number;
    };
    subtitle?: {
      mode?: 'lyric' | 'word' | 'none';
      position?: 'bottom' | 'center';
      font_size?: number;
      max_width?: string;
    };
    cursor?: {
      show?: boolean;
      style?: 'arrow' | 'arrow-glow' | 'dot';
      color?: string;
    };
    highlight?: {
      enabled?: boolean;
      type?: 'spotlight' | 'circle' | 'zoom';
      duration_ms?: number;
      radius?: number;
      glow?: {
        color?: string;
        width?: number;
      };
      spotlight?: {
        dim_color?: string;
        border_color?: string;
      };
    };
  };
  assets?: {
    intro?: { enabled?: boolean; title?: string; subtitle?: string; duration_seconds?: number };
    outro?: { enabled?: boolean; text?: string; duration_seconds?: number };
  };
  steps: Step[];
}

export interface Step {
  id: string;
  type: 'navigate' | 'input' | 'click' | 'scroll' | 'wait' | 'obs' | 'drag';
  narration?: string;
  wait_after?: number;
  highlight?: boolean;
  zoom?: number;
  section?: string;
  [key: string]: unknown;
}
