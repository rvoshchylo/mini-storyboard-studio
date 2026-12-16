import type { Character, Shot, Take } from './types';

type PictureFields = Pick<Shot, 'characters' | 'outfits' | 'setting' | 'camera' | 'action'>;

export function buildImagePrompt(shot: PictureFields, characters: Character[]): string {
  const who = shot.characters
    .map((id) => characters.find((c) => c.id === id))
    .filter((c): c is Character => Boolean(c))
    .map((c) => `${c.name} (${c.look}; ${shot.outfits?.[c.id] ?? c.outfit})`)
    .join(', ');
  return [
    shot.setting && `Setting: ${shot.setting}.`,
    shot.camera && `Camera: ${shot.camera}.`,
    who && `Characters: ${who}.`,
    `Action: ${shot.action}`,
    'Vertical 9:16 cinematic frame.',
  ]
    .filter(Boolean)
    .join(' ');
}

/** The frame was drawn from a description that the shot no longer has. */
export const isStale = (take: Take, shot: PictureFields, characters: Character[]): boolean =>
  take.status === 'done' && take.prompt !== buildImagePrompt(shot, characters);
