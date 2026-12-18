import { useState } from "react";
import {
  MapPin,
  HouseHeart,
  Navigation,
  Package,
  MapPinned,
} from "lucide-react";
import {
  areas,
  match,
  counts,
  destination,
  distance,
  type Drive,
  type Bag,
} from "./drive";

export function RouteMap({
  d,
  openBag,
  openNeed,
}: {
  d: Drive;
  openBag: (id: string) => void;
  openNeed: (id: string) => void;
}) {
  const rows = d.bags.filter((b) => b.phase !== "delivered");
  const [chosen, select] = useState("");
  const [focus, setFocus] = useState("");
  const bag = rows.find((b) => b.id === chosen) || rows[0];
  const stops = bag
    ? bag.phase === "available"
      ? match(d, bag)
      : bag.stops
    : [];
  const selectedStops = stops.map((s) => ({
    ...destination(d, s.id),
    qty: s.qty,
  }));
  const areaList = Array.from(
    new Set([...rows.map((b) => b.area), ...d.needs.map((n) => n.area)]),
  );
  const visible =
    focus && areaList.includes(focus) ? focus : bag?.area || areaList[0];
  if (!visible)
    return (
      <div className="panel empty">
        <MapPinned />
        <h3>No locations yet</h3>
        <p>
          Collection points and requests will appear here as the drive gets
          going.
        </p>
      </div>
    );
  const values = areaList.map((a) => areas[a]);
  const lats = values.map((v) => v[0]),
    lons = values.map((v) => v[1]);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2,
    midLon = (Math.min(...lons) + Math.max(...lons)) / 2;
  const scale = Math.min(
    460 / Math.max(0.025, Math.max(...lons) - Math.min(...lons)),
    260 / Math.max(0.025, Math.max(...lats) - Math.min(...lats)) / 1.14,
  );
  function point(area: string) {
    const [lat, lon] = areas[area];
    return [320 + (lon - midLon) * scale, 190 - (lat - midLat) * scale * 1.14];
  }
  const route = bag ? [bag.area, ...selectedStops.map((s) => s.area)] : [];
  const routeDistance = route
    .slice(1)
    .reduce((sum, area, i) => sum + distance(route[i], area), 0);
  return (
    <div className="mapView">
      <section className="panel">
        <div className="mapTitle">
          <h3>Delhi neighbourhoods</h3>
          <small>Approximate locations · select a pin</small>
        </div>
        <div className="mapCanvas">
          <svg
            viewBox="0 0 640 380"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline
              points={route.map((a) => point(a).join(",")).join(" ")}
              fill="none"
              stroke="#087460"
              strokeWidth="4"
              strokeDasharray="8 6"
            />
          </svg>
          {areaList.map((a) => {
            const [x, y] = point(a);
            const pickup = rows.some((b) => b.area === a);
            return (
              <button
                key={a}
                aria-label={"Show " + a}
                aria-pressed={a === visible}
                className={"pin " + (pickup ? "pick" : "drop")}
                style={{ left: x / 6.4 + "%", top: y / 3.8 + "%" }}
                onClick={() => setFocus(a)}
              >
                {pickup ? <Package /> : <HouseHeart />}
                <span>{a}</span>
              </button>
            );
          })}
        </div>
        <div className="mapList">
          <h3>
            <MapPin />
            {visible}
          </h3>
          {rows
            .filter((b) => b.area === visible)
            .map((b) => (
              <button
                className="person"
                key={b.id}
                onClick={() => {
                  select(b.id);
                  setFocus(b.area);
                }}
              >
                <Package />
                {b.name} · {b.qty} {b.kind.toLowerCase()}
              </button>
            ))}
          {d.needs
            .filter((n) => n.area === visible)
            .map((n) => (
              <button
                className="person"
                key={n.id}
                onClick={() => openNeed(n.id)}
              >
                <HouseHeart />
                {n.name} · {counts(d, n).open} {n.kind.toLowerCase()} needed
              </button>
            ))}
        </div>
      </section>
      <aside className="panel routePanel">
        {bag ? (
          <>
            <h3>
              {bag.phase === "available" ? "Suggested route" : "Assigned route"}
            </h3>
            <label>
              Pickup
              <select
                value={bag.id}
                onChange={(e) => {
                  select(e.target.value);
                  setFocus("");
                }}
              >
                {rows.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} · {b.qty} {b.kind.toLowerCase()}
                  </option>
                ))}
              </select>
            </label>
            <div className="route">
              <div>
                <Package />
                <span>
                  <small>Collect from</small>
                  <strong>{bag.name}</strong>
                </span>
              </div>
              {selectedStops.map((n) => (
                <div key={n.id}>
                  <HouseHeart />
                  <span>
                    <small>
                      Deliver {n.qty} · {n.area}
                    </small>
                    <strong>{n.name}</strong>
                  </span>
                </div>
              ))}
            </div>
            <small>
              {stops.length
                ? routeDistance.toFixed(1) +
                  " km between area centres, straight line."
                : bag.phase === "transit"
                  ? "Return surplus to the collection point."
                  : "Waiting for matching demand."}
            </small>
            <button className="primary fill" onClick={() => openBag(bag.id)}>
              View pickup
            </button>
            {!!stops.length && (
              <a
                className="linkButton outline fill"
                href={
                  "https://www.google.com/maps/dir/" +
                  [bag, ...selectedStops]
                    .map((x) =>
                      encodeURIComponent(
                        x.name + ", " + x.area + ", Delhi, India",
                      ),
                    )
                    .join("/")
                }
                target="_blank"
                rel="noreferrer"
              >
                <Navigation />
                Open directions
              </a>
            )}
          </>
        ) : (
          <>
            <h3>Waiting for pickups</h3>
            <p>Select a shelter to see outstanding requests.</p>
          </>
        )}
      </aside>
    </div>
  );
}
