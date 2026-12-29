import { useEffect, useMemo, useState } from "react";
import axios from "axios";

export interface StateOption {
  id: number | string;
  iso2: string;
  name: string;
  value: string;
}

export interface CityOption {
  id: number | string;
  name: string;
  value: string;
}

const STATES_API_URL = "https://api.countrystatecity.in/v1/countries/In/states/";
const buildCitiesApiUrl = (stateIso2: string) =>
  `https://api.countrystatecity.in/v1/countries/In/states/${encodeURIComponent(stateIso2)}/cities/`;
const CSC_API_KEY = "700168fca280135e37f06fdf80494f93a04cf45bb5ac6e217f8aac8adf56bf67";

let cachedStates: StateOption[] | null = null;
let inFlightStates: Promise<StateOption[]> | null = null;

const cachedCities = new Map<string, CityOption[]>();
const inFlightCities = new Map<string, Promise<CityOption[]>>();

async function fetchIndianStatesOnce(): Promise<StateOption[]> {
  if (cachedStates) return cachedStates;
  if (inFlightStates) return inFlightStates;

  inFlightStates = axios
    .get<Array<{ id: number | string; iso2: string; name: string }>>(STATES_API_URL, {
      headers: {
        "X-CSCAPI-KEY": CSC_API_KEY,
      },
      timeout: 15000,
    })
    .then((res) => {
      const list = Array.isArray(res.data) ? res.data : [];
      const normalized = list
        .filter((s) => s?.name)
        .map((s) => ({
          id: s.id,
          iso2: s.iso2 || "",
          name: s.name.trim(),
          value: s.name.trim().toUpperCase(),
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (normalized.length > 0) {
        cachedStates = normalized;
      }
      return normalized;
    })
    .finally(() => {
      inFlightStates = null;
    });

  return inFlightStates;
}

async function fetchCitiesForStateIso2(iso2: string): Promise<CityOption[]> {
  const key = iso2.trim().toUpperCase();
  const cached = cachedCities.get(key);
  if (cached) return cached;

  const existing = inFlightCities.get(key);
  if (existing) return existing;

  const req = axios
    .get<Array<{ id: number | string; name: string }>>(buildCitiesApiUrl(key), {
      headers: {
        "X-CSCAPI-KEY": CSC_API_KEY,
      },
      timeout: 15000,
    })
    .then((res) => {
      const list = Array.isArray(res.data) ? res.data : [];
      const seen = new Set<string>();
      const normalized: CityOption[] = [];
      for (const c of list) {
        if (!c?.name) continue;
        const name = c.name.trim();
        const value = name.toUpperCase();
        if (seen.has(value)) continue;
        seen.add(value);
        normalized.push({ id: c.id ?? value, name, value });
      }
      normalized.sort((a, b) => a.name.localeCompare(b.name));
      if (normalized.length > 0) {
        cachedCities.set(key, normalized);
      }
      return normalized;
    })
    .finally(() => {
      inFlightCities.delete(key);
    });

  inFlightCities.set(key, req);
  return req;
}

export function useIndianStates() {
  const [states, setStates] = useState<StateOption[]>(() => cachedStates || []);
  const [loading, setLoading] = useState<boolean>(() => !cachedStates);

  useEffect(() => {
    if (cachedStates) {
      setStates(cachedStates);
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    fetchIndianStatesOnce()
      .then((list) => {
        if (mounted) setStates(list);
      })
      .catch(() => {
        // Non-blocking fallback if external API is unreachable
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { states, loading };
}

export function useIndianCities(selectedState: string, states: StateOption[]) {
  const stateIso2 = useMemo(() => {
    const query = (selectedState || "").trim().toUpperCase();
    if (!query) return "";
    const matched = states.find(
      (s) => s.value === query || s.iso2.trim().toUpperCase() === query
    );
    return matched?.iso2?.trim().toUpperCase() || "";
  }, [selectedState, states]);

  const [cities, setCities] = useState<CityOption[]>(() =>
    stateIso2 ? cachedCities.get(stateIso2) || [] : []
  );
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!stateIso2) {
      setCities([]);
      setLoading(false);
      return;
    }

    const hit = cachedCities.get(stateIso2);
    if (hit) {
      setCities(hit);
      setLoading(false);
      return;
    }

    let mounted = true;
    setCities([]);
    setLoading(true);
    fetchCitiesForStateIso2(stateIso2)
      .then((list) => {
        if (mounted) setCities(list);
      })
      .catch(() => {
        if (mounted) setCities([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [stateIso2]);

  return { cities, loading, stateIso2 };
}
