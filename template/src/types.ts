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
  highlight?: boolean;
  zoom?: number;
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
