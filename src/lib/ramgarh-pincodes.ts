export interface RamgarhPincodeInfo {
  areaName: string;
  blockName: "Ramgarh" | "Patratu" | "Mandu" | "Gola" | "Chitarpur" | "Dulmi";
  district: "Ramgarh";
  state: "Jharkhand";
}

export const RAMGARH_BLOCKS = [
  "Ramgarh",
  "Patratu",
  "Mandu",
  "Gola",
  "Chitarpur",
  "Dulmi",
] as const;

export const KNOWN_RAMGARH_AREAS: Record<string, RamgarhPincodeInfo> = {
  "829122": {
    areaName: "Ramgarh Cantonment",
    blockName: "Ramgarh",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "829102": {
    areaName: "Barkakana",
    blockName: "Ramgarh",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "829126": {
    areaName: "Saunda",
    blockName: "Ramgarh",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "829119": {
    areaName: "Patratu",
    blockName: "Patratu",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "829118": {
    areaName: "Bhurkunda",
    blockName: "Patratu",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "829117": {
    areaName: "Patratu Thermal (PTPS)",
    blockName: "Patratu",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "825316": {
    areaName: "Mandu / Ghato Tand",
    blockName: "Mandu",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "825313": {
    areaName: "Kuju",
    blockName: "Mandu",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "829110": {
    areaName: "Gola",
    blockName: "Gola",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "825101": {
    areaName: "Chitarpur / Rajrappa",
    blockName: "Chitarpur",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "829149": {
    areaName: "Chitarpur Bazaar",
    blockName: "Chitarpur",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "829150": {
    areaName: "Dulmi",
    blockName: "Dulmi",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "822012": {
    areaName: "Mesra / Ramgarh Corridor",
    blockName: "Ramgarh",
    district: "Ramgarh",
    state: "Jharkhand",
  },
  "825330": {
    areaName: "Ramgarh / Kuju Corridor",
    blockName: "Mandu",
    district: "Ramgarh",
    state: "Jharkhand",
  },
};

export const SAMPLE_SERVICEABLE_PINCODES = [
  { pincode: "829122", label: "Ramgarh Cantt" },
  { pincode: "822012", label: "Mesra Corridor" },
  { pincode: "829119", label: "Patratu" },
  { pincode: "825330", label: "Kuju Corridor" },
] as const;
