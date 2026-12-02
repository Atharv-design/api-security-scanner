"use client";

import * as MapLibreGL from "maplibre-gl";
import type { PopupOptions, MarkerOptions } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";

if (typeof window !== "undefined") {
  MapLibreGL.setWorkerUrl(maplibreWorkerUrl);
}
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { X, Minus, Plus, Locate, Maximize, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const defaultStyles = {
  dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
};

type Theme = "light" | "dark";

function getDocumentTheme(): Theme | null {
  if (typeof document === "undefined") return null;
  if (document.documentElement.classList.contains("dark")) return "dark";
  if (document.documentElement.classList.contains("light")) return "light";
  return null;
}

function getSystemTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function useResolvedTheme(themeProp?: "light" | "dark"): Theme {
  const [detectedTheme, setDetectedTheme] = useState<Theme>(
    () => getDocumentTheme() ?? getSystemTheme(),
  );

  useEffect(() => {
    if (themeProp) return;

    const observer = new MutationObserver(() => {
      const docTheme = getDocumentTheme();
      if (docTheme) {
        setDetectedTheme(docTheme);
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = (e: MediaQueryListEvent) => {
      if (!getDocumentTheme()) {
        setDetectedTheme(e.matches ? "dark" : "light");
      }
    };
    mediaQuery.addEventListener("change", handleSystemChange);

    return () => {
      observer.disconnect();
      mediaQuery.removeEventListener("change", handleSystemChange);
    };
  }, [themeProp]);

  return themeProp ?? detectedTheme;
}

type MapContextValue = {
  map: MapLibreGL.Map | null;
  isLoaded: boolean;
};

const MapContext = createContext<MapContextValue | null>(null);

export function useMap() {
  const context = useContext(MapContext);
  if (!context) {
    throw new Error("useMap must be used within a Map component");
  }
  return context;
}

export type MapViewport = {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
};

type MapStyleOption = string | MapLibreGL.StyleSpecification;
type MapRef = MapLibreGL.Map | null;

function assignMapRef(
  ref: ForwardedRef<MapLibreGL.Map>,
  value: MapLibreGL.Map | null,
) {
  if (typeof ref === "function") {
    ref(value);
    return;
  }
  if (ref) {
    ref.current = value;
  }
}

export type MapProps = {
  children?: ReactNode;
  className?: string;
  theme?: Theme;
  styles?: {
    light?: MapStyleOption;
    dark?: MapStyleOption;
  };
  projection?: MapLibreGL.ProjectionSpecification;
  viewport?: Partial<MapViewport>;
  onViewportChange?: (viewport: MapViewport) => void;
} & Omit<MapLibreGL.MapOptions, "container" | "style">;

function DefaultLoader() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className="flex gap-1.5">
        <span className="size-2 animate-pulse rounded-full bg-[#BC6FF1]" />
        <span className="size-2 animate-pulse rounded-full bg-[#892CDC] [animation-delay:150ms]" />
        <span className="size-2 animate-pulse rounded-full bg-[#52057B] [animation-delay:300ms]" />
      </div>
    </div>
  );
}

function getViewport(map: MapLibreGL.Map): MapViewport {
  const center = map.getCenter();
  return {
    center: [center.lng, center.lat],
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  };
}

export const Map = forwardRef<MapRef, MapProps>(function Map(
  {
    children,
    className,
    theme: themeProp,
    styles,
    projection,
    viewport,
    onViewportChange,
    ...props
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<MapLibreGL.Map | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isStyleLoaded, setIsStyleLoaded] = useState(false);
  const currentStyleRef = useRef<MapStyleOption | null>(null);
  const styleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const internalUpdateRef = useRef(false);
  const resolvedTheme = useResolvedTheme(themeProp);

  const isControlled = viewport !== undefined && onViewportChange !== undefined;

  const onViewportChangeRef = useRef(onViewportChange);
  onViewportChangeRef.current = onViewportChange;

  const mapStyles = useMemo(
    () => ({
      dark: styles?.dark ?? defaultStyles.dark,
      light: styles?.light ?? defaultStyles.light,
    }),
    [styles],
  );

  useEffect(() => {
    assignMapRef(ref, mapInstance);
    return () => {
      assignMapRef(ref, null);
    };
  }, [ref, mapInstance]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver(() => {
      mapInstance?.resize();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [mapInstance]);

  const clearStyleTimeout = useCallback(() => {
    if (styleTimeoutRef.current) {
      clearTimeout(styleTimeoutRef.current);
      styleTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const initialStyle =
      resolvedTheme === "dark" ? mapStyles.dark : mapStyles.light;
    currentStyleRef.current = initialStyle;

    const map = new MapLibreGL.Map({
      container: containerRef.current,
      style: initialStyle,
      renderWorldCopies: false,
      attributionControl: {
        compact: true,
      },
      ...props,
      ...viewport,
    });

    const styleDataHandler = () => {
      clearStyleTimeout();
      styleTimeoutRef.current = setTimeout(() => {
        setIsStyleLoaded(true);
        if (projection) {
          map.setProjection(projection);
        }
      }, 100);
    };
    const loadHandler = () => setIsLoaded(true);

    const handleMove = () => {
      if (internalUpdateRef.current) return;
      onViewportChangeRef.current?.(getViewport(map));
    };

    map.on("load", loadHandler);
    map.on("styledata", styleDataHandler);
    map.on("move", handleMove);
    setMapInstance(map);

    return () => {
      clearStyleTimeout();
      map.off("load", loadHandler);
      map.off("styledata", styleDataHandler);
      map.off("move", handleMove);
      map.remove();
      setIsLoaded(false);
      setIsStyleLoaded(false);
      setMapInstance(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapInstance || !isControlled || !viewport) return;
    if (mapInstance.isMoving()) return;

    const current = getViewport(mapInstance);
    const next = {
      center: viewport.center ?? current.center,
      zoom: viewport.zoom ?? current.zoom,
      bearing: viewport.bearing ?? current.bearing,
      pitch: viewport.pitch ?? current.pitch,
    };

    if (
      next.center[0] === current.center[0] &&
      next.center[1] === current.center[1] &&
      next.zoom === current.zoom &&
      next.bearing === current.bearing &&
      next.pitch === current.pitch
    ) {
      return;
    }

    internalUpdateRef.current = true;
    mapInstance.jumpTo(next);
    internalUpdateRef.current = false;
  }, [mapInstance, isControlled, viewport]);

  useEffect(() => {
    if (!mapInstance || !resolvedTheme) return;

    const newStyle =
      resolvedTheme === "dark" ? mapStyles.dark : mapStyles.light;

    if (currentStyleRef.current === newStyle) return;

    clearStyleTimeout();
    currentStyleRef.current = newStyle;
    setIsStyleLoaded(false);

    mapInstance.setStyle(newStyle, { diff: true });
  }, [mapInstance, resolvedTheme, mapStyles, clearStyleTimeout]);

  useEffect(() => {
    if (!mapInstance || !isStyleLoaded || !projection) return;
    mapInstance.setProjection(projection);
  }, [mapInstance, isStyleLoaded, projection]);

  const contextValue = useMemo(
    () => ({
      map: mapInstance,
      isLoaded: isLoaded && isStyleLoaded,
    }),
    [mapInstance, isLoaded, isStyleLoaded],
  );

  return (
    <MapContext.Provider value={contextValue}>
      <div
        ref={containerRef}
        className={cn("relative h-full w-full", className)}
        style={{ position: "relative", width: "100%", height: "100%" }}
      >
        {!isLoaded && <DefaultLoader />}
        {mapInstance && children}
      </div>
    </MapContext.Provider>
  );
});

type MarkerContextValue = {
  marker: MapLibreGL.Marker;
  map: MapLibreGL.Map | null;
};

const MarkerContext = createContext<MarkerContextValue | null>(null);

function useMarkerContext() {
  const context = useContext(MarkerContext);
  if (!context) {
    throw new Error("Marker components must be used within MapMarker");
  }
  return context;
}

export type MapMarkerProps = {
  longitude: number;
  latitude: number;
  children: ReactNode;
  onClick?: (e: MouseEvent) => void;
  onMouseEnter?: (e: MouseEvent) => void;
  onMouseLeave?: (e: MouseEvent) => void;
  onDragStart?: (lngLat: { lng: number; lat: number }) => void;
  onDrag?: (lngLat: { lng: number; lat: number }) => void;
  onDragEnd?: (lngLat: { lng: number; lat: number }) => void;
} & Omit<MarkerOptions, "element">;

export function MapMarker({
  longitude,
  latitude,
  children,
  onClick,
  onMouseEnter,
  onMouseLeave,
  onDragStart,
  onDrag,
  onDragEnd,
  draggable = false,
  ...markerOptions
}: MapMarkerProps) {
  const { map } = useMap();

  const callbacksRef = useRef({
    onClick,
    onMouseEnter,
    onMouseLeave,
    onDragStart,
    onDrag,
    onDragEnd,
  });
  callbacksRef.current = {
    onClick,
    onMouseEnter,
    onMouseLeave,
    onDragStart,
    onDrag,
    onDragEnd,
  };

  const marker = useMemo(() => {
    const markerInstance = new MapLibreGL.Marker({
      ...markerOptions,
      element: document.createElement("div"),
      draggable,
    }).setLngLat([longitude, latitude]);

    const handleClick = (e: MouseEvent) => callbacksRef.current.onClick?.(e);
    const handleMouseEnter = (e: MouseEvent) =>
      callbacksRef.current.onMouseEnter?.(e);
    const handleMouseLeave = (e: MouseEvent) =>
      callbacksRef.current.onMouseLeave?.(e);

    markerInstance.getElement()?.addEventListener("click", handleClick);
    markerInstance
      .getElement()
      ?.addEventListener("mouseenter", handleMouseEnter);
    markerInstance
      .getElement()
      ?.addEventListener("mouseleave", handleMouseLeave);

    const handleDragStart = () => {
      const lngLat = markerInstance.getLngLat();
      callbacksRef.current.onDragStart?.({ lng: lngLat.lng, lat: lngLat.lat });
    };
    const handleDrag = () => {
      const lngLat = markerInstance.getLngLat();
      callbacksRef.current.onDrag?.({ lng: lngLat.lng, lat: lngLat.lat });
    };
    const handleDragEnd = () => {
      const lngLat = markerInstance.getLngLat();
      callbacksRef.current.onDragEnd?.({ lng: lngLat.lng, lat: lngLat.lat });
    };

    markerInstance.on("dragstart", handleDragStart);
    markerInstance.on("drag", handleDrag);
    markerInstance.on("dragend", handleDragEnd);

    return markerInstance;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map) return;
    marker.addTo(map);
    return () => {
      marker.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  if (
    marker.getLngLat().lng !== longitude ||
    marker.getLngLat().lat !== latitude
  ) {
    marker.setLngLat([longitude, latitude]);
  }
  if (marker.isDraggable() !== draggable) {
    marker.setDraggable(draggable);
  }

  const currentOffset = marker.getOffset();
  const newOffset = markerOptions.offset ?? [0, 0];
  const [newOffsetX, newOffsetY] = Array.isArray(newOffset)
    ? newOffset
    : [newOffset.x, newOffset.y];
  if (currentOffset.x !== newOffsetX || currentOffset.y !== newOffsetY) {
    marker.setOffset(newOffset);
  }

  if (marker.getRotation() !== markerOptions.rotation) {
    marker.setRotation(markerOptions.rotation ?? 0);
  }
  if (marker.getRotationAlignment() !== markerOptions.rotationAlignment) {
    marker.setRotationAlignment(markerOptions.rotationAlignment ?? "auto");
  }
  if (marker.getPitchAlignment() !== markerOptions.pitchAlignment) {
    marker.setPitchAlignment(markerOptions.pitchAlignment ?? "auto");
  }

  return (
    <MarkerContext.Provider value={{ marker, map }}>
      {children}
    </MarkerContext.Provider>
  );
}

export function MarkerContent({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  const { marker } = useMarkerContext();
  const normalizedChildren = Children.toArray(children);

  return createPortal(
    <div className={cn("relative cursor-pointer", className)}>
      {normalizedChildren.length > 0 ? (
        normalizedChildren
      ) : (
        <DefaultMarkerIcon />
      )}
    </div>,
    marker.getElement(),
  );
}

function DefaultMarkerIcon() {
  return (
    <div className="relative h-3.5 w-3.5 rounded-full border-2 border-[#BC6FF1] bg-[#892CDC] shadow-[0_0_12px_#892CDC]" />
  );
}

export function MarkerPopup({
  children,
  className,
  closeButton = false,
  ...popupOptions
}: {
  children: ReactNode;
  className?: string;
  closeButton?: boolean;
} & Omit<PopupOptions, "className" | "closeButton">) {
  const { marker, map } = useMarkerContext();
  const container = useMemo(() => document.createElement("div"), []);
  const prevPopupOptions = useRef(popupOptions);

  const popup = useMemo(() => {
    return new MapLibreGL.Popup({
      offset: 16,
      ...popupOptions,
      closeButton: false,
    })
      .setMaxWidth("none")
      .setDOMContent(container);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map) return;
    popup.setDOMContent(container);
    marker.setPopup(popup);
    return () => {
      marker.setPopup(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  if (popup.isOpen()) {
    const prev = prevPopupOptions.current;
    if (prev.offset !== popupOptions.offset) {
      popup.setOffset(popupOptions.offset ?? 16);
    }
    if (prev.maxWidth !== popupOptions.maxWidth && popupOptions.maxWidth) {
      popup.setMaxWidth(popupOptions.maxWidth ?? "none");
    }
    prevPopupOptions.current = popupOptions;
  }

  return createPortal(
    <div
      className={cn(
        "relative rounded-lg border border-[#52057B] bg-[#000000]/90 p-3 text-white shadow-xl backdrop-blur-md",
        className,
      )}
    >
      {closeButton && (
        <button
          type="button"
          onClick={() => popup.remove()}
          className="absolute top-1.5 right-1.5 z-10 rounded-sm text-[#BC6FF1] opacity-80 transition-opacity hover:opacity-100"
          aria-label="Close popup"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      {children}
    </div>,
    container,
  );
}

export function MarkerTooltip({
  children,
  className,
  ...popupOptions
}: {
  children: ReactNode;
  className?: string;
} & Omit<PopupOptions, "className" | "closeButton" | "closeOnClick">) {
  const { marker, map } = useMarkerContext();
  const container = useMemo(() => document.createElement("div"), []);

  const tooltip = useMemo(() => {
    return new MapLibreGL.Popup({
      offset: 14,
      ...popupOptions,
      closeOnClick: true,
      closeButton: false,
    }).setMaxWidth("none");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map) return;
    tooltip.setDOMContent(container);

    const handleMouseEnter = () => {
      tooltip.setLngLat(marker.getLngLat()).addTo(map);
    };
    const handleMouseLeave = () => tooltip.remove();

    marker.getElement()?.addEventListener("mouseenter", handleMouseEnter);
    marker.getElement()?.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      marker.getElement()?.removeEventListener("mouseenter", handleMouseEnter);
      marker.getElement()?.removeEventListener("mouseleave", handleMouseLeave);
      tooltip.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  return createPortal(
    <div
      className={cn(
        "rounded-md border border-[#892CDC]/60 bg-[#000000]/90 px-2.5 py-1 text-xs font-medium text-[#BC6FF1] shadow-lg backdrop-blur-md",
        className,
      )}
    >
      {children}
    </div>,
    container,
  );
}

export function MarkerLabel({
  children,
  className,
  position = "top",
}: {
  children: ReactNode;
  className?: string;
  position?: "top" | "bottom";
}) {
  const positionClasses = {
    top: "bottom-full mb-1",
    bottom: "top-full mt-1",
  };

  return (
    <div
      className={cn(
        "absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold text-[#BC6FF1]",
        positionClasses[position],
        className,
      )}
    >
      {children}
    </div>
  );
}

const positionClasses = {
  "top-left": "top-2 left-2",
  "top-right": "top-2 right-2",
  "bottom-left": "bottom-2 left-2",
  "bottom-right": "bottom-10 right-2",
};

function ControlGroup({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-md border border-[#52057B] bg-[#000000]/85 text-[#BC6FF1] shadow-md backdrop-blur-md [&>button:not(:last-child)]:border-b [&>button:not(:last-child)]:border-[#52057B]">
      {children}
    </div>
  );
}

function ControlButton({
  onClick,
  label,
  children,
  disabled = false,
}: {
  onClick: () => void;
  label: string;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      type="button"
      className={cn(
        "flex size-8 items-center justify-center transition-colors hover:bg-[#52057B]/60",
        disabled && "pointer-events-none cursor-not-allowed opacity-50",
      )}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function MapControls({
  position = "bottom-right",
  showZoom = true,
  showCompass = false,
  showLocate = false,
  showFullscreen = false,
  className,
  onLocate,
}: {
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  showZoom?: boolean;
  showCompass?: boolean;
  showLocate?: boolean;
  showFullscreen?: boolean;
  className?: string;
  onLocate?: (coords: { longitude: number; latitude: number }) => void;
}) {
  const { map } = useMap();
  const [waitingForLocation, setWaitingForLocation] = useState(false);

  const handleZoomIn = useCallback(() => {
    map?.zoomTo(map.getZoom() + 1, { duration: 300 });
  }, [map]);

  const handleZoomOut = useCallback(() => {
    map?.zoomTo(map.getZoom() - 1, { duration: 300 });
  }, [map]);

  const handleResetBearing = useCallback(() => {
    map?.resetNorthPitch({ duration: 300 });
  }, [map]);

  const handleLocate = useCallback(() => {
    setWaitingForLocation(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            longitude: pos.coords.longitude,
            latitude: pos.coords.latitude,
          };
          map?.flyTo({
            center: [coords.longitude, coords.latitude],
            zoom: 14,
            duration: 1500,
          });
          onLocate?.(coords);
          setWaitingForLocation(false);
        },
        () => {
          setWaitingForLocation(false);
        },
      );
    }
  }, [map, onLocate]);

  const handleFullscreen = useCallback(() => {
    const container = map?.getContainer();
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      container.requestFullscreen();
    }
  }, [map]);

  return (
    <div
      className={cn(
        "absolute z-10 flex flex-col gap-1.5",
        positionClasses[position],
        className,
      )}
    >
      {showZoom && (
        <ControlGroup>
          <ControlButton onClick={handleZoomIn} label="Zoom in">
            <Plus className="size-4" />
          </ControlButton>
          <ControlButton onClick={handleZoomOut} label="Zoom out">
            <Minus className="size-4" />
          </ControlButton>
        </ControlGroup>
      )}
      {showCompass && (
        <ControlGroup>
          <CompassButton onClick={handleResetBearing} />
        </ControlGroup>
      )}
      {showLocate && (
        <ControlGroup>
          <ControlButton
            onClick={handleLocate}
            label="Find my location"
            disabled={waitingForLocation}
          >
            {waitingForLocation ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Locate className="size-4" />
            )}
          </ControlButton>
        </ControlGroup>
      )}
      {showFullscreen && (
        <ControlGroup>
          <ControlButton onClick={handleFullscreen} label="Toggle fullscreen">
            <Maximize className="size-4" />
          </ControlButton>
        </ControlGroup>
      )}
    </div>
  );
}

function CompassButton({ onClick }: { onClick: () => void }) {
  const { map } = useMap();
  const compassRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!map || !compassRef.current) return;
    const compass = compassRef.current;

    const updateRotation = () => {
      const bearing = map.getBearing();
      const pitch = map.getPitch();
      compass.style.transform = `rotateX(${pitch}deg) rotateZ(${-bearing}deg)`;
    };

    map.on("rotate", updateRotation);
    map.on("pitch", updateRotation);
    updateRotation();

    return () => {
      map.off("rotate", updateRotation);
      map.off("pitch", updateRotation);
    };
  }, [map]);

  return (
    <ControlButton onClick={onClick} label="Reset bearing to north">
      <svg
        ref={compassRef}
        viewBox="0 0 24 24"
        className="size-5 transition-transform duration-200"
        style={{ transformStyle: "preserve-3d" }}
      >
        <path d="M12 2L16 12H12V2Z" fill="#892CDC" />
        <path d="M12 2L8 12H12V2Z" fill="#BC6FF1" />
        <path d="M12 22L16 12H12V22Z" fill="#52057B" />
        <path d="M12 22L8 12H12V22Z" fill="#32034A" />
      </svg>
    </ControlButton>
  );
}

export function MapRoute({
  id: propId,
  coordinates,
  color = "#892CDC",
  width = 2.5,
  opacity = 0.85,
  dashArray,
  onClick,
  onMouseEnter,
  onMouseLeave,
  interactive = true,
}: {
  id?: string;
  coordinates: [number, number][];
  color?: string;
  width?: number;
  opacity?: number;
  dashArray?: [number, number];
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  interactive?: boolean;
}) {
  const { map, isLoaded } = useMap();
  const autoId = useId();
  const id = propId ?? autoId;
  const sourceId = `route-source-${id}`;
  const layerId = `route-layer-${id}`;

  useEffect(() => {
    if (!isLoaded || !map) return;

    map.addSource(sourceId, {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates },
      },
    });

    map.addLayer({
      id: layerId,
      type: "line",
      source: sourceId,
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": color,
        "line-width": width,
        "line-opacity": opacity,
        ...(dashArray && { "line-dasharray": dashArray }),
      },
    });

    return () => {
      try {
        if (map.getLayer(layerId)) map.removeLayer(layerId);
        if (map.getSource(sourceId)) map.removeSource(sourceId);
      } catch {
        // ignore
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, map]);

  useEffect(() => {
    if (!isLoaded || !map || coordinates.length < 2) return;
    const source = map.getSource(sourceId) as MapLibreGL.GeoJSONSource;
    if (source) {
      source.setData({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates },
      });
    }
  }, [isLoaded, map, coordinates, sourceId]);

  useEffect(() => {
    if (!isLoaded || !map || !map.getLayer(layerId)) return;
    map.setPaintProperty(layerId, "line-color", color);
    map.setPaintProperty(layerId, "line-width", width);
    map.setPaintProperty(layerId, "line-opacity", opacity);
    if (dashArray) {
      map.setPaintProperty(layerId, "line-dasharray", dashArray);
    }
  }, [isLoaded, map, layerId, color, width, opacity, dashArray]);

  useEffect(() => {
    if (!isLoaded || !map || !interactive) return;

    const handleClick = () => onClick?.();
    const handleMouseEnter = () => {
      map.getCanvas().style.cursor = "pointer";
      onMouseEnter?.();
    };
    const handleMouseLeave = () => {
      map.getCanvas().style.cursor = "";
      onMouseLeave?.();
    };

    map.on("click", layerId, handleClick);
    map.on("mouseenter", layerId, handleMouseEnter);
    map.on("mouseleave", layerId, handleMouseLeave);

    return () => {
      map.off("click", layerId, handleClick);
      map.off("mouseenter", layerId, handleMouseEnter);
      map.off("mouseleave", layerId, handleMouseLeave);
    };
  }, [isLoaded, map, layerId, onClick, onMouseEnter, onMouseLeave, interactive]);

  return null;
}

export type AirportInfo = {
  code: string;
  name: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
};

export type AirportRef = string | [number, number];

export const airports: Record<string, AirportInfo> = {
  JFK: { code: "JFK", name: "John F. Kennedy International Airport", city: "New York", country: "United States", latitude: 40.6394, longitude: -73.7793 },
  LAX: { code: "LAX", name: "Los Angeles International Airport", city: "Los Angeles", country: "United States", latitude: 33.9425, longitude: -118.408 },
  SFO: { code: "SFO", name: "San Francisco International Airport", city: "San Francisco", country: "United States", latitude: 37.6198, longitude: -122.3748 },
  ORD: { code: "ORD", name: "Chicago O'Hare International Airport", city: "Chicago", country: "United States", latitude: 41.9786, longitude: -87.9048 },
  YYZ: { code: "YYZ", name: "Toronto Pearson International Airport", city: "Toronto", country: "Canada", latitude: 43.6759, longitude: -79.6294 },
  GRU: { code: "GRU", name: "São Paulo/Guarulhos International Airport", city: "São Paulo", country: "Brazil", latitude: -23.4313, longitude: -46.47 },
  LHR: { code: "LHR", name: "London Heathrow Airport", city: "London", country: "United Kingdom", latitude: 51.4707, longitude: -0.4599 },
  CDG: { code: "CDG", name: "Charles de Gaulle International Airport", city: "Paris", country: "France", latitude: 49.009, longitude: 2.5541 },
  FRA: { code: "FRA", name: "Frankfurt Main Airport", city: "Frankfurt", country: "Germany", latitude: 50.0267, longitude: 8.5584 },
  AMS: { code: "AMS", name: "Amsterdam Airport Schiphol", city: "Amsterdam", country: "Netherlands", latitude: 52.3086, longitude: 4.7639 },
  SVO: { code: "SVO", name: "Sheremetyevo International Airport", city: "Moscow", country: "Russian Federation", latitude: 55.9769, longitude: 37.4112 },
  DXB: { code: "DXB", name: "Dubai International Airport", city: "Dubai", country: "United Arab Emirates", latitude: 25.2498, longitude: 55.371 },
  DEL: { code: "DEL", name: "Indira Gandhi International Airport", city: "New Delhi", country: "India", latitude: 28.5562, longitude: 77.1 },
  BOM: { code: "BOM", name: "Chhatrapati Shivaji Maharaj International Airport", city: "Mumbai", country: "India", latitude: 19.0887, longitude: 72.8679 },
  BLR: { code: "BLR", name: "Kempegowda International Airport", city: "Bengaluru", country: "India", latitude: 13.1986, longitude: 77.7066 },
  IDR: { code: "IDR", name: "Devi Ahilya Bai Holkar Airport", city: "Indore", country: "India", latitude: 22.7218, longitude: 75.8011 },
  SIN: { code: "SIN", name: "Singapore Changi Airport", city: "Singapore", country: "Singapore", latitude: 1.3644, longitude: 103.9915 },
  PEK: { code: "PEK", name: "Beijing Capital International Airport", city: "Beijing", country: "China", latitude: 40.0799, longitude: 116.6031 },
  HND: { code: "HND", name: "Tokyo Haneda International Airport", city: "Tokyo", country: "Japan", latitude: 35.5497, longitude: 139.787 },
  ICN: { code: "ICN", name: "Incheon International Airport", city: "Seoul", country: "South Korea", latitude: 37.4691, longitude: 126.451 },
  SYD: { code: "SYD", name: "Sydney Kingsford Smith Airport", city: "Sydney", country: "Australia", latitude: -33.9399, longitude: 151.1753 },
  NBO: { code: "NBO", name: "Jomo Kenyatta International Airport", city: "Nairobi", country: "Kenya", latitude: -1.3189, longitude: 36.9282 },
};

export function resolveAirport(ref: AirportRef): { lng: number; lat: number; info?: AirportInfo } | null {
  if (Array.isArray(ref)) {
    return { lng: ref[0], lat: ref[1] };
  }
  const info = airports[ref.toUpperCase()];
  if (!info) return null;
  return { lng: info.longitude, lat: info.latitude, info };
}

/** Generates curved great-circle-like arc coordinates between two [lng, lat] points */
export function createFlightArc(
  start: [number, number],
  end: [number, number],
  segments = 48,
): [number, number][] {
  const pts: [number, number][] = [];
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const dist = Math.hypot(dx, dy);
  const arch = Math.min(dist * 0.18, 16);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const lng = start[0] + dx * t;
    const lat = start[1] + dy * t + Math.sin(t * Math.PI) * arch;
    pts.push([lng, lat]);
  }
  return pts;
}

export type FlightConnection = {
  from: AirportRef;
  to: AirportRef;
  color?: string;
  dashed?: boolean;
};

function MapThemeStyler() {
  const { map, isLoaded } = useMap();

  useEffect(() => {
    if (!map || !isLoaded) return;

    const style = map.getStyle();
    if (!style?.layers) return;

    for (const layer of style.layers) {
      const id = layer.id.toLowerCase();
      try {
        if (layer.type === "background") {
          // In Carto dark-matter, background represents landmasses/continents
          map.setPaintProperty(layer.id, "background-color", "#360659");
        } else if (layer.type === "fill") {
          if (id.includes("water")) {
            map.setPaintProperty(layer.id, "fill-color", "#000000");
          } else {
            map.setPaintProperty(layer.id, "fill-color", "#52057B");
            map.setPaintProperty(layer.id, "fill-opacity", 0.55);
          }
        } else if (layer.type === "line" && !id.startsWith("route-layer-")) {
          if (id.includes("boundary") || id.includes("admin")) {
            map.setPaintProperty(layer.id, "line-color", "#BC6FF1");
            map.setPaintProperty(layer.id, "line-opacity", 0.7);
          } else if (id.includes("water")) {
            map.setPaintProperty(layer.id, "line-color", "#892CDC");
            map.setPaintProperty(layer.id, "line-opacity", 0.55);
          } else {
            map.setPaintProperty(layer.id, "line-color", "#892CDC");
            map.setPaintProperty(layer.id, "line-opacity", 0.35);
          }
        } else if (layer.type === "symbol") {
          map.setPaintProperty(layer.id, "text-color", "#BC6FF1");
          map.setPaintProperty(layer.id, "text-opacity", 0.5);
        }
      } catch {
        // Ignore layers whose paint properties differ
      }
    }
  }, [map, isLoaded]);

  return null;
}

export function FlightAirportMap({
  routes = [
    { from: "JFK", to: "LHR", color: "#BC6FF1" },
    { from: "LHR", to: "DEL", color: "#892CDC" },
    { from: "DEL", to: "SIN", color: "#BC6FF1" },
    { from: "SIN", to: "HND", color: "#892CDC" },
    { from: "BOM", to: "DXB", color: "#BC6FF1" },
    { from: "GRU", to: "FRA", color: "#892CDC", dashed: true },
    { from: "SFO", to: "ICN", color: "#BC6FF1" },
  ],
  center = [25, 22],
  zoom = 1.6,
  globe = false,
  interactive = false,
  showControls = false,
  className,
}: {
  routes?: FlightConnection[];
  center?: [number, number];
  zoom?: number;
  globe?: boolean;
  interactive?: boolean;
  showControls?: boolean;
  className?: string;
}) {
  const uniqueNodes = useMemo(() => {
    const seen = new Set<string>();
    const nodes: { key: string; lng: number; lat: number; label: string; city?: string }[] = [];
    routes.forEach((r) => {
      [r.from, r.to].forEach((ref) => {
        const resolved = resolveAirport(ref);
        if (!resolved) return;
        const key = `${resolved.lng.toFixed(2)},${resolved.lat.toFixed(2)}`;
        if (seen.has(key)) return;
        seen.add(key);
        nodes.push({
          key,
          lng: resolved.lng,
          lat: resolved.lat,
          label: resolved.info?.code ?? "NODE",
          city: resolved.info?.city,
        });
      });
    });
    return nodes;
  }, [routes]);

  return (
    <div
      className={cn("relative h-full w-full bg-[#000000]", className)}
      style={{ position: "relative", width: "100%", height: "100%", backgroundColor: "#000000" }}
    >
      <Map
        theme="dark"
        center={center}
        zoom={zoom}
        interactive={interactive}
        projection={globe ? { type: "globe" } : undefined}
        className={cn("h-full w-full", interactive && "cursor-grab active:cursor-grabbing")}
      >
        <MapThemeStyler />
        {routes.map((route, idx) => {
          const a = resolveAirport(route.from);
          const b = resolveAirport(route.to);
          if (!a || !b) return null;
          const coords = createFlightArc([a.lng, a.lat], [b.lng, b.lat]);
          return (
            <MapRoute
              key={`${idx}-${route.from}-${route.to}`}
              coordinates={coords}
              color={route.color ?? "#892CDC"}
              width={2.2}
              opacity={0.85}
              dashArray={route.dashed ? [3, 3] : undefined}
              interactive={interactive}
            />
          );
        })}

        {uniqueNodes.map((node) => (
          <MapMarker key={node.key} longitude={node.lng} latitude={node.lat}>
            <MarkerContent>
              <div className="relative flex items-center justify-center">
                <span className="absolute size-5 animate-ping rounded-full bg-[#892CDC]/50" />
                <span className="relative size-2.5 rounded-full border border-[#BC6FF1] bg-[#892CDC] shadow-[0_0_12px_#BC6FF1]" />
              </div>
            </MarkerContent>
            <MarkerTooltip>
              {node.label} {node.city ? `• ${node.city}` : ""}
            </MarkerTooltip>
          </MapMarker>
        ))}

        {showControls && <MapControls position="bottom-right" showZoom showCompass />}
      </Map>
    </div>
  );
}
