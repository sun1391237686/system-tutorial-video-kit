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
  record?: {
    headless?: boolean;
    stealth?: boolean;
    noSandbox?: boolean;
  };
  steps: Step[];
}

export interface Step {
  id: string;
  type: 'navigate' | 'input' | 'click' | 'scroll' | 'wait' | 'obs' | 'drag';
  narration?: string;
  wait_after?: number;
  highlight?: boolean;
  spotlight?: boolean;
  glow?: {
    enabled?: boolean;
    color?: string;
    width?: number;
  };
  zoom?: number;
  cursor?: boolean;
  cursorMoveDurationMs?: number;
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
