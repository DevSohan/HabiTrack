"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { TileLayer, useMap } from "react-leaflet";
import { BASEMAPS } from "@/lib/basemaps";

export default function BasemapControl() {
  const map = useMap();
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [portalTarget, setPortalTarget] = useState<Element | null>(null);

  useEffect(() => {
    setPortalTarget(map.getContainer().querySelector(".leaflet-top.leaflet-right"));
  }, [map]);

  const active = BASEMAPS[activeIdx];

  return (
    <>
      <TileLayer
        key={active.name}
        url={active.url}
        attribution={active.attribution}
        {...(active.subdomains !== undefined ? { subdomains: active.subdomains } : {})}
        maxZoom={active.maxZoom ?? 19}
      />
      {portalTarget
        ? createPortal(
            <div className="leaflet-control m-[10px]">
              <button
                type="button"
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-md transition hover:bg-gray-50"
                onClick={() => setOpen((current) => !current)}
              >
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                <span>Basemap</span>
              </button>
              <div
                className={[
                  "mt-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-md",
                  "transition-[max-height,opacity] duration-[250ms] ease-in-out",
                  open ? "max-h-64 opacity-100" : "pointer-events-none max-h-0 opacity-0",
                ].join(" ")}
              >
                {BASEMAPS.map((basemap, index) => {
                  const activeItem = index === activeIdx;
                  return (
                    <button
                      key={basemap.name}
                      type="button"
                      className={[
                        "block w-full px-4 py-2 text-left text-xs transition",
                        activeItem
                          ? "bg-emerald-50 font-semibold text-emerald-700"
                          : "text-slate-700 hover:bg-slate-50",
                      ].join(" ")}
                      onClick={() => {
                        setActiveIdx(index);
                        setOpen(false);
                      }}
                    >
                      {basemap.name}
                    </button>
                  );
                })}
              </div>
            </div>,
            portalTarget,
          )
        : null}
    </>
  );
}
