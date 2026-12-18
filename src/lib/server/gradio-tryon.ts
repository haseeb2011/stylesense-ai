import fs from "node:fs/promises";
import path from "node:path";
import { Client } from "@gradio/client";

export class TryOnError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = "TRYON_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getHfToken(request?: Request): `hf_${string}` | undefined {
  const token =
    request?.headers.get("x-hf-token")?.trim() || process.env.HF_TOKEN?.trim();
  if (token && token.startsWith("hf_")) {
    return token as `hf_${string}`;
  }
  return undefined;
}

async function imageInputToBlob(input: string): Promise<Blob> {
  if (!input) {
    throw new TryOnError("Missing image input.", 400, "MISSING_IMAGE");
  }

  // Data URL
  const dataMatch = input.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataMatch) {
    const mimeType = dataMatch[1];
    const buf = Buffer.from(dataMatch[2], "base64");
    return new Blob([buf], { type: mimeType });
  }

  // Local public path (/catalog/...)
  if (input.startsWith("/")) {
    const safeRel = path.normalize(input).replace(/^(\.\.(\/|\\|$))+/, "");
    const absPath = path.join(process.cwd(), "public", safeRel);
    const buf = await fs.readFile(absPath);
    const ext = path.extname(absPath).toLowerCase();
    const mime =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";
    return new Blob([buf], { type: mime });
  }

  // HTTP URL
  if (input.startsWith("http://") || input.startsWith("https://")) {
    const res = await fetch(input);
    if (!res.ok) {
      throw new TryOnError(`Failed to fetch reference image (${res.status}).`, 400, "FETCH_REF_FAILED");
    }
    const contentType = res.headers.get("content-type") || "image/png";
    const arr = await res.arrayBuffer();
    return new Blob([arr], { type: contentType });
  }

  throw new TryOnError("Unsupported image format. Please upload a PNG, JPG, or WEBP image.", 400, "INVALID_IMAGE");
}

async function gradioFileToDataUrl(fileObj: unknown, hfToken?: string): Promise<string> {
  if (!fileObj) {
    throw new TryOnError("Virtual try-on engine returned an empty image.", 502, "EMPTY_OUTPUT");
  }

  let url: string | undefined;
  if (typeof fileObj === "string") {
    url = fileObj;
  } else if (typeof fileObj === "object" && fileObj !== null) {
    const rec = fileObj as Record<string, unknown>;
    if (typeof rec.url === "string") url = rec.url;
    else if (typeof rec.path === "string" && rec.path.startsWith("http")) url = rec.path;
  }

  if (!url) {
    throw new TryOnError("Could not resolve generated image URL from try-on service.", 502, "INVALID_OUTPUT");
  }

  if (url.startsWith("data:image/")) {
    return url;
  }

  const headers: Record<string, string> = {};
  if (hfToken) headers.Authorization = `Bearer ${hfToken}`;

  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new TryOnError(`Failed to download generated result (${res.status}).`, 502, "DOWNLOAD_FAILED");
  }
  const mime = res.headers.get("content-type") || "image/png";
  const buffer = Buffer.from(await res.arrayBuffer());
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new TryOnError(
              `${label} timed out after ${Math.round(ms / 1000)}s because the free GPU queue is busy. Please retry in a moment.`,
              504,
              "ENGINE_TIMEOUT"
            )
          );
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function normalizeGradioError(err: unknown, engineName: string): TryOnError {
  if (err instanceof TryOnError) return err;
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null && "message" in err
        ? String((err as { message: unknown }).message)
        : String(err);

  if (/ZeroGPU|quota|exceeded|queue|busy|429/i.test(raw)) {
    return new TryOnError(
      `${engineName} free GPU quota or queue is temporarily full. Wait 30–60s and retry (or add an optional free Hugging Face token in Profile & Settings).`,
      503,
      "ZEROGPU_BUSY"
    );
  }
  if (/face|detect|landmark|crop/i.test(raw)) {
    return new TryOnError(
      `${engineName} could not clearly detect a face in one of the uploaded photos. Please use a clear, front-facing portrait with good lighting.`,
      422,
      "FACE_NOT_DETECTED"
    );
  }
  return new TryOnError(`${engineName} error: ${raw}`, 502, "GRADIO_ERROR");
}

export async function runClothingTryOn({
  request,
  userImage,
  garmentImage,
  garmentDescription,
  autoCrop = false,
  denoiseSteps = 28,
  seed = 42,
}: {
  request?: Request;
  userImage: string;
  garmentImage: string;
  garmentDescription: string;
  autoCrop?: boolean;
  denoiseSteps?: number;
  seed?: number;
}): Promise<{ resultImageUrl: string; maskedImageUrl?: string }> {
  const hfToken = getHfToken(request);
  const userBlob = await imageInputToBlob(userImage);
  const garmentBlob = await imageInputToBlob(garmentImage);

  try {
    const client = await withTimeout(
      Client.connect("yisol/IDM-VTON", hfToken ? { token: hfToken } : undefined),
      15_000,
      "Connecting to IDM-VTON"
    );

    const prediction = await withTimeout(
      client.predict("/tryon", {
        dict: { background: userBlob, layers: [], composite: null },
        garm_img: garmentBlob,
        garment_des: garmentDescription || "stylish fashion garment",
        is_checked: true,
        is_checked_crop: autoCrop,
        denoise_steps: Math.min(40, Math.max(20, denoiseSteps)),
        seed,
      }),
      48_000,
      "Clothing Try-On (IDM-VTON)"
    );

    const data = prediction.data as unknown[];
    const resultImageUrl = await gradioFileToDataUrl(data?.[0], hfToken);
    let maskedImageUrl: string | undefined;
    try {
      if (data?.[1]) maskedImageUrl = await gradioFileToDataUrl(data[1], hfToken);
    } catch {
      maskedImageUrl = undefined;
    }
    return { resultImageUrl, maskedImageUrl };
  } catch (err) {
    throw normalizeGradioError(err, "Clothing Try-On");
  }
}

export async function runHairstyleTryOn({
  request,
  faceImage,
  shapeImage,
  colorImage,
  blending = "Article",
  poissonIters = 0,
  poissonErosion = 15,
}: {
  request?: Request;
  faceImage: string;
  shapeImage: string;
  colorImage?: string;
  blending?: "Article" | "Alternative_v1" | "Alternative_v2";
  poissonIters?: number;
  poissonErosion?: number;
}): Promise<{ resultImageUrl: string }> {
  const hfToken = getHfToken(request);
  const faceBlob = await imageInputToBlob(faceImage);
  const shapeBlob = await imageInputToBlob(shapeImage);
  const colorBlob = colorImage ? await imageInputToBlob(colorImage) : shapeBlob;

  try {
    const client = await withTimeout(
      Client.connect("AIRI-Institute/HairFastGAN", hfToken ? { token: hfToken } : undefined),
      15_000,
      "Connecting to HairFastGAN"
    );

    // Align/crop face, shape, and color portraits cleanly first
    const [alignedFaceRes, alignedShapeRes, alignedColorRes] = await withTimeout(
      Promise.all([
        client.predict("/resize_inner", { img: faceBlob, align: ["Face", "Shape", "Color"] }),
        client.predict("/resize_inner_1", { img: shapeBlob, align: ["Face", "Shape", "Color"] }),
        client.predict("/resize_inner_2", { img: colorBlob, align: ["Face", "Shape", "Color"] }),
      ]),
      22_000,
      "Aligning facial portraits"
    );

    const alignedFace = (alignedFaceRes.data as unknown[])?.[0] || faceBlob;
    const alignedShape = (alignedShapeRes.data as unknown[])?.[0] || shapeBlob;
    const alignedColor = (alignedColorRes.data as unknown[])?.[0] || colorBlob;

    const swapped = await withTimeout(
      client.predict("/swap_hair", {
        face: alignedFace,
        shape: alignedShape,
        color: alignedColor,
        blending,
        poisson_iters: poissonIters,
        poisson_erosion: poissonErosion,
      }),
      35_000,
      "Hairstyle Try-On (HairFastGAN)"
    );

    const data = swapped.data as unknown[];
    const errorBox = typeof data?.[1] === "string" ? data[1].trim() : "";
    if (errorBox) {
      throw new TryOnError(
        `Hairstyle engine could not complete transfer: ${errorBox}. Ensure both photos clearly show front-facing heads.`,
        422,
        "HAIR_TRANSFER_FAILED"
      );
    }

    const resultImageUrl = await gradioFileToDataUrl(data?.[0], hfToken);
    return { resultImageUrl };
  } catch (err) {
    throw normalizeGradioError(err, "Hairstyle Try-On");
  }
}
