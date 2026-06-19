type BunServeOptions = {
  port: number;
  hostname?: string;
  fetch(request: Request): Response | Promise<Response>;
};

type BunFile = Blob & {
  exists(): Promise<boolean>;
};

declare const Bun: {
  serve(options: BunServeOptions): unknown;
  file(path: string): BunFile;
};

interface ImportMeta {
  dir: string;
}
