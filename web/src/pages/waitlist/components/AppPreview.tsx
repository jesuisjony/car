export function AppPreview(): JSX.Element {
  return (
    <div className="relative h-[590px] w-[410px] max-w-[86vw] overflow-hidden rounded-t-[52px] border-[10px] border-b-0 border-[#050505] bg-[#fffaf2] shadow-[0_28px_80px_rgba(5,5,5,0.24)]">
      <div className="mx-auto flex h-full w-full max-w-[390px] flex-col px-6 pt-8">
        <div className="flex items-center justify-between text-[#0b132b]">
          <span className="text-[17px] font-extrabold">9:41</span>
          <span className="text-[18px] font-extrabold tracking-[0.08em]">•••</span>
        </div>

        <div className="mt-9 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-full bg-[#d9c6ff] text-[16px] font-extrabold text-[#14213d]">
              CG
            </div>
            <div>
              <p className="text-[15px] font-medium leading-5 text-[#5b6270]">Buen dia,</p>
              <p className="text-[22px] font-extrabold leading-6 text-[#14213d]">Cecilia</p>
            </div>
          </div>
          <div className="flex size-10 items-center justify-center rounded-full border border-[#e4dfd7] bg-white">
            <span className="size-2.5 rounded-full bg-[#47b986]" />
          </div>
        </div>

        <div className="mt-7 flex rounded-[10px] bg-[#edf5f1] p-1.5">
          <div className="flex h-10 flex-1 items-center justify-center rounded-[8px] bg-white text-[16px] font-extrabold text-[#14213d] shadow-[0_6px_16px_rgba(5,5,5,0.08)]">
            Buscar
          </div>
          <div className="flex h-10 flex-1 items-center justify-center text-[16px] font-bold text-[#5d625f]">
            Ofrecer
          </div>
        </div>

        <div className="mt-5 rounded-[18px] border border-[#ece5dc] bg-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[20px] font-extrabold leading-6 text-[#14213d]">Buscar un viaje</h3>
            <span className="text-[12px] font-extrabold text-[#3aae73]">Disponible</span>
          </div>

          <div className="mt-4 grid grid-cols-[18px_1fr] gap-x-3">
            <div className="flex flex-col items-center pt-1">
              <span className="size-2.5 rounded-full bg-[#37aa78]" />
              <span className="h-10 w-px bg-[#d9d9d9]" />
              <span className="size-2.5 rounded-full bg-[#cf8827]" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase leading-4 text-[#7a7f86]">
                Ciudad de salida
              </p>
              <p className="text-[20px] font-extrabold leading-6 text-[#14213d]">Buenos Aires</p>
              <div className="my-2 h-px bg-[#e9e4dc]" />
              <p className="text-[11px] font-extrabold uppercase leading-4 text-[#7a7f86]">
                Ciudad de destino
              </p>
              <p className="text-[20px] font-extrabold leading-6 text-[#14213d]">Pinamar</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="flex h-11 items-center justify-center rounded-[8px] border border-[#45b77c] bg-[#f3fbf7] text-[15px] font-extrabold text-[#14213d]">
              Hoy
            </div>
            <div className="flex h-11 items-center justify-center rounded-[8px] border border-[#e0e1e4] bg-[#f4f5f7] text-[15px] font-extrabold text-[#5d5f65]">
              1 asiento
            </div>
          </div>

          <div className="mt-3 flex h-14 items-center justify-center rounded-[14px] bg-[#14213d] text-[16px] font-extrabold text-white">
            Buscar viajes
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[19px] font-extrabold text-[#14213d]">Rutas recientes</h3>
            <span className="text-[13px] font-extrabold text-[#63439b]">Ver todas</span>
          </div>
          <div className="mt-2 rounded-t-[18px] border border-[#ece5dc] bg-white px-4 py-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[15px] font-extrabold leading-5 text-[#14213d]">
                  Buenos Aires → Santa Fe
                </p>
                <p className="text-[13px] font-medium leading-5 text-[#6b7280]">
                  Hoy · 2 opciones cerca
                </p>
              </div>
              <p className="text-[15px] font-extrabold leading-5 text-[#a14f3d]">ARS 3.200</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
