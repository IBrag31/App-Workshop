import { z } from "zod";
import type { Device } from "../model";
const box = z.strictObject({
  x0: z.number(),
  y0: z.number(),
  x1: z.number(),
  y1: z.number(),
});
const fragment = z.strictObject({
  text: z.string(),
  confidence: z.number().nullable(),
  box,
});
const coordinate = z.number().min(0).max(100);
export const scanSchema = z.strictObject({
  version: z.literal(1),
  id: z.uuid(),
  deviceId: z.string().nullable(),
  at: z.iso.datetime(),
  raw: z.string(),
  corrected: z.string(),
  confidence: z.number().nullable(),
  engine: z.string(),
  state: z.enum(["complete", "empty"]),
  language: z.string(),
  durationMs: z.number().nonnegative(),
  passes: z
    .array(
      z.strictObject({
        label: z.string(),
        text: z.string(),
        confidence: z.number().nullable(),
        ms: z.number(),
        line: z.string().optional(),
        chosen: z.boolean(),
      }),
    )
    .optional(),
  lines: z.array(fragment.extend({ characters: z.array(fragment) })),
  transform: z.strictObject({
    points: z
      .array(z.strictObject({ x: coordinate, y: coordinate }))
      .length(4)
      .optional(),
    angle: z.number(),
    zoom: z.number().positive(),
    crop: z.strictObject({
      left: coordinate,
      top: coordinate,
      right: coordinate,
      bottom: coordinate,
    }),
    width: z.number().positive(),
    height: z.number().positive(),
    binary: z.boolean(),
  }),
});
export type Scan = z.infer<typeof scanSchema>;
export type Picture = Device["pictures"][number];
export type Attachment = { src: string; thumb: string; scan: Scan };
export function attach(d: Device, { src, thumb, scan }: Attachment) {
  const pictures = [...d.pictures];
  let index = pictures.findIndex((p) => p.src === src);
  if (index < 0) {
    index = pictures.length;
    pictures.push({ src, thumb, main: !index, kind: "Plaque signalétique" });
  }
  const pic = pictures[index];
  pictures[index] = {
    ...pic,
    scans: [...(pic.scans ?? []), { ...scan, deviceId: d.id }],
  };
  return { ...d, pictures };
}
