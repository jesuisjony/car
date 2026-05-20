export function AppPreview(): JSX.Element {
  return (
    <div className="flex w-[430px] max-w-[86vw] items-center justify-center rounded-[34px] bg-[#111111] p-[34px]">
      <div className="flex w-[342px] max-w-full flex-col gap-2.5 rounded-[18px] border border-[#E5E3D9] bg-white p-4">
        <div className="flex items-center justify-between">
          <span className="text-[17px] font-extrabold leading-5 text-[#1C1C1C]">
            Buscar un viaje
          </span>
          <span className="text-xs font-extrabold leading-4 text-[#1C1C1C]">Disponible</span>
        </div>

        <div className="flex gap-3">
          <div className="flex w-[18px] flex-col items-center pt-2">
            <span className="size-2.5 rounded-[5px] bg-[#111111]" />
            <span className="h-11 w-0.5 bg-[#E5E3D9]" />
            <span className="size-2.5 rounded-[5px] bg-[#ECF39E]" />
          </div>
          <div className="flex flex-1 flex-col">
            <div className="flex flex-col justify-center py-1">
              <span className="text-[11px] font-extrabold leading-[14px] text-[#8A8A8A]">
                CIUDAD DE ORIGEN
              </span>
              <span className="text-xl font-extrabold leading-6 text-[#1C1C1C]">Buenos Aires</span>
            </div>
            <div className="my-1 h-px bg-[#E5E3D9]" />
            <div className="flex flex-col justify-center py-1">
              <span className="text-[11px] font-extrabold leading-[14px] text-[#8A8A8A]">
                CIUDAD DE DESTINO
              </span>
              <span className="text-xl font-extrabold leading-6 text-[#1C1C1C]">Pinamar</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <div className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#DDE884] bg-[#ECF39E] py-2.5">
            <span className="size-3.5 rounded-[3px] bg-[#1C1C1C]" />
            <span className="text-xs font-extrabold leading-4 text-[#1C1C1C]">Hoy</span>
          </div>
          <div className="flex flex-1 items-center justify-center rounded-xl border border-[#E5E3D9] bg-white py-2.5">
            <span className="text-xs font-extrabold leading-4 text-[#1C1C1C]">1 asiento</span>
          </div>
        </div>

        <div className="flex h-[54px] items-center justify-center rounded-2xl bg-[#111111]">
          <span className="text-base font-bold leading-5 text-white">Buscar viajes</span>
        </div>
      </div>
    </div>
  );
}
