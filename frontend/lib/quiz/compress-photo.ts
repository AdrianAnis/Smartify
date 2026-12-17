import { FULL_CROP, type CropRect, type Rotation } from "./crop";

const MAX_SIDE = 1600;
const PREVIEW_SIDE = 1200;
const JPEG_QUALITY = 0.8;

export class PhotoReadError extends Error {}

async function openBitmap(file: File) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoReadError(`Foto "${file.name}" tidak bisa dibuka. Gunakan foto berformat JPG atau PNG.`);
  }
}

function drawRotated(bitmap: ImageBitmap, rotation: Rotation, scale: number) {
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const sideways = rotation === 90 || rotation === 270;
  const canvas = document.createElement("canvas");
  canvas.width = sideways ? height : width;
  canvas.height = sideways ? width : height;
  const context = canvas.getContext("2d");
  context?.translate(canvas.width / 2, canvas.height / 2);
  context?.rotate((rotation * Math.PI) / 180);
  context?.drawImage(bitmap, -width / 2, -height / 2, width, height);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, file: File) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new PhotoReadError(`Foto "${file.name}" tidak bisa diproses. Coba pilih foto lain.`))),
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
}

export async function previewPhoto(file: File, rotation: Rotation) {
  const bitmap = await openBitmap(file);
  const canvas = drawRotated(bitmap, rotation, Math.min(1, PREVIEW_SIDE / Math.max(bitmap.width, bitmap.height)));
  bitmap.close();
  const blob = await toBlob(canvas, file);
  return { url: URL.createObjectURL(blob), width: canvas.width, height: canvas.height };
}

export async function compressPhoto(file: File, crop: CropRect = FULL_CROP, rotation: Rotation = 0): Promise<File> {
  const bitmap = await openBitmap(file);
  const source = drawRotated(bitmap, rotation, 1);
  bitmap.close();

  const sourceX = Math.round(source.width * crop.x);
  const sourceY = Math.round(source.height * crop.y);
  const sourceWidth = Math.max(1, Math.round(source.width * crop.width));
  const sourceHeight = Math.max(1, Math.round(source.height * crop.height));

  const scale = Math.min(1, MAX_SIDE / Math.max(sourceWidth, sourceHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sourceWidth * scale));
  canvas.height = Math.max(1, Math.round(sourceHeight * scale));
  canvas.getContext("2d")?.drawImage(source, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);

  const blob = await toBlob(canvas, file);
  const baseName = file.name.replace(/\.[^.]+$/, "") || "foto";
  return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
}
