export function createLimiter(limit: number) {
  let active = 0;
  const waiting: (() => void)[] = [];

  const pump = () => {
    while (active < limit && waiting.length) {
      active++;
      waiting.shift()!();
    }
  };

  return {
    run<T>(task: () => Promise<T>): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        waiting.push(() => {
          (async () => task())()
            .then(resolve, reject)
            .finally(() => {
              active--;
              pump();
            });
        });
        pump();
      });
    },
  };
}

export type Limiter = ReturnType<typeof createLimiter>;
