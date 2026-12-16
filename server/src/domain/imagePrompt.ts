import type { Character, Shot } from '../../../shared/types';

export function buildImagePrompt(shot: Shot, characters: Character[]): string {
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
