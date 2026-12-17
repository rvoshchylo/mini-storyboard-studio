import type { LlmClient, LlmMessage } from './types';

type MockShot = {
  duration: number;
  characters: string[];
  outfits?: Record<string, string>;
  setting: string;
  camera: string;
  action: string;
  line: { speaker: string; text: string } | null;
};

const ROOF = 'rooftop restaurant, evening';
const ROOF_LATE = 'rooftop restaurant, empty, dark night';
const LATER_MAYA = "red silk slip dress, Claire's grey suit jacket over her shoulders";
const LATER_CLAIRE = 'white shirt, grey suit trousers, no jacket';

const GOOD: MockShot[] = [
  {
    duration: 4,
    characters: ['maya'],
    setting: ROOF,
    camera: 'wide, city lights behind',
    action: 'Maya waits at a corner table and checks her phone. No messages.',
    line: null,
  },
  {
    duration: 3,
    characters: ['claire', 'maya'],
    setting: ROOF,
    camera: 'medium',
    action: 'Claire arrives out of breath and sits without asking.',
    line: null,
  },
  {
    duration: 6,
    characters: ['claire'],
    setting: ROOF,
    camera: 'close-up',
    action: 'Claire leans in, speaking urgently.',
    line: {
      speaker: 'claire',
      text: "You weren't supposed to find out like this. I wanted to tell you myself,",
    },
  },
  {
    duration: 4,
    characters: ['claire'],
    setting: ROOF,
    camera: 'close-up',
    action: 'Claire continues, pleading.',
    line: { speaker: 'claire', text: 'before the board meeting, before anyone from the family' },
  },
  {
    duration: 6,
    characters: ['claire'],
    setting: ROOF,
    camera: 'close-up',
    action: 'Claire keeps going, eyes fixed on Maya.',
    line: { speaker: 'claire', text: "could twist it into something it isn't, because I know how it looks" },
  },
  {
    duration: 4,
    characters: ['claire'],
    setting: ROOF,
    camera: 'close-up',
    action: 'Claire finishes, voice dropping.',
    line: { speaker: 'claire', text: 'and I know what you think of me right now.' },
  },
  {
    duration: 3,
    characters: ['maya'],
    setting: ROOF,
    camera: 'close-up',
    action: 'Maya stares back, unmoved.',
    line: { speaker: 'maya', text: 'Then tell me. Now.' },
  },
  {
    duration: 3,
    characters: ['maya', 'claire'],
    setting: ROOF,
    camera: 'over-the-table',
    action: 'A waiter sets down two glasses of wine. Neither of them touches it.',
    line: null,
  },
  {
    duration: 5,
    characters: ['claire', 'maya'],
    setting: ROOF,
    camera: 'insert, then close-up',
    action: 'Claire slides a folded document across the table. Maya reads it. Her hand shakes.',
    line: null,
  },
  {
    duration: 4,
    characters: ['maya', 'claire'],
    outfits: { maya: LATER_MAYA, claire: LATER_CLAIRE },
    setting: ROOF_LATE,
    camera: 'wide',
    action: "Later. Maya, wrapped in Claire's grey jacket, stands at the railing. Claire joins her.",
    line: null,
  },
  {
    duration: 3,
    characters: ['claire'],
    outfits: { claire: LATER_CLAIRE },
    setting: ROOF_LATE,
    camera: 'medium',
    action: 'Claire stands beside her, quiet and steady.',
    line: { speaker: 'claire', text: "I'm not leaving you alone with this." },
  },
  {
    duration: 3,
    characters: ['maya', 'claire'],
    outfits: { maya: LATER_MAYA, claire: LATER_CLAIRE },
    setting: ROOF_LATE,
    camera: 'close-up on hands',
    action: "Maya doesn't answer. She takes Claire's hand.",
    line: null,
  },
];

const BAD: MockShot[] = [
  GOOD[0]!,
  GOOD[1]!,
  {
    duration: 6,
    characters: ['claire'],
    setting: ROOF,
    camera: 'close-up',
    action: 'Claire speaks.',
    line: {
      speaker: 'claire',
      text: "You weren't supposed to find out like this. I wanted to tell you myself, before the board meeting, before anyone from the family could twist it into something it isn't, because I know how it looks and I know what you think of me right now.",
    },
  },
  {
    duration: 3,
    characters: ['maya'],
    setting: ROOF,
    camera: 'close-up',
    action: 'Maya stares back.',
    line: { speaker: 'maya', text: 'Then tell me. Now.' },
  },
  {
    duration: 3,
    characters: ['waiter'],
    setting: ROOF,
    camera: 'over-the-table',
    action: 'A waiter sets down two glasses of wine.',
    line: null,
  },
];

const toJson = (list: MockShot[]) => JSON.stringify({ shots: list.map((s, i) => ({ n: i + 1, ...s })) });

export class MockLlmClient implements LlmClient {
  constructor(
    private readonly flaky: boolean,
    private readonly delayMs = 1200,
  ) {}

  async complete(messages: LlmMessage[]): Promise<string> {
    await new Promise((r) => setTimeout(r, this.delayMs));
    const isFirstAttempt = messages.length === 1;
    return toJson(this.flaky && isFirstAttempt ? BAD : GOOD);
  }
}
