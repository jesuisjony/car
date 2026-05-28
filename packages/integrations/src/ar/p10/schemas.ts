import { z } from 'zod';

const nullableNumberSchema = z.preprocess((value) => {
  if (typeof value === 'string' && value.trim() !== '') {
    const numericValue = Number(value);

    return Number.isFinite(numericValue) ? numericValue : value;
  }

  return value;
}, z.number().nullable().optional());

export const p10StopSchema = z
  .object({
    id: z.number(),
    idPad: z.number().optional(),
    idPais: z.number().optional(),
    nombre: z.string().optional(),
    descripcion: z.string().optional(),
    text: z.string().optional(),
    value: z.string().optional(),
    label: z.string().optional(),
    esAgrupador: z.union([z.boolean(), z.number()]).optional(),
  })
  .passthrough();

export const p10StopsResponseSchema = z.array(p10StopSchema);

export const p10BusServiceSchema = z
  .object({
    claveSolicitud: z.string().min(1),
    indiceServicio: z.number().int().nonnegative(),
    idBusP10: z.number().int().optional(),
    idServicioP10: z.number().int().optional(),
    butacas: z.number().int().nonnegative().optional(),
    calidad: z.string().optional(),
    precio: z.number().nonnegative(),
    precioMoneda: z.string().optional(),
    fechaSalida: z.string().min(1),
    fechaLlegada: z.string().min(1),
    duracion: z.string().optional(),
    nombreProveedor: z.string().optional(),
    nombreProveedorTransportista: z.string().optional(),
    padOrigen: z.string().optional(),
    padDestino: z.string().optional(),
    nombreOrigen: z.string().optional(),
    nombreDestino: z.string().optional(),
    terminalOrigen: z.string().optional(),
    terminalDestino: z.string().optional(),
    imagenes: z.array(z.string()).optional(),
    compraHabilitada: z.boolean().optional(),
    piso: nullableNumberSchema,
  })
  .passthrough();

export const p10SearchResponseSchema = z
  .object({
    servicios: z.array(p10BusServiceSchema).default([]),
  })
  .passthrough();

export type P10Stop = z.infer<typeof p10StopSchema>;
export type P10BusService = z.infer<typeof p10BusServiceSchema>;
export type P10SearchResponse = z.infer<typeof p10SearchResponseSchema>;
