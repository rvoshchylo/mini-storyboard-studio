const normalize = (text: string): string =>
  text
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[’‘ʼ]/g, "'")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .trim();

export const isInScript = (line: string, script: string): boolean =>
  ` ${normalize(script)} `.includes(` ${normalize(line)} `);
