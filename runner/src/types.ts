export interface TutorialConfig {
  metadata: {
    title: string;
    description?: string;
    resolution?: string;
    fps?: number;
    bitrate?: string;
    output_filename?: string;
  };
  tts: Record<string, unknown>;
  style: Record<string, unknown>;
  assets?: Record<string, unknown>;
  steps: Step[];
}

export interface Step {
  id: string;
  type: 'navigate' | 'input' | 'click' | 'scroll' | 'wait' | 'obs' | 'drag';
  narration?: string;
  wait_after?: number;
  highlight?: boolean;
  zoom?: number;
  [key: string]: unknown;
}

export interface BrowserSegmentPlan {
  id: string;
  steps: Step[];
  startStepIndex: number;
}

export interface ClickAction {
  id: string;
  timeMs: number;
  x: number;
  y: number;
  highlight?: boolean;
  zoom?: number;
}
