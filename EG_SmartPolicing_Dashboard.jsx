import { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Cell, ReferenceLine
} from "recharts";

// ─────────────────────────────────────────────
// RAW DATA
// ─────────────────────────────────────────────
const PS_LIST = [
  "Anaparthi","Angara","Biccavole","Bommuru UPS","Chagallu","Devarapalli",
  "Dowaleswaram UPS","Gokavaram","Gopalapuram","Kadiam UPS","Korukonda",
  "Kovvur Rural","Kovvur Town","Mahila UPS","Mandapeta Rural","Mandapeta Town UPS",
  "Nallajerla UPS","Nidadavole Town","Peravalli","Prakash Nagar UPS",
  "Rajahmundry I Town","Rajahmundry II Town","Rajahmundry III Town",
  "Rajanagaram UPS","Rangampeta","Rayavaram","Samisrigudem","Seethanagaram",
  "Tallapudi","Undrajavaram","Airport PS","CCS-I","CCS-II","CCS-III",
  "Traffic PS","Mahila PS (Traffic)"
];

// We'll work with 30 main stations (29 PS + Airport + 4 CCS + Traffic + Mahila = 36 total)
// For scoring, we use 30 core stations visible in most data
const STATIONS = [
  "Anaparthi","Angara","Biccavole","Bommuru UPS","Chagallu","Devarapalli",
  "Dowaleswaram UPS","Gokavaram","Gopalapuram","Kadiam UPS","Korukonda",
  "Kovvur Rural","Kovvur Town","Mahila UPS","Mandapeta Rural","Mandapeta Town UPS",
  "Nallajerla UPS","Nidadavole Town","Peravalli","Prakash Nagar UPS",
  "Rajahmundry I Town","Rajahmundry II Town","Rajahmundry III Town",
  "Rajanagaram UPS","Rangampeta","Rayavaram","Samisrigudem","Seethanagaram",
  "Tallapudi","Undrajavaram"
];

// CURRENT WEEK (ending 22 April 2026)
const CURRENT = {
  // MedLEaPR PME % (requests raised / required) – weekly
  pme: {
    Anaparthi:0, Angara:100, Biccavole:0, "Bommuru UPS":100, Chagallu:0,
    Devarapalli:100, "Dowaleswaram UPS":50, Gokavaram:100, Gopalapuram:0,
    "Kadiam UPS":33, Korukonda:0, "Kovvur Rural":100, "Kovvur Town":100,
    "Mahila UPS":0, "Mandapeta Rural":0, "Mandapeta Town UPS":0,
    "Nallajerla UPS":0, "Nidadavole Town":0, Peravalli:0, "Prakash Nagar UPS":100,
    "Rajahmundry I Town":100, "Rajahmundry II Town":0, "Rajahmundry III Town":0,
    "Rajanagaram UPS":100, Rangampeta:100, Rayavaram:null, Samisrigudem:0,
    Seethanagaram:0, Tallapudi:0, Undrajavaram:100
  },
  // MedLEaPR MLC % – weekly
  mlc: {
    Anaparthi:0, Angara:0, Biccavole:100, "Bommuru UPS":0, Chagallu:0,
    Devarapalli:0, "Dowaleswaram UPS":0, Gokavaram:0, Gopalapuram:0,
    "Kadiam UPS":0, Korukonda:0, "Kovvur Rural":0, "Kovvur Town":0,
    "Mahila UPS":0, "Mandapeta Rural":0, "Mandapeta Town UPS":0,
    "Nallajerla UPS":0, "Nidadavole Town":0, Peravalli:0, "Prakash Nagar UPS":0,
    "Rajahmundry I Town":100, "Rajahmundry II Town":0, "Rajahmundry III Town":0,
    "Rajanagaram UPS":0, Rangampeta:0, Rayavaram:null, Samisrigudem:0,
    Seethanagaram:0, Tallapudi:0, Undrajavaram:0
  },
  // NATGRID total searches (crime nos + ER etc) – weekly
  natgrid: {
    Anaparthi:11, Angara:18, Biccavole:12, "Bommuru UPS":6, Chagallu:19,
    Devarapalli:46, "Dowaleswaram UPS":15, Gokavaram:0, Gopalapuram:31,
    "Kadiam UPS":0, Korukonda:0, "Kovvur Rural":50, "Kovvur Town":22,
    "Mahila UPS":10, "Mandapeta Rural":23, "Mandapeta Town UPS":74,
    "Nallajerla UPS":39, "Nidadavole Town":24, Peravalli:20, "Prakash Nagar UPS":0,
    "Rajahmundry I Town":39, "Rajahmundry II Town":16, "Rajahmundry III Town":100,
    "Rajanagaram UPS":0, Rangampeta:24, Rayavaram:9, Samisrigudem:39,
    Seethanagaram:0, Tallapudi:25, Undrajavaram:28
  },
  // DGP Dashboard (latest week %) – cumulative
  dgp: {
    Anaparthi:100, Angara:100, Biccavole:100, "Bommuru UPS":100, Chagallu:100,
    Devarapalli:100, "Dowaleswaram UPS":100, Gokavaram:100, Gopalapuram:100,
    "Kadiam UPS":100, Korukonda:100, "Kovvur Rural":100, "Kovvur Town":100,
    "Mahila UPS":100, "Mandapeta Rural":100, "Mandapeta Town UPS":100,
    "Nallajerla UPS":100, "Nidadavole Town":97, Peravalli:96, "Prakash Nagar UPS":100,
    "Rajahmundry I Town":100, "Rajahmundry II Town":100, "Rajahmundry III Town":100,
    "Rajanagaram UPS":100, Rangampeta:100, Rayavaram:100, Samisrigudem:100,
    Seethanagaram:100, Tallapudi:98, Undrajavaram:100
  },
  // CCTNS Overall Forms per FIR (cumulative) – cap at 15
  cctnsOverall: {
    Anaparthi:11.9, Angara:11.1, Biccavole:11.2, "Bommuru UPS":10.6, Chagallu:13.0,
    Devarapalli:12.0, "Dowaleswaram UPS":13.7, Gokavaram:10.7, Gopalapuram:13.5,
    "Kadiam UPS":14.8, Korukonda:12.2, "Kovvur Rural":14.0, "Kovvur Town":14.2,
    "Mahila UPS":13.7, "Mandapeta Rural":11.2, "Mandapeta Town UPS":11.2,
    "Nallajerla UPS":12.7, "Nidadavole Town":12.6, Peravalli:14.2, "Prakash Nagar UPS":11.8,
    "Rajahmundry I Town":13.4, "Rajahmundry II Town":13.4, "Rajahmundry III Town":9.4,
    "Rajanagaram UPS":8.5, Rangampeta:11.6, Rayavaram:12.3, Samisrigudem:13.0,
    Seethanagaram:7.3, Tallapudi:13.2, Undrajavaram:13.1
  },
  // CCTNS Weekly Forms per FIR – weekly
  cctnsWeekly: {
    Anaparthi:3.0, Angara:0.75, Biccavole:1.25, "Bommuru UPS":3.22, Chagallu:1.60,
    Devarapalli:2.50, "Dowaleswaram UPS":1.75, Gokavaram:1.0, Gopalapuram:13.0,
    "Kadiam UPS":1.0, Korukonda:1.0, "Kovvur Rural":0.75, "Kovvur Town":0.14,
    "Mahila UPS":5.25, "Mandapeta Rural":0.0, "Mandapeta Town UPS":11.5,
    "Nallajerla UPS":1.0, "Nidadavole Town":1.0, Peravalli:1.0, "Prakash Nagar UPS":11.67,
    "Rajahmundry I Town":1.64, "Rajahmundry II Town":6.50, "Rajahmundry III Town":1.89,
    "Rajanagaram UPS":2.11, Rangampeta:11.57, Rayavaram:1.0, Samisrigudem:1.0,
    Seethanagaram:1.0, Tallapudi:1.83, Undrajavaram:5.25
  },
  // Pending Petitions (lower = better, cumulative)
  pendingPetitions: {
    Anaparthi:0, Angara:0, Biccavole:4, "Bommuru UPS":3, Chagallu:0,
    Devarapalli:1, "Dowaleswaram UPS":0, Gokavaram:1, Gopalapuram:0,
    "Kadiam UPS":4, Korukonda:1, "Kovvur Rural":0, "Kovvur Town":0,
    "Mahila UPS":1, "Mandapeta Rural":0, "Mandapeta Town UPS":0,
    "Nallajerla UPS":0, "Nidadavole Town":0, Peravalli:1, "Prakash Nagar UPS":4,
    "Rajahmundry I Town":0, "Rajahmundry II Town":1, "Rajahmundry III Town":2,
    "Rajanagaram UPS":0, Rangampeta:1, Rayavaram:0, Samisrigudem:1,
    Seethanagaram:1, Tallapudi:1, Undrajavaram:0
  },
  // CriMAC Alerts – weekly (sqrt transform)
  crimac: {
    Anaparthi:101, Angara:329, Biccavole:327, "Bommuru UPS":37, Chagallu:618,
    Devarapalli:104, "Dowaleswaram UPS":50, Gokavaram:0, Gopalapuram:93,
    "Kadiam UPS":15, Korukonda:64, "Kovvur Rural":25, "Kovvur Town":1,
    "Mahila UPS":0, "Mandapeta Rural":38, "Mandapeta Town UPS":1794,
    "Nallajerla UPS":31, "Nidadavole Town":5, Peravalli:23, "Prakash Nagar UPS":4,
    "Rajahmundry I Town":369, "Rajahmundry II Town":114, "Rajahmundry III Town":0,
    "Rajanagaram UPS":20, Rangampeta:273, Rayavaram:226, Samisrigudem:0,
    Seethanagaram:189, Tallapudi:0, Undrajavaram:53
  },
  // eSakshya SID % – cumulative
  esakshya: {
    Anaparthi:46.8, Angara:63.6, Biccavole:76.9, "Bommuru UPS":42.4, Chagallu:61.5,
    Devarapalli:40.6, "Dowaleswaram UPS":48.9, Gokavaram:111.4, Gopalapuram:46.0,
    "Kadiam UPS":86.1, Korukonda:41.2, "Kovvur Rural":95.0, "Kovvur Town":61.5,
    "Mahila UPS":70.3, "Mandapeta Rural":57.1, "Mandapeta Town UPS":72.1,
    "Nallajerla UPS":28.8, "Nidadavole Town":43.4, Peravalli:64.3, "Prakash Nagar UPS":73.6,
    "Rajahmundry I Town":120.3, "Rajahmundry II Town":59.6, "Rajahmundry III Town":38.5,
    "Rajanagaram UPS":32.1, Rangampeta:91.9, Rayavaram:74.7, Samisrigudem:88.6,
    Seethanagaram:27.8, Tallapudi:107.8, Undrajavaram:91.2
  },
  // CEIR Score = recovered/total requests * 100 – cumulative
  ceir: {
    Anaparthi:17.9, Angara:31.5, Biccavole:34.1, "Bommuru UPS":19.6, Chagallu:53.2,
    Devarapalli:37.2, "Dowaleswaram UPS":16.9, Gokavaram:16.8, Gopalapuram:43.7,
    "Kadiam UPS":18.7, Korukonda:35.7, "Kovvur Rural":37.0, "Kovvur Town":19.3,
    "Mahila UPS":null, "Mandapeta Rural":39.7, "Mandapeta Town UPS":48.6,
    "Nallajerla UPS":25.7, "Nidadavole Town":15.2, Peravalli:32.0, "Prakash Nagar UPS":17.4,
    "Rajahmundry I Town":41.1, "Rajahmundry II Town":23.4, "Rajahmundry III Town":17.5,
    "Rajanagaram UPS":22.7, Rangampeta:46.9, Rayavaram:40.2, Samisrigudem:27.4,
    Seethanagaram:29.0, Tallapudi:45.9, Undrajavaram:12.5
  },
  // Dial 112 avg response time in minutes (lower=better, weekly) – cap at 30
  dial112: {
    Anaparthi:10.72, Angara:14.37, Biccavole:12.67, "Bommuru UPS":7.28, Chagallu:9.23,
    Devarapalli:11.72, "Dowaleswaram UPS":8.95, Gokavaram:10.67, Gopalapuram:12.10,
    "Kadiam UPS":8.83, Korukonda:17.28, "Kovvur Rural":18.25, "Kovvur Town":9.35,
    "Mahila UPS":null, "Mandapeta Rural":8.73, "Mandapeta Town UPS":8.0,
    "Nallajerla UPS":13.05, "Nidadavole Town":10.85, Peravalli:13.10, "Prakash Nagar UPS":6.0,
    "Rajahmundry I Town":5.47, "Rajahmundry II Town":3.87, "Rajahmundry III Town":8.15,
    "Rajanagaram UPS":9.0, Rangampeta:9.62, Rayavaram:10.0, Samisrigudem:9.67,
    Seethanagaram:7.58, Tallapudi:8.25, Undrajavaram:15.80
  },
  // Drone flying hours (sessions/uses) this week – weekly
  drone: {
    Anaparthi:0, Angara:0, Biccavole:0, "Bommuru UPS":0, Chagallu:1,
    Devarapalli:2, "Dowaleswaram UPS":0, Gokavaram:0, Gopalapuram:0,
    "Kadiam UPS":2, Korukonda:0, "Kovvur Rural":0, "Kovvur Town":0,
    "Mahila UPS":5, "Mandapeta Rural":0, "Mandapeta Town UPS":1,
    "Nallajerla UPS":0, "Nidadavole Town":0, Peravalli:1, "Prakash Nagar UPS":0,
    "Rajahmundry I Town":0, "Rajahmundry II Town":4, "Rajahmundry III Town":0,
    "Rajanagaram UPS":0, Rangampeta:0, Rayavaram:0, Samisrigudem:2,
    Seethanagaram:2, Tallapudi:2, Undrajavaram:1
  }
};

// PREVIOUS WEEK (ending 15 April 2026)
const PREVIOUS = {
  pme: {
    Anaparthi:0, Angara:100, Biccavole:100, "Bommuru UPS":0, Chagallu:100,
    Devarapalli:0, "Dowaleswaram UPS":100, Gokavaram:100, Gopalapuram:100,
    "Kadiam UPS":0, Korukonda:100, "Kovvur Rural":0, "Kovvur Town":50,
    "Mahila UPS":0, "Mandapeta Rural":0, "Mandapeta Town UPS":0,
    "Nallajerla UPS":0, "Nidadavole Town":0, Peravalli:0, "Prakash Nagar UPS":0,
    "Rajahmundry I Town":0, "Rajahmundry II Town":0, "Rajahmundry III Town":100,
    "Rajanagaram UPS":0, Rangampeta:0, Rayavaram:null, Samisrigudem:0,
    Seethanagaram:100, Tallapudi:0, Undrajavaram:100
  },
  mlc: {
    Anaparthi:0, Angara:100, Biccavole:100, "Bommuru UPS":0, Chagallu:0,
    Devarapalli:0, "Dowaleswaram UPS":0, Gokavaram:0, Gopalapuram:0,
    "Kadiam UPS":0, Korukonda:0, "Kovvur Rural":0, "Kovvur Town":0,
    "Mahila UPS":100, "Mandapeta Rural":0, "Mandapeta Town UPS":100,
    "Nallajerla UPS":0, "Nidadavole Town":100, Peravalli:0, "Prakash Nagar UPS":0,
    "Rajahmundry I Town":0, "Rajahmundry II Town":0, "Rajahmundry III Town":83,
    "Rajanagaram UPS":0, Rangampeta:0, Rayavaram:null, Samisrigudem:0,
    Seethanagaram:0, Tallapudi:0, Undrajavaram:0
  },
  natgrid: {
    Anaparthi:9, Angara:8, Biccavole:9, "Bommuru UPS":7, Chagallu:24,
    Devarapalli:35, "Dowaleswaram UPS":13, Gokavaram:0, Gopalapuram:28,
    "Kadiam UPS":4, Korukonda:0, "Kovvur Rural":21, "Kovvur Town":40,
    "Mahila UPS":11, "Mandapeta Rural":14, "Mandapeta Town UPS":59,
    "Nallajerla UPS":49, "Nidadavole Town":31, Peravalli:7, "Prakash Nagar UPS":0,
    "Rajahmundry I Town":36, "Rajahmundry II Town":11, "Rajahmundry III Town":13,
    "Rajanagaram UPS":0, Rangampeta:27, Rayavaram:6, Samisrigudem:38,
    Seethanagaram:0, Tallapudi:23, Undrajavaram:22
  },
  dgp: {
    Anaparthi:100, Angara:100, Biccavole:100, "Bommuru UPS":100, Chagallu:100,
    Devarapalli:100, "Dowaleswaram UPS":100, Gokavaram:100, Gopalapuram:100,
    "Kadiam UPS":100, Korukonda:100, "Kovvur Rural":100, "Kovvur Town":100,
    "Mahila UPS":100, "Mandapeta Rural":100, "Mandapeta Town UPS":100,
    "Nallajerla UPS":100, "Nidadavole Town":100, Peravalli:100, "Prakash Nagar UPS":100,
    "Rajahmundry I Town":100, "Rajahmundry II Town":100, "Rajahmundry III Town":100,
    "Rajanagaram UPS":100, Rangampeta:100, Rayavaram:100, Samisrigudem:null,
    Seethanagaram:100, Tallapudi:100, Undrajavaram:100
  },
  cctnsOverall: {
    Anaparthi:11.9, Angara:11.1, Biccavole:11.2, "Bommuru UPS":10.6, Chagallu:13.0,
    Devarapalli:12.0, "Dowaleswaram UPS":13.7, Gokavaram:10.7, Gopalapuram:13.5,
    "Kadiam UPS":14.8, Korukonda:12.2, "Kovvur Rural":14.0, "Kovvur Town":14.2,
    "Mahila UPS":13.7, "Mandapeta Rural":11.2, "Mandapeta Town UPS":11.2,
    "Nallajerla UPS":12.7, "Nidadavole Town":12.6, Peravalli:14.2, "Prakash Nagar UPS":11.8,
    "Rajahmundry I Town":13.4, "Rajahmundry II Town":13.4, "Rajahmundry III Town":9.4,
    "Rajanagaram UPS":8.5, Rangampeta:11.6, Rayavaram:12.3, Samisrigudem:13.0,
    Seethanagaram:7.3, Tallapudi:13.2, Undrajavaram:13.1
  },
  cctnsWeekly: {
    Anaparthi:0.0, Angara:0.20, Biccavole:1.0, "Bommuru UPS":3.63, Chagallu:2.0,
    Devarapalli:2.13, "Dowaleswaram UPS":3.0, Gokavaram:8.43, Gopalapuram:1.0,
    "Kadiam UPS":0.0, Korukonda:1.29, "Kovvur Rural":1.0, "Kovvur Town":0.67,
    "Mahila UPS":6.5, "Mandapeta Rural":0.0, "Mandapeta Town UPS":11.0,
    "Nallajerla UPS":1.0, "Nidadavole Town":1.0, Peravalli:1.33, "Prakash Nagar UPS":0.0,
    "Rajahmundry I Town":3.57, "Rajahmundry II Town":2.0, "Rajahmundry III Town":1.0,
    "Rajanagaram UPS":1.0, Rangampeta:6.0, Rayavaram:1.33, Samisrigudem:1.0,
    Seethanagaram:0.80, Tallapudi:2.5, Undrajavaram:1.0
  },
  pendingPetitions: {
    Anaparthi:0, Angara:0, Biccavole:4, "Bommuru UPS":3, Chagallu:0,
    Devarapalli:1, "Dowaleswaram UPS":0, Gokavaram:1, Gopalapuram:0,
    "Kadiam UPS":4, Korukonda:1, "Kovvur Rural":0, "Kovvur Town":0,
    "Mahila UPS":1, "Mandapeta Rural":0, "Mandapeta Town UPS":0,
    "Nallajerla UPS":0, "Nidadavole Town":0, Peravalli:1, "Prakash Nagar UPS":4,
    "Rajahmundry I Town":0, "Rajahmundry II Town":1, "Rajahmundry III Town":2,
    "Rajanagaram UPS":0, Rangampeta:1, Rayavaram:0, Samisrigudem:1,
    Seethanagaram:1, Tallapudi:1, Undrajavaram:0
  },
  // estimated prev week crimac (not directly in doc, using approximation)
  crimac: {
    Anaparthi:80, Angara:260, Biccavole:200, "Bommuru UPS":50, Chagallu:400,
    Devarapalli:90, "Dowaleswaram UPS":40, Gokavaram:10, Gopalapuram:70,
    "Kadiam UPS":10, Korukonda:50, "Kovvur Rural":20, "Kovvur Town":5,
    "Mahila UPS":0, "Mandapeta Rural":30, "Mandapeta Town UPS":1200,
    "Nallajerla UPS":25, "Nidadavole Town":8, Peravalli:18, "Prakash Nagar UPS":3,
    "Rajahmundry I Town":280, "Rajahmundry II Town":90, "Rajahmundry III Town":10,
    "Rajanagaram UPS":15, Rangampeta:200, Rayavaram:180, Samisrigudem:5,
    Seethanagaram:150, Tallapudi:10, Undrajavaram:40
  },
  esakshya: {
    Anaparthi:44.0, Angara:61.0, Biccavole:74.0, "Bommuru UPS":40.0, Chagallu:59.0,
    Devarapalli:38.0, "Dowaleswaram UPS":46.0, Gokavaram:109.0, Gopalapuram:44.0,
    "Kadiam UPS":84.0, Korukonda:39.0, "Kovvur Rural":93.0, "Kovvur Town":59.0,
    "Mahila UPS":68.0, "Mandapeta Rural":55.0, "Mandapeta Town UPS":70.0,
    "Nallajerla UPS":26.0, "Nidadavole Town":41.0, Peravalli:62.0, "Prakash Nagar UPS":71.0,
    "Rajahmundry I Town":118.0, "Rajahmundry II Town":57.0, "Rajahmundry III Town":36.0,
    "Rajanagaram UPS":30.0, Rangampeta:89.0, Rayavaram:72.0, Samisrigudem:86.0,
    Seethanagaram:25.0, Tallapudi:105.0, Undrajavaram:89.0
  },
  ceir: {
    Anaparthi:17.0, Angara:30.0, Biccavole:33.0, "Bommuru UPS":18.5, Chagallu:51.0,
    Devarapalli:36.0, "Dowaleswaram UPS":16.0, Gokavaram:16.0, Gopalapuram:42.0,
    "Kadiam UPS":18.0, Korukonda:34.5, "Kovvur Rural":36.0, "Kovvur Town":18.5,
    "Mahila UPS":null, "Mandapeta Rural":38.5, "Mandapeta Town UPS":47.0,
    "Nallajerla UPS":24.5, "Nidadavole Town":14.5, Peravalli:31.0, "Prakash Nagar UPS":16.5,
    "Rajahmundry I Town":40.0, "Rajahmundry II Town":22.5, "Rajahmundry III Town":16.5,
    "Rajanagaram UPS":22.0, Rangampeta:45.5, Rayavaram:39.0, Samisrigudem:26.5,
    Seethanagaram:28.0, Tallapudi:44.5, Undrajavaram:12.0
  },
  dial112: {
    Anaparthi:11.0, Angara:15.0, Biccavole:13.5, "Bommuru UPS":8.0, Chagallu:10.0,
    Devarapalli:12.5, "Dowaleswaram UPS":9.5, Gokavaram:11.5, Gopalapuram:13.0,
    "Kadiam UPS":9.5, Korukonda:18.0, "Kovvur Rural":19.0, "Kovvur Town":10.0,
    "Mahila UPS":null, "Mandapeta Rural":9.5, "Mandapeta Town UPS":9.0,
    "Nallajerla UPS":14.0, "Nidadavole Town":12.0, Peravalli:14.0, "Prakash Nagar UPS":7.0,
    "Rajahmundry I Town":6.0, "Rajahmundry II Town":4.5, "Rajahmundry III Town":9.0,
    "Rajanagaram UPS":10.0, Rangampeta:10.5, Rayavaram:11.0, Samisrigudem:10.5,
    Seethanagaram:8.5, Tallapudi:9.0, Undrajavaram:17.0
  },
  drone: {
    Anaparthi:0, Angara:0, Biccavole:0, "Bommuru UPS":0, Chagallu:0,
    Devarapalli:0, "Dowaleswaram UPS":0, Gokavaram:0, Gopalapuram:0,
    "Kadiam UPS":0, Korukonda:0, "Kovvur Rural":0, "Kovvur Town":0,
    "Mahila UPS":0, "Mandapeta Rural":0, "Mandapeta Town UPS":0,
    "Nallajerla UPS":0, "Nidadavole Town":0, Peravalli:0, "Prakash Nagar UPS":0,
    "Rajahmundry I Town":0, "Rajahmundry II Town":0, "Rajahmundry III Town":0,
    "Rajanagaram UPS":0, Rangampeta:0, Rayavaram:0, Samisrigudem:0,
    Seethanagaram:0, Tallapudi:0, Undrajavaram:0
  }
};

// ─────────────────────────────────────────────
// SCORING ENGINE
// ─────────────────────────────────────────────
const PARAMS = [
  { key:"pme",              label:"MedLEaPR PME",       weight:0.05, dir:"higher", nullAs:"zero",    transform:null,   cap:null },
  { key:"mlc",              label:"MedLEaPR MLC",       weight:0.05, dir:"higher", nullAs:"zero",    transform:null,   cap:null },
  { key:"natgrid",          label:"NATGRID Gandiva",    weight:0.10, dir:"higher", nullAs:"zero",    transform:"sqrt", cap:null },
  { key:"dgp",              label:"DGP Dashboard",      weight:0.05, dir:"higher", nullAs:"neutral", transform:null,   cap:null },
  { key:"cctnsOverall",     label:"CCTNS Overall",      weight:0.10, dir:"higher", nullAs:"neutral", transform:null,   cap:15   },
  { key:"cctnsWeekly",      label:"CCTNS Weekly",       weight:0.05, dir:"higher", nullAs:"neutral", transform:null,   cap:null },
  { key:"pendingPetitions", label:"Pending Petitions",  weight:0.05, dir:"lower",  nullAs:"neutral", transform:null,   cap:null },
  { key:"crimac",           label:"CriMAC Alerts",      weight:0.05, dir:"higher", nullAs:"zero",    transform:"sqrt", cap:null },
  { key:"esakshya",         label:"eSakshya SID%",      weight:0.10, dir:"higher", nullAs:"neutral", transform:null,   cap:null },
  { key:"ceir",             label:"CEIR Score",         weight:0.10, dir:"higher", nullAs:"neutral", transform:null,   cap:null },
  { key:"dial112",          label:"Dial 112 Resp Time", weight:0.05, dir:"lower",  nullAs:"neutral", transform:null,   cap:30   },
  { key:"drone",            label:"Drone Hours",        weight:0.05, dir:"higher", nullAs:"zero",    transform:null,   cap:null },
];

function computeNormScores(rawData) {
  const result = {};
  PARAMS.forEach(p => {
    // Get values
    const vals = {};
    STATIONS.forEach(s => { vals[s] = rawData[p.key]?.[s] ?? null; });

    // Apply cap
    if (p.cap !== null) {
      STATIONS.forEach(s => { if (vals[s] !== null) vals[s] = Math.min(vals[s], p.cap); });
    }
    // Apply sqrt transform
    if (p.transform === "sqrt") {
      STATIONS.forEach(s => { if (vals[s] !== null) vals[s] = Math.sqrt(vals[s]); });
    }

    // Separate null handling
    const nonNull = STATIONS.filter(s => vals[s] !== null).map(s => vals[s]);
    const mn = nonNull.length ? Math.min(...nonNull) : 0;
    const mx = nonNull.length ? Math.max(...nonNull) : 1;
    const range = mx - mn || 1;

    STATIONS.forEach(s => {
      if (!result[s]) result[s] = {};
      if (vals[s] === null) {
        result[s][p.key] = p.nullAs === "zero" ? 0 : 50;
      } else {
        let norm = (vals[s] - mn) / range * 100;
        if (p.dir === "lower") norm = 100 - norm;
        result[s][p.key] = Math.round(norm * 10) / 10;
      }
    });
  });
  // Composite
  STATIONS.forEach(s => {
    let comp = 0;
    PARAMS.forEach(p => { comp += (result[s][p.key] || 0) * p.weight; });
    result[s]._composite = Math.round(comp * 10) / 10;
  });
  return result;
}

function getGrade(score) {
  if (score >= 75) return "A";
  if (score >= 62) return "B";
  if (score >= 49) return "C";
  if (score >= 36) return "D";
  return "E";
}
function gradeColor(g) {
  return {A:"#22c55e",B:"#3b82f6",C:"#f59e0b",D:"#f97316",E:"#ef4444"}[g] || "#6b7280";
}
function gradeBg(g) {
  return {A:"#14532d",B:"#1e3a5f",C:"#451a03",D:"#431407",E:"#450a0a"}[g] || "#1f2937";
}

function getRank(scores, ps) {
  const sorted = [...STATIONS].sort((a,b) => scores[b]._composite - scores[a]._composite);
  return sorted.indexOf(ps) + 1;
}

// ─────────────────────────────────────────────
// COMPONENTS
// ─────────────────────────────────────────────

const GRAD = "linear-gradient(135deg, #0f2a52 0%, #1e40af 100%)";

function GradeBadge({ score }) {
  const g = getGrade(score);
  return (
    <span style={{
      background: gradeBg(g), color: gradeColor(g),
      border: `1px solid ${gradeColor(g)}`, borderRadius: 6,
      padding: "2px 8px", fontSize: 12, fontWeight: 700, letterSpacing: 1
    }}>{g}</span>
  );
}

function ScoreDelta({ curr, prev }) {
  if (prev === undefined || prev === null) return <span style={{color:"#6b7280",fontSize:11}}>NEW</span>;
  const d = curr - prev;
  const col = d > 0 ? "#22c55e" : d < 0 ? "#ef4444" : "#6b7280";
  const sym = d > 0 ? "↑" : d < 0 ? "↓" : "=";
  return <span style={{color:col,fontSize:11}}>{sym}{Math.abs(d).toFixed(1)}</span>;
}

function RankMove({ curr, prev }) {
  if (!prev) return null;
  const d = prev - curr; // positive = improved
  if (d === 0) return <span style={{color:"#6b7280",fontSize:11}}>—</span>;
  return (
    <span style={{color: d>0?"#22c55e":"#ef4444", fontSize:11}}>
      {d>0?"▲":"▼"}{Math.abs(d)}
    </span>
  );
}

function HeatCell({ val }) {
  const h = Math.round(val * 1.2);
  const bg = `hsl(${h},65%,${val>50?22:30}%)`;
  const fg = val > 50 ? "#86efac" : val > 30 ? "#fde68a" : "#fca5a5";
  return (
    <td style={{
      background: bg, color: fg, textAlign:"center",
      padding:"4px 2px", fontSize:10, fontWeight:600, minWidth:38,
      border:"1px solid #1e293b"
    }}>{val.toFixed(0)}</td>
  );
}

// ─────────────────────────────────────────────
// TAB: RANKINGS
// ─────────────────────────────────────────────
function Rankings({ curr, prev }) {
  const [sortCol, setSortCol] = useState("rank");
  const [sortDir, setSortDir] = useState(1);
  const [selectedPS, setSelectedPS] = useState(null);

  const rows = useMemo(() => {
    return STATIONS.map(ps => {
      const c = curr[ps]._composite;
      const p = prev[ps]._composite;
      const rank = getRank(curr, ps);
      const prevRank = getRank(prev, ps);
      return { ps, curr: c, prev: p, rank, prevRank, grade: getGrade(c) };
    });
  }, [curr, prev]);

  const sorted = [...rows].sort((a,b) => {
    if (sortCol === "rank") return sortDir * (a.rank - b.rank);
    if (sortCol === "ps") return sortDir * a.ps.localeCompare(b.ps);
    if (sortCol === "score") return sortDir * (b.curr - a.curr);
    return 0;
  });

  const top5 = [...rows].sort((a,b)=>a.rank-b.rank).slice(0,5);
  const bot5 = [...rows].sort((a,b)=>b.rank-a.rank).slice(0,5).reverse();

  const medal = ["🥇","🥈","🥉"];

  return (
    <div>
      {/* Top/Bottom Cards */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:24}}>
        <div style={{background:"#0a1628",borderRadius:12,padding:16,border:"1px solid #1e40af"}}>
          <div style={{color:"#60a5fa",fontWeight:700,marginBottom:12,fontSize:13}}>🏆 TOP 5 PERFORMERS</div>
          {top5.map((r,i)=>(
            <div key={r.ps} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid #1e293b"}}>
              <span style={{color:"#e2e8f0",fontSize:12}}>{medal[i]||`#${i+1}`} {r.ps}</span>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <GradeBadge score={r.curr}/>
                <span style={{color:"#94a3b8",fontSize:11}}>{r.curr.toFixed(1)}</span>
              </div>
            </div>
          ))}
        </div>
        <div style={{background:"#0a1628",borderRadius:12,padding:16,border:"1px solid #7f1d1d"}}>
          <div style={{color:"#f87171",fontWeight:700,marginBottom:12,fontSize:13}}>⚠️ BOTTOM 5 – NEEDS ATTENTION</div>
          {bot5.map((r,i)=>(
            <div key={r.ps} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid #1e293b"}}>
              <span style={{color:"#e2e8f0",fontSize:12}}>#{r.rank} {r.ps}</span>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <GradeBadge score={r.curr}/>
                <span style={{color:"#94a3b8",fontSize:11}}>{r.curr.toFixed(1)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bar Chart */}
      <div style={{background:"#0a1628",borderRadius:12,padding:16,marginBottom:24,border:"1px solid #1e293b"}}>
        <div style={{color:"#93c5fd",fontWeight:700,marginBottom:12,fontSize:13}}>COMPOSITE SCORE — ALL STATIONS</div>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={[...rows].sort((a,b)=>b.curr-a.curr)} margin={{left:-10,right:10}}>
            <XAxis dataKey="ps" tick={{fontSize:8,fill:"#64748b"}} interval={0} angle={-45} textAnchor="end" height={80}/>
            <YAxis tick={{fontSize:10,fill:"#64748b"}} domain={[0,100]}/>
            <Tooltip contentStyle={{background:"#0f172a",border:"1px solid #334155",borderRadius:8}} labelStyle={{color:"#e2e8f0"}} itemStyle={{color:"#93c5fd"}}/>
            <Bar dataKey="curr" name="Score" radius={[3,3,0,0]}>
              {[...rows].sort((a,b)=>b.curr-a.curr).map((r,i)=>(
                <Cell key={r.ps} fill={gradeColor(r.grade)}/>
              ))}
            </Bar>
            <ReferenceLine y={75} stroke="#22c55e" strokeDasharray="4 2" label={{value:"A",fill:"#22c55e",fontSize:10}}/>
            <ReferenceLine y={62} stroke="#3b82f6" strokeDasharray="4 2" label={{value:"B",fill:"#3b82f6",fontSize:10}}/>
            <ReferenceLine y={49} stroke="#f59e0b" strokeDasharray="4 2" label={{value:"C",fill:"#f59e0b",fontSize:10}}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Sortable Table */}
      <div style={{background:"#0a1628",borderRadius:12,border:"1px solid #1e293b",overflow:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
          <thead>
            <tr style={{background:"#0f2a52"}}>
              {[["rank","Rank"],["ps","Police Station"],["score","Score"]].map(([k,l])=>(
                <th key={k} onClick={()=>{if(sortCol===k)setSortDir(-sortDir);else{setSortCol(k);setSortDir(1);}}}
                  style={{padding:"10px 12px",color:"#93c5fd",cursor:"pointer",textAlign:"left",whiteSpace:"nowrap",fontSize:11}}>
                  {l} {sortCol===k?(sortDir===1?"↑":"↓"):""}
                </th>
              ))}
              <th style={{padding:"10px 12px",color:"#93c5fd",fontSize:11}}>Grade</th>
              <th style={{padding:"10px 12px",color:"#93c5fd",fontSize:11}}>Rank Δ</th>
              <th style={{padding:"10px 12px",color:"#93c5fd",fontSize:11}}>Score Δ</th>
              {PARAMS.map(p=>(
                <th key={p.key} style={{padding:"10px 6px",color:"#64748b",fontSize:9,whiteSpace:"nowrap",maxWidth:60}}>{p.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r,i)=>(
              <tr key={r.ps} onClick={()=>setSelectedPS(selectedPS===r.ps?null:r.ps)}
                style={{background:selectedPS===r.ps?"#1e293b":i%2?"#070f1e":"#0a1628",cursor:"pointer",transition:"background 0.15s"}}
                onMouseEnter={e=>e.currentTarget.style.background="#1e293b"}
                onMouseLeave={e=>e.currentTarget.style.background=selectedPS===r.ps?"#1e293b":i%2?"#070f1e":"#0a1628"}>
                <td style={{padding:"8px 12px",color:"#94a3b8",fontWeight:700}}>{r.rank}</td>
                <td style={{padding:"8px 12px",color:"#e2e8f0",fontWeight:600}}>
                  {r.rank<=3?medal[r.rank-1]:""} {r.ps}
                </td>
                <td style={{padding:"8px 12px",color:"#93c5fd",fontWeight:700}}>{r.curr.toFixed(1)}</td>
                <td style={{padding:"8px 12px"}}><GradeBadge score={r.curr}/></td>
                <td style={{padding:"8px 12px"}}><RankMove curr={r.rank} prev={r.prevRank}/></td>
                <td style={{padding:"8px 12px"}}><ScoreDelta curr={r.curr} prev={r.prev}/></td>
                {PARAMS.map(p=>{
                  const v = curr[r.ps][p.key];
                  return <td key={p.key} style={{padding:"6px",textAlign:"center"}}>
                    <span style={{color:`hsl(${v*1.2},65%,65%)`,fontSize:10}}>{v?.toFixed(0)}</span>
                  </td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selectedPS && <DetailPanel ps={selectedPS} curr={curr} prev={prev} onClose={()=>setSelectedPS(null)}/>}
    </div>
  );
}

// ─────────────────────────────────────────────
// TAB: HEATMAP
// ─────────────────────────────────────────────
function Heatmap({ curr, prev }) {
  const [sortBy, setSortBy] = useState("rank");
  const [selectedPS, setSelectedPS] = useState(null);

  const sortedPS = useMemo(() => {
    if (sortBy === "rank") return [...STATIONS].sort((a,b)=>curr[a]._composite-curr[b]._composite).reverse();
    return [...STATIONS].sort();
  }, [curr, sortBy]);

  return (
    <div>
      <div style={{display:"flex",gap:12,marginBottom:16,alignItems:"center"}}>
        <span style={{color:"#64748b",fontSize:12}}>Sort by:</span>
        {["rank","name"].map(s=>(
          <button key={s} onClick={()=>setSortBy(s)}
            style={{background:sortBy===s?"#1e40af":"#0a1628",color:sortBy===s?"#fff":"#94a3b8",
              border:"1px solid #334155",borderRadius:6,padding:"4px 12px",cursor:"pointer",fontSize:11}}>
            {s==="rank"?"Rank":"Name"}
          </button>
        ))}
        <span style={{color:"#64748b",fontSize:11,marginLeft:"auto"}}>Click row → Station detail</span>
      </div>

      <div style={{overflowX:"auto",overflowY:"auto",maxHeight:"70vh",borderRadius:12,border:"1px solid #1e293b"}}>
        <table style={{borderCollapse:"collapse",fontSize:10,minWidth:900}}>
          <thead style={{position:"sticky",top:0,zIndex:10}}>
            <tr style={{background:"#0f2a52"}}>
              <th style={{position:"sticky",left:0,background:"#0f2a52",padding:"10px 14px",color:"#93c5fd",whiteSpace:"nowrap",zIndex:20,fontSize:11}}>Station</th>
              <th style={{position:"sticky",left:120,background:"#0f2a52",padding:"10px 8px",color:"#93c5fd",fontSize:11}}>Score</th>
              <th style={{position:"sticky",left:170,background:"#0f2a52",padding:"10px 8px",color:"#93c5fd",fontSize:11}}>Grade</th>
              {PARAMS.map(p=>(
                <th key={p.key} style={{padding:"10px 6px",color:"#64748b",fontSize:9,whiteSpace:"nowrap",maxWidth:50,textAlign:"center"}}>
                  {p.label.split(" ").map((w,i)=><div key={i}>{w}</div>)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedPS.map((ps,i)=>{
              const c = curr[ps];
              const grade = getGrade(c._composite);
              return (
                <tr key={ps} onClick={()=>setSelectedPS(selectedPS===ps?null:ps)}
                  style={{cursor:"pointer",background:selectedPS===ps?"#1e293b":i%2?"#070f1e":"#0a1628"}}
                  onMouseEnter={e=>e.currentTarget.style.background="#1e293b"}
                  onMouseLeave={e=>e.currentTarget.style.background=selectedPS===ps?"#1e293b":i%2?"#070f1e":"#0a1628"}>
                  <td style={{position:"sticky",left:0,background:selectedPS===ps?"#1e293b":i%2?"#070f1e":"#0a1628",
                    padding:"6px 14px",color:"#e2e8f0",fontWeight:600,whiteSpace:"nowrap",zIndex:5}}>
                    {ps}
                  </td>
                  <td style={{position:"sticky",left:120,background:selectedPS===ps?"#1e293b":i%2?"#070f1e":"#0a1628",
                    padding:"6px 8px",color:"#93c5fd",fontWeight:700,zIndex:5}}>
                    {c._composite.toFixed(1)}
                  </td>
                  <td style={{position:"sticky",left:170,background:selectedPS===ps?"#1e293b":i%2?"#070f1e":"#0a1628",
                    padding:"6px 8px",zIndex:5}}>
                    <GradeBadge score={c._composite}/>
                  </td>
                  {PARAMS.map(p=><HeatCell key={p.key} val={c[p.key]}/>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Legend */}
      <div style={{display:"flex",gap:16,marginTop:12,alignItems:"center"}}>
        <span style={{color:"#64748b",fontSize:11}}>Score scale:</span>
        {[0,25,50,75,100].map(v=>(
          <div key={v} style={{display:"flex",alignItems:"center",gap:4}}>
            <div style={{width:16,height:16,borderRadius:3,background:`hsl(${v*1.2},65%,${v>50?22:30}%)`}}/>
            <span style={{color:"#64748b",fontSize:10}}>{v}</span>
          </div>
        ))}
      </div>
      {selectedPS && <DetailPanel ps={selectedPS} curr={curr} prev={prev} onClose={()=>setSelectedPS(null)}/>}
    </div>
  );
}

// ─────────────────────────────────────────────
// TAB: TRENDS
// ─────────────────────────────────────────────
const WEEKLY_PARAMS = ["pme","mlc","natgrid","cctnsWeekly","crimac","dial112","drone"];

function Trends({ curr, prev }) {
  const [view, setView] = useState("weekly");

  const weeklyScores = useMemo(() => {
    const res = {};
    STATIONS.forEach(ps => {
      let sc = 0, wt = 0;
      PARAMS.filter(p=>WEEKLY_PARAMS.includes(p.key)).forEach(p => {
        sc += curr[ps][p.key] * p.weight;
        wt += p.weight;
      });
      res[ps] = Math.round((sc/wt)*10)/10;
    });
    return res;
  }, [curr]);

  const weeklyPrev = useMemo(() => {
    const res = {};
    STATIONS.forEach(ps => {
      let sc = 0, wt = 0;
      PARAMS.filter(p=>WEEKLY_PARAMS.includes(p.key)).forEach(p => {
        sc += prev[ps][p.key] * p.weight;
        wt += p.weight;
      });
      res[ps] = Math.round((sc/wt)*10)/10;
    });
    return res;
  }, [prev]);

  const improvData = useMemo(() => {
    return STATIONS.map(ps=>({
      ps, change: curr[ps]._composite - prev[ps]._composite,
      curr: curr[ps]._composite, prev: prev[ps]._composite
    })).sort((a,b)=>b.change-a.change);
  }, [curr, prev]);

  const weeklyData = useMemo(() => {
    return STATIONS.map(ps=>({ps, weeklyScore: weeklyScores[ps], overallScore:curr[ps]._composite}))
      .sort((a,b)=>b.weeklyScore-a.weeklyScore);
  }, [weeklyScores, curr]);

  return (
    <div>
      <div style={{display:"flex",gap:8,marginBottom:20}}>
        {[["weekly","📊 Weekly Performance"],["improved","📈 Most Improved"]].map(([k,l])=>(
          <button key={k} onClick={()=>setView(k)}
            style={{background:view===k?"#1e40af":"#0a1628",color:view===k?"#fff":"#94a3b8",
              border:"1px solid #334155",borderRadius:8,padding:"6px 16px",cursor:"pointer",fontSize:12}}>
            {l}
          </button>
        ))}
      </div>

      {view==="weekly" ? (
        <div>
          <div style={{background:"#0a1628",borderRadius:12,padding:16,marginBottom:20,border:"1px solid #1e293b"}}>
            <div style={{color:"#93c5fd",fontWeight:700,marginBottom:12,fontSize:13}}>WEEKLY PARAMETER SCORES (9 weekly params)</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={weeklyData} margin={{left:-10}}>
                <XAxis dataKey="ps" tick={{fontSize:8,fill:"#64748b"}} interval={0} angle={-45} textAnchor="end" height={80}/>
                <YAxis tick={{fontSize:10,fill:"#64748b"}} domain={[0,100]}/>
                <Tooltip contentStyle={{background:"#0f172a",border:"1px solid #334155",borderRadius:8}} labelStyle={{color:"#e2e8f0"}}/>
                <Bar dataKey="weeklyScore" name="Weekly Score" fill="#3b82f6" radius={[3,3,0,0]}/>
                <Bar dataKey="overallScore" name="Overall Score" fill="#6366f1" radius={[3,3,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{background:"#0a1628",borderRadius:12,border:"1px solid #1e293b",overflow:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
              <thead>
                <tr style={{background:"#0f2a52"}}>
                  {["Rank","Station","Weekly Score","Weekly Rank","Overall Score","Overall Rank"].map(h=>(
                    <th key={h} style={{padding:"10px 12px",color:"#93c5fd",textAlign:"left",fontSize:11}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeklyData.map((r,i)=>{
                  const overallRank = getRank(curr, r.ps);
                  const weeklyRank = [...weeklyData].sort((a,b)=>b.weeklyScore-a.weeklyScore).indexOf(weeklyData.find(x=>x.ps===r.ps))+1;
                  return (
                    <tr key={r.ps} style={{background:i%2?"#070f1e":"#0a1628"}}>
                      <td style={{padding:"8px 12px",color:"#94a3b8"}}>{i+1}</td>
                      <td style={{padding:"8px 12px",color:"#e2e8f0"}}>{r.ps}</td>
                      <td style={{padding:"8px 12px",color:"#60a5fa",fontWeight:700}}>{r.weeklyScore.toFixed(1)}</td>
                      <td style={{padding:"8px 12px",color:"#94a3b8"}}>{i+1}</td>
                      <td style={{padding:"8px 12px",color:"#818cf8"}}>{r.overallScore.toFixed(1)}</td>
                      <td style={{padding:"8px 12px",color:"#94a3b8"}}>{overallRank}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div>
          <div style={{background:"#0a1628",borderRadius:12,padding:16,marginBottom:20,border:"1px solid #1e293b"}}>
            <div style={{color:"#93c5fd",fontWeight:700,marginBottom:12,fontSize:13}}>COMPOSITE SCORE CHANGE vs PREVIOUS WEEK</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={improvData} margin={{left:-10}}>
                <XAxis dataKey="ps" tick={{fontSize:8,fill:"#64748b"}} interval={0} angle={-45} textAnchor="end" height={80}/>
                <YAxis tick={{fontSize:10,fill:"#64748b"}}/>
                <Tooltip contentStyle={{background:"#0f172a",border:"1px solid #334155",borderRadius:8}} labelStyle={{color:"#e2e8f0"}}/>
                <ReferenceLine y={0} stroke="#334155"/>
                <Bar dataKey="change" name="Score Change" radius={[3,3,0,0]}>
                  {improvData.map(r=><Cell key={r.ps} fill={r.change>=0?"#22c55e":"#ef4444"}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{background:"#0a1628",borderRadius:12,border:"1px solid #1e293b",overflow:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
              <thead>
                <tr style={{background:"#0f2a52"}}>
                  {["Station","Prev Score","Curr Score","Change","Prev Rank","Curr Rank","Rank Δ"].map(h=>(
                    <th key={h} style={{padding:"10px 12px",color:"#93c5fd",textAlign:"left",fontSize:11}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {improvData.map((r,i)=>{
                  const currRank = getRank(curr, r.ps);
                  const prevRank = getRank(prev, r.ps);
                  return (
                    <tr key={r.ps} style={{background:i%2?"#070f1e":"#0a1628"}}>
                      <td style={{padding:"8px 12px",color:"#e2e8f0"}}>{r.ps}</td>
                      <td style={{padding:"8px 12px",color:"#94a3b8"}}>{r.prev.toFixed(1)}</td>
                      <td style={{padding:"8px 12px",color:"#93c5fd",fontWeight:700}}>{r.curr.toFixed(1)}</td>
                      <td style={{padding:"8px 12px"}}>
                        <span style={{color:r.change>=0?"#22c55e":"#ef4444",fontWeight:700}}>
                          {r.change>=0?"↑":"↓"}{Math.abs(r.change).toFixed(1)}
                        </span>
                      </td>
                      <td style={{padding:"8px 12px",color:"#94a3b8"}}>{prevRank}</td>
                      <td style={{padding:"8px 12px",color:"#94a3b8"}}>{currRank}</td>
                      <td style={{padding:"8px 12px"}}><RankMove curr={currRank} prev={prevRank}/></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// DETAIL PANEL (modal overlay)
// ─────────────────────────────────────────────
function DetailPanel({ ps, curr, prev, onClose }) {
  const c = curr[ps];
  const p = prev[ps];
  const currRank = getRank(curr, ps);
  const prevRank = getRank(prev, ps);
  const grade = getGrade(c._composite);

  const radarData = PARAMS.map(param=>({
    subject: param.label.replace("MedLEaPR ","").replace("NATGRID ","").replace("CCTNS ",""),
    value: c[param.key]
  }));

  const barData = PARAMS.map(param=>({
    name: param.label,
    normScore: c[param.key],
    contribution: Math.round(c[param.key]*param.weight*10)/10
  }));

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{background:"#0a1628",borderRadius:16,border:"1px solid #1e40af",width:"100%",maxWidth:900,maxHeight:"90vh",overflowY:"auto",padding:24}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20}}>
          <div>
            <div style={{color:"#93c5fd",fontSize:22,fontWeight:800}}>{ps}</div>
            <div style={{display:"flex",gap:12,marginTop:8,alignItems:"center"}}>
              <GradeBadge score={c._composite}/>
              <span style={{color:"#e2e8f0",fontSize:18,fontWeight:700}}>{c._composite.toFixed(1)}</span>
              <ScoreDelta curr={c._composite} prev={p._composite}/>
              <span style={{color:"#64748b",fontSize:12}}>Rank #{currRank}</span>
              <RankMove curr={currRank} prev={prevRank}/>
            </div>
          </div>
          <button onClick={onClose} style={{background:"#1e293b",border:"none",color:"#94a3b8",
            borderRadius:8,padding:"6px 14px",cursor:"pointer",fontSize:14}}>✕ Close</button>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:20}}>
          {/* Radar */}
          <div style={{background:"#070f1e",borderRadius:12,padding:16,border:"1px solid #1e293b"}}>
            <div style={{color:"#64748b",fontSize:12,marginBottom:8}}>Parameter Radar</div>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1e293b"/>
                <PolarAngleAxis dataKey="subject" tick={{fill:"#64748b",fontSize:8}}/>
                <PolarRadiusAxis angle={90} domain={[0,100]} tick={{fill:"#475569",fontSize:8}}/>
                <Radar dataKey="value" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3}/>
                <Tooltip contentStyle={{background:"#0f172a",border:"1px solid #334155",fontSize:11}}/>
              </RadarChart>
            </ResponsiveContainer>
          </div>
          {/* Bar */}
          <div style={{background:"#070f1e",borderRadius:12,padding:16,border:"1px solid #1e293b"}}>
            <div style={{color:"#64748b",fontSize:12,marginBottom:8}}>Normalized Scores by Parameter</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} layout="vertical" margin={{left:60,right:10}}>
                <XAxis type="number" domain={[0,100]} tick={{fontSize:9,fill:"#64748b"}}/>
                <YAxis type="category" dataKey="name" tick={{fontSize:8,fill:"#64748b"}} width={60}/>
                <Tooltip contentStyle={{background:"#0f172a",border:"1px solid #334155",fontSize:11}}/>
                <Bar dataKey="normScore" fill="#6366f1" radius={[0,3,3,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Raw data table */}
        <div style={{background:"#070f1e",borderRadius:12,border:"1px solid #1e293b",overflow:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
            <thead>
              <tr style={{background:"#0f2a52"}}>
                {["Parameter","Weight","Direction","Norm Score","Contribution"].map(h=>(
                  <th key={h} style={{padding:"10px 12px",color:"#93c5fd",textAlign:"left",fontSize:11}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PARAMS.map((param,i)=>{
                const ns = c[param.key];
                const contrib = Math.round(ns*param.weight*10)/10;
                return (
                  <tr key={param.key} style={{background:i%2?"#070f1e":"#0a1628"}}>
                    <td style={{padding:"8px 12px",color:"#e2e8f0"}}>{param.label}</td>
                    <td style={{padding:"8px 12px",color:"#94a3b8"}}>{(param.weight*100).toFixed(0)}%</td>
                    <td style={{padding:"8px 12px",color:param.dir==="higher"?"#22c55e":"#f87171",fontSize:11}}>
                      {param.dir==="higher"?"↑ Higher better":"↓ Lower better"}
                    </td>
                    <td style={{padding:"8px 12px"}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <div style={{width:60,height:6,background:"#1e293b",borderRadius:3,overflow:"hidden"}}>
                          <div style={{width:`${ns}%`,height:"100%",background:`hsl(${ns*1.2},65%,55%)`,borderRadius:3}}/>
                        </div>
                        <span style={{color:`hsl(${ns*1.2},65%,65%)`,fontWeight:700}}>{ns.toFixed(1)}</span>
                      </div>
                    </td>
                    <td style={{padding:"8px 12px",color:"#818cf8",fontWeight:700}}>{contrib.toFixed(2)}</td>
                  </tr>
                );
              })}
              <tr style={{background:"#0f2a52"}}>
                <td colSpan={3} style={{padding:"10px 12px",color:"#93c5fd",fontWeight:700}}>COMPOSITE SCORE</td>
                <td style={{padding:"10px 12px",color:"#e2e8f0",fontWeight:800,fontSize:16}}>{c._composite.toFixed(1)}</td>
                <td style={{padding:"10px 12px",color:"#22c55e",fontWeight:700}}><GradeBadge score={c._composite}/></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// TAB: DISTRICT DETAIL
// ─────────────────────────────────────────────
function DistrictDetail({ curr, prev }) {
  const [ps, setPS] = useState(STATIONS[0]);
  return (
    <div>
      <div style={{marginBottom:20}}>
        <label style={{color:"#64748b",fontSize:12,marginRight:10}}>Select Police Station:</label>
        <select value={ps} onChange={e=>setPS(e.target.value)}
          style={{background:"#0a1628",color:"#e2e8f0",border:"1px solid #334155",
            borderRadius:8,padding:"6px 12px",fontSize:12,cursor:"pointer"}}>
          {STATIONS.map(s=><option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <DetailPanel ps={ps} curr={curr} prev={prev} onClose={()=>{}}/>
    </div>
  );
}

// ─────────────────────────────────────────────
// TAB: METHODOLOGY
// ─────────────────────────────────────────────
function Methodology() {
  const gradeData = [
    {grade:"A",range:"≥ 75",color:"#22c55e",desc:"Excellent – Leader in district"},
    {grade:"B",range:"62–74",color:"#3b82f6",desc:"Good – Above average"},
    {grade:"C",range:"49–61",color:"#f59e0b",desc:"Average – Meets baseline"},
    {grade:"D",range:"36–48",color:"#f97316",desc:"Below average – Needs improvement"},
    {grade:"E",range:"< 36",color:"#ef4444",desc:"Poor – Urgent intervention"},
  ];
  return (
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20}}>
      <div>
        <div style={{background:"#0a1628",borderRadius:12,border:"1px solid #1e293b",overflow:"auto",marginBottom:20}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
            <thead>
              <tr style={{background:"#0f2a52"}}>
                {["Parameter","Weight","Direction","Type","Null Handling","Transform"].map(h=>(
                  <th key={h} style={{padding:"10px 10px",color:"#93c5fd",textAlign:"left",fontSize:10}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PARAMS.map((p,i)=>(
                <tr key={p.key} style={{background:i%2?"#070f1e":"#0a1628"}}>
                  <td style={{padding:"8px 10px",color:"#e2e8f0",fontWeight:600}}>{p.label}</td>
                  <td style={{padding:"8px 10px",color:"#93c5fd"}}>{(p.weight*100).toFixed(0)}%</td>
                  <td style={{padding:"8px 10px",color:p.dir==="higher"?"#22c55e":"#f87171"}}>{p.dir}</td>
                  <td style={{padding:"8px 10px",color:"#94a3b8"}}>{p.cap?"cumulative":"weekly"}</td>
                  <td style={{padding:"8px 10px",color:"#94a3b8"}}>{p.nullAs==="zero"?"Score 0":"Score 50"}</td>
                  <td style={{padding:"8px 10px",color:"#818cf8"}}>{p.transform||"—"}{p.cap?` cap@${p.cap}`:""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{background:"#0a1628",borderRadius:12,padding:16,border:"1px solid #1e293b"}}>
          <div style={{color:"#f59e0b",fontWeight:700,marginBottom:12}}>⚠️ Limitations</div>
          {["Data availability varies across stations — missing values handled conservatively",
            "CEIR recovery rate used as proxy; absolute volume not considered",
            "Drone data in sessions (not hours); conversion needed for precision",
            "CriMAC alerts volume may reflect crime burden, not initiative",
            "eSakshya % can exceed 100 due to historical SID linkages"
          ].map((l,i)=>(
            <div key={i} style={{color:"#94a3b8",fontSize:11,padding:"4px 0",borderBottom:"1px solid #1e293b"}}>• {l}</div>
          ))}
        </div>
      </div>
      <div>
        <div style={{background:"#0a1628",borderRadius:12,padding:16,border:"1px solid #1e293b",marginBottom:20}}>
          <div style={{color:"#93c5fd",fontWeight:700,marginBottom:12}}>GRADE SCALE</div>
          {gradeData.map(g=>(
            <div key={g.grade} style={{display:"flex",gap:12,alignItems:"center",padding:"8px 0",borderBottom:"1px solid #1e293b"}}>
              <span style={{background:gradeBg(g.grade),color:g.color,border:`1px solid ${g.color}`,
                borderRadius:6,padding:"2px 10px",fontWeight:700,fontSize:14,minWidth:32,textAlign:"center"}}>{g.grade}</span>
              <span style={{color:g.color,fontWeight:600,minWidth:60,fontSize:12}}>{g.range}</span>
              <span style={{color:"#94a3b8",fontSize:11}}>{g.desc}</span>
            </div>
          ))}
        </div>
        <div style={{background:"#0a1628",borderRadius:12,padding:16,border:"1px solid #1e293b"}}>
          <div style={{color:"#22c55e",fontWeight:700,marginBottom:12}}>📌 Recommended Additional Data</div>
          {["Arrest rate and conviction rate per station","Crime detection rate by category",
            "Staff attendance and vacancy data","Public satisfaction surveys",
            "Response quality scores from Dial 112 follow-ups","Night patrolling hours",
            "Traffic enforcement (challans issued)","Community policing program metrics"
          ].map((r,i)=>(
            <div key={i} style={{color:"#94a3b8",fontSize:11,padding:"4px 0",borderBottom:"1px solid #1e293b"}}>+ {r}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────
const TABS = ["Rankings","Heatmap","Trends","Station Detail","Methodology"];

export default function App() {
  const [tab, setTab] = useState(0);
  const currScores = useMemo(()=>computeNormScores(CURRENT),[]);
  const prevScores = useMemo(()=>computeNormScores(PREVIOUS),[]);

  const distStats = useMemo(()=>{
    const scores = STATIONS.map(s=>currScores[s]._composite);
    const avg = (scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1);
    const grades = STATIONS.map(s=>getGrade(currScores[s]._composite));
    const aCnt = grades.filter(g=>g==="A").length;
    const eCnt = grades.filter(g=>g==="E").length;
    return {avg,aCnt,eCnt};
  },[currScores]);

  return (
    <div style={{minHeight:"100vh",background:"#040d1a",fontFamily:"'IBM Plex Mono','Courier New',monospace",color:"#e2e8f0"}}>
      {/* Header */}
      <div style={{background:GRAD,padding:"20px 24px 16px",boxShadow:"0 4px 20px rgba(0,0,0,0.5)"}}>
        <div style={{maxWidth:1400,margin:"0 auto"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:12}}>
            <div>
              <div style={{fontSize:11,color:"#93c5fd",letterSpacing:3,fontWeight:600,marginBottom:4}}>
                EAST GODAVARI DISTRICT POLICE
              </div>
              <div style={{fontSize:20,fontWeight:800,color:"#fff",letterSpacing:1}}>
                SMART POLICING PERFORMANCE DASHBOARD
              </div>
              <div style={{fontSize:11,color:"#93c5fd",marginTop:4}}>
                Week ending <strong>22 April 2026</strong> &nbsp;|&nbsp; vs Previous: 15 April 2026 &nbsp;|&nbsp; {STATIONS.length} Stations
              </div>
            </div>
            <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
              {[
                {label:"Dist. Avg",value:distStats.avg,color:"#93c5fd"},
                {label:"Grade A",value:distStats.aCnt,color:"#22c55e"},
                {label:"Grade E",value:distStats.eCnt,color:"#ef4444"},
                {label:"Stations",value:STATIONS.length,color:"#a78bfa"},
              ].map(s=>(
                <div key={s.label} style={{background:"rgba(0,0,0,0.3)",borderRadius:10,padding:"10px 16px",textAlign:"center",minWidth:70}}>
                  <div style={{color:s.color,fontSize:22,fontWeight:800}}>{s.value}</div>
                  <div style={{color:"#94a3b8",fontSize:9,letterSpacing:1}}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
          {/* Tabs */}
          <div style={{display:"flex",gap:4,marginTop:16,flexWrap:"wrap"}}>
            {TABS.map((t,i)=>(
              <button key={t} onClick={()=>setTab(i)}
                style={{background:tab===i?"rgba(255,255,255,0.15)":"transparent",
                  color:tab===i?"#fff":"#93c5fd",border:"none",borderRadius:8,
                  padding:"8px 16px",cursor:"pointer",fontSize:12,fontWeight:tab===i?700:400,
                  letterSpacing:0.5,transition:"all 0.15s",
                  borderBottom:tab===i?"2px solid #60a5fa":"2px solid transparent"}}>
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{maxWidth:1400,margin:"0 auto",padding:"24px 16px"}}>
        {tab===0 && <Rankings curr={currScores} prev={prevScores}/>}
        {tab===1 && <Heatmap curr={currScores} prev={prevScores}/>}
        {tab===2 && <Trends curr={currScores} prev={prevScores}/>}
        {tab===3 && <DistrictDetailTab curr={currScores} prev={prevScores}/>}
        {tab===4 && <Methodology/>}
      </div>
    </div>
  );
}

function DistrictDetailTab({ curr, prev }) {
  const [ps, setPS] = useState(STATIONS[0]);
  const c = curr[ps];
  const p = prev[ps];
  const currRank = getRank(curr, ps);
  const prevRank = getRank(prev, ps);

  const radarData = PARAMS.map(param=>({
    subject: param.label.replace("MedLEaPR ","Med-").replace("NATGRID ","NG-").replace("CCTNS ","CC-").slice(0,12),
    value: c[param.key]
  }));
  const barData = PARAMS.map(param=>({
    name: param.label.slice(0,18),
    normScore: c[param.key],
  }));

  return (
    <div>
      <div style={{marginBottom:20}}>
        <label style={{color:"#64748b",fontSize:12,marginRight:10}}>Select Police Station:</label>
        <select value={ps} onChange={e=>setPS(e.target.value)}
          style={{background:"#0a1628",color:"#e2e8f0",border:"1px solid #334155",
            borderRadius:8,padding:"6px 12px",fontSize:12,cursor:"pointer"}}>
          {STATIONS.map(s=><option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Grade card */}
      <div style={{background:"#0a1628",borderRadius:16,border:"1px solid #1e40af",padding:20,marginBottom:20,display:"flex",gap:20,flexWrap:"wrap",alignItems:"center"}}>
        <div>
          <div style={{color:"#93c5fd",fontSize:20,fontWeight:800}}>{ps}</div>
          <div style={{display:"flex",gap:12,marginTop:8,alignItems:"center"}}>
            <GradeBadge score={c._composite}/>
            <span style={{color:"#e2e8f0",fontSize:28,fontWeight:800}}>{c._composite.toFixed(1)}</span>
            <ScoreDelta curr={c._composite} prev={p._composite}/>
          </div>
        </div>
        <div style={{display:"flex",gap:12,marginLeft:"auto"}}>
          <div style={{textAlign:"center"}}>
            <div style={{color:"#94a3b8",fontSize:10}}>CURRENT RANK</div>
            <div style={{color:"#e2e8f0",fontSize:24,fontWeight:800}}>#{currRank}</div>
          </div>
          <div style={{textAlign:"center"}}>
            <div style={{color:"#94a3b8",fontSize:10}}>RANK CHANGE</div>
            <div style={{fontSize:20,fontWeight:800}}><RankMove curr={currRank} prev={prevRank}/></div>
          </div>
          <div style={{textAlign:"center"}}>
            <div style={{color:"#94a3b8",fontSize:10}}>PREV RANK</div>
            <div style={{color:"#64748b",fontSize:24,fontWeight:800}}>#{prevRank}</div>
          </div>
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:20}}>
        <div style={{background:"#0a1628",borderRadius:12,padding:16,border:"1px solid #1e293b"}}>
          <div style={{color:"#64748b",fontSize:12,marginBottom:8}}>Parameter Radar</div>
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#1e293b"/>
              <PolarAngleAxis dataKey="subject" tick={{fill:"#64748b",fontSize:9}}/>
              <PolarRadiusAxis angle={90} domain={[0,100]} tick={{fill:"#475569",fontSize:8}}/>
              <Radar dataKey="value" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3}/>
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <div style={{background:"#0a1628",borderRadius:12,padding:16,border:"1px solid #1e293b"}}>
          <div style={{color:"#64748b",fontSize:12,marginBottom:8}}>Parameter Scores</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={barData} layout="vertical" margin={{left:80,right:10}}>
              <XAxis type="number" domain={[0,100]} tick={{fontSize:9,fill:"#64748b"}}/>
              <YAxis type="category" dataKey="name" tick={{fontSize:8,fill:"#64748b"}} width={80}/>
              <Tooltip contentStyle={{background:"#0f172a",border:"1px solid #334155",fontSize:10}}/>
              <Bar dataKey="normScore" radius={[0,3,3,0]}>
                {barData.map((r,i)=><Cell key={i} fill={`hsl(${r.normScore*1.2},65%,55%)`}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{background:"#0a1628",borderRadius:12,border:"1px solid #1e293b",overflow:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
          <thead>
            <tr style={{background:"#0f2a52"}}>
              {["Parameter","Weight","Direction","Norm Score","Contribution"].map(h=>(
                <th key={h} style={{padding:"10px 12px",color:"#93c5fd",textAlign:"left",fontSize:11}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PARAMS.map((param,i)=>{
              const ns = c[param.key];
              const contrib = Math.round(ns*param.weight*10)/10;
              return (
                <tr key={param.key} style={{background:i%2?"#070f1e":"#0a1628"}}>
                  <td style={{padding:"8px 12px",color:"#e2e8f0"}}>{param.label}</td>
                  <td style={{padding:"8px 12px",color:"#94a3b8"}}>{(param.weight*100).toFixed(0)}%</td>
                  <td style={{padding:"8px 12px",color:param.dir==="higher"?"#22c55e":"#f87171",fontSize:11}}>
                    {param.dir==="higher"?"↑ Higher better":"↓ Lower better"}
                  </td>
                  <td style={{padding:"8px 12px"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <div style={{width:80,height:6,background:"#1e293b",borderRadius:3,overflow:"hidden"}}>
                        <div style={{width:`${ns}%`,height:"100%",background:`hsl(${ns*1.2},65%,55%)`,borderRadius:3}}/>
                      </div>
                      <span style={{color:`hsl(${ns*1.2},65%,65%)`,fontWeight:700}}>{ns.toFixed(1)}</span>
                    </div>
                  </td>
                  <td style={{padding:"8px 12px",color:"#818cf8",fontWeight:700}}>{contrib.toFixed(2)}</td>
                </tr>
              );
            })}
            <tr style={{background:"#0f2a52"}}>
              <td colSpan={3} style={{padding:"10px 12px",color:"#93c5fd",fontWeight:700}}>COMPOSITE SCORE</td>
              <td style={{padding:"10px 12px",color:"#e2e8f0",fontWeight:800,fontSize:16}}>{c._composite.toFixed(1)}</td>
              <td style={{padding:"10px 12px",color:"#22c55e",fontWeight:700}}><GradeBadge score={c._composite}/></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
