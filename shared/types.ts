export interface Character {
  id: string;
  name: string;
  look: string;
  outfit: string;
}

export interface ShotLine {
  speaker: string;
  text: string;
}

export type GenerationErrorCode = 'overloaded' | 'content_filter' | 'timeout' | 'unknown';

export type TakeStatus = 'queued' | 'generating' | 'done' | 'error';

export interface Take {
  id: string;
  status: TakeStatus;
  seq: number;
  prompt: string;
  imageUrl?: string;
  errorCode?: GenerationErrorCode;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
}

export interface Shot {
  id: string;
  n: number;
  duration: number;
  characters: string[];
  /** Character id -> outfit, only where it differs from the character's default one. */
  outfits?: Record<string, string>;
  setting: string;
  camera: string;
  action: string;
  line: ShotLine | null;
  takes: Take[];
  approvedTakeId: string | null;
}

export interface Scene {
  text: string;
  createdAt: string;
}

export type ShotPatch = Partial<Pick<Shot, 'duration' | 'characters' | 'action' | 'line'>>;

export interface BoardMeta {
  llmProvider: 'gemini' | 'mock';
  maxConcurrent: number;
  generationSeconds: { min: number; max: number };
}

export interface BoardState {
  scene: Scene | null;
  shots: Shot[];
  characters: Character[];
  meta: BoardMeta;
  /** The scene being split right now, so a page reload does not lose it. */
  planning: Scene | null;
}

export type ShotStatus = 'waiting' | 'generating' | 'done' | 'error';

export type Issue =
  | { code: 'bad_json' | 'no_shots' }
  | { code: 'bad_shape'; details: string }
  | { code: 'too_many_shots'; count: number; max: number }
  | { code: 'duration'; shot: number; duration: number; min: number; max: number }
  | { code: 'unknown_characters'; shot: number; ids: string; known: string }
  | { code: 'empty_action'; shot: number }
  | { code: 'unknown_speaker' | 'speaker_not_in_shot'; shot: number; speaker: string }
  | { code: 'line_too_long'; shot: number; count: number; duration: number; max: number };

export type LlmFailure =
  'network' | 'overloaded' | 'rate_limit' | 'model_not_found' | 'rejected' | 'blocked' | 'empty';

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'NOT_FOUND'
  | 'PLANNING_IN_PROGRESS'
  | 'SHOT_BUSY'
  | 'TAKE_NOT_READY'
  | 'NOT_A_SCENE'
  | 'LLM_INVALID'
  | 'LLM_UNAVAILABLE'
  | 'SHOT_INVALID'
  | 'INTERNAL';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    issues?: Issue[];
    attempts?: number;
    reason?: LlmFailure;
  };
}
