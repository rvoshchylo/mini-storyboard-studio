import fs from 'node:fs/promises';
import path from 'node:path';
import { emptyBoard, type BoardData } from '../domain/board';
import type { BoardStore } from '../services/ports';

export class JsonStore implements BoardStore {
  private writing: Promise<void> = Promise.resolve();

  private constructor(
    private readonly file: string,
    readonly data: BoardData,
  ) {}

  static async open(file: string): Promise<JsonStore> {
    let raw: string;
    try {
      raw = await fs.readFile(file, 'utf8');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return new JsonStore(file, emptyBoard());
      throw e;
    }
    try {
      return new JsonStore(file, { ...emptyBoard(), ...(JSON.parse(raw) as Partial<BoardData>) });
    } catch {
      const backup = `${file}.corrupt-${Date.now()}`;
      await fs.rename(file, backup);
      console.warn(`[store] state file is corrupt, backed up to ${backup}; starting with an empty board`);
      return new JsonStore(file, emptyBoard());
    }
  }

  save(): Promise<void> {
    const json = JSON.stringify(this.data, null, 2);
    this.writing = this.writing
      .then(() => this.write(json))
      .catch((e: unknown) => console.error('[store] write failed:', e));
    return this.writing;
  }

  private async write(json: string): Promise<void> {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    await fs.writeFile(tmp, json, 'utf8');
    try {
      await fs.rename(tmp, this.file);
    } catch {
      // On Windows, renaming over a file that is being read can fail.
      await fs.writeFile(this.file, json, 'utf8');
    }
  }
}
