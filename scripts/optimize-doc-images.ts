import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const ROOT_DIR = process.cwd();
const SCREENS_DIR = path.join(ROOT_DIR, 'docs', 'screens');
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg']);
const MAX_WIDTH = 2200;
const PNG_COMPRESSION_LEVEL = 9;
const JPEG_QUALITY = 82;

type ImageResult = {
  filePath: string;
  beforeBytes: number;
  afterBytes: number;
  width: number;
  height: number;
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(1)} ${units[unitIndex]}`;
};

const collectImages = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        return collectImages(fullPath);
      }

      if (!entry.isFile()) {
        return [];
      }

      const extension = path.extname(entry.name).toLowerCase();
      return IMAGE_EXTENSIONS.has(extension) ? [fullPath] : [];
    }),
  );

  return files.flat();
};

const optimizeImage = async (filePath: string): Promise<ImageResult> => {
  const before = await stat(filePath);
  const extension = path.extname(filePath).toLowerCase();
  const instance = sharp(filePath, { animated: false });
  const metadata = await instance.metadata();

  const resized =
    metadata.width && metadata.width > MAX_WIDTH
      ? instance.resize({ width: MAX_WIDTH, withoutEnlargement: true })
      : instance;

  const buffer =
    extension === '.png'
      ? await resized
          .png({ compressionLevel: PNG_COMPRESSION_LEVEL, adaptiveFiltering: true })
          .toBuffer()
      : await resized.jpeg({ quality: JPEG_QUALITY, mozjpeg: true }).toBuffer();

  await sharp(buffer).toFile(filePath);

  const after = await stat(filePath);
  const finalMetadata = await sharp(filePath).metadata();

  return {
    filePath,
    beforeBytes: before.size,
    afterBytes: after.size,
    width: finalMetadata.width ?? metadata.width ?? 0,
    height: finalMetadata.height ?? metadata.height ?? 0,
  };
};

const main = async () => {
  const screensDirExists = await stat(SCREENS_DIR)
    .then(() => true)
    .catch(() => false);

  if (!screensDirExists) {
    console.error(`Missing directory: ${SCREENS_DIR}`);
    process.exitCode = 1;
    return;
  }

  const imagePaths = await collectImages(SCREENS_DIR);

  if (imagePaths.length === 0) {
    console.log('No images found in docs/screens/.');
    return;
  }

  const results: ImageResult[] = [];

  for (const imagePath of imagePaths) {
    const result = await optimizeImage(imagePath);
    results.push(result);
  }

  const totalBefore = results.reduce((sum, result) => sum + result.beforeBytes, 0);
  const totalAfter = results.reduce((sum, result) => sum + result.afterBytes, 0);
  const totalSaved = totalBefore - totalAfter;

  console.log(
    `Optimized ${results.length} image${results.length === 1 ? '' : 's'} in docs/screens/.`,
  );

  for (const result of results) {
    const relativePath = path.relative(ROOT_DIR, result.filePath);
    console.log(
      `- ${relativePath}: ${formatBytes(result.beforeBytes)} -> ${formatBytes(result.afterBytes)} (${result.width}x${result.height})`,
    );
  }

  console.log(
    `Total saved: ${formatBytes(totalSaved)} (${formatBytes(totalBefore)} -> ${formatBytes(totalAfter)})`,
  );
};

void main().catch((error: unknown) => {
  console.error('Failed to optimize documentation images.');
  console.error(error);
  process.exitCode = 1;
});
