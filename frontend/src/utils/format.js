/**
 * Formatting, provenance, and literature-context utilities for OCEAN WATCH.
 * Strictly distinguishes live ocean_plastic_db fields from external cited literature context.
 */

export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatSignedNumber(value, decimals = 2, suffix = '') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  const num = Number(value);
  const sign = num > 0 ? '+' : '';
  return `${sign}${formatNumber(num, decimals)}${suffix}`;
}

/**
 * Classifies database confidence strings into semantic editorial badge tones.
 */
export function getConfidenceTone(confidence = '') {
  const normalized = String(confidence).trim().toLowerCase();
  if (normalized === 'high') return 'high';
  if (normalized.includes('figure checked')) return 'checked';
  return 'review';
}

/**
 * Resolves a database DOI string into a safe external URL and clean label.
 * Gracefully supports Reference #14 ("No DOI; see unep.org (report page)").
 */
export function resolveDoi(doi) {
  if (!doi) {
    return { href: null, label: 'No DOI recorded', isExternalUrl: false };
  }
  const trimmed = String(doi).trim();
  if (/^https?:\/\//i.test(trimmed)) {
    const shortLabel = trimmed.replace(/^https?:\/\/(dx\.)?doi\.org\//i, 'doi.org/');
    return { href: trimmed, label: shortLabel, isExternalUrl: true };
  }
  if (trimmed.toLowerCase().includes('unep.org')) {
    return {
      href: 'https://www.unep.org/resources/pollution-solution-global-assessment-marine-litter-and-plastic-pollution',
      label: 'unep.org (report page)',
      note: trimmed,
      isExternalUrl: true,
    };
  }
  return { href: null, label: trimmed, isExternalUrl: false };
}

/**
 * Maps each verified Deep_sea_finding record (finding_id 1..4) to its authentic
 * underwater photograph and explicitly attributed literature context.
 *
 * IMPORTANT: The Deep_sea_finding table in ocean_plastic_db stores only
 * (finding_id, creature, effect, year, confidence, reference_id). It does NOT
 * store location or depth columns. Any geographic or depth context below is
 * strictly labeled as external context from the cited publication.
 */
export function getCreatureEditorialContext(findingId) {
  const base = import.meta.env.BASE_URL;
  const map = {
    1: {
      image: `${base}images/creature-1.jpg`,
      alt: 'Deep-sea amphipod Eurythenes plasticus illuminated against dark abyssal water',
      discoveryTitle: 'Eurythenes plasticus & PET Fibres',
      citedDepthContext: 'Hadal · 6,010–6,949 m (Cited study)',
      literatureContext:
        'In the cited taxonomic description (Weston et al., 2020), the holotype was collected from the Mariana Trench (between 6,010 and 6,949 m) with a polyethylene terephthalate (PET) microfibre inside its hindgut—leading researchers to name the new species after plastic.',
      literatureSource: 'Context attributed to Weston et al. (2020), Zootaxa',
    },
    2: {
      image: `${base}images/creature-2.jpg`,
      alt: 'Hadal amphipods hovering over fine dark deep-sea trench sediment',
      discoveryTitle: 'Hadal Amphipods & Trench Ingestion',
      citedDepthContext: 'Hadal · 7,000–10,890 m (Cited study)',
      literatureContext:
        'In the cited multi-trench survey (Jamieson et al., 2019), 90 lysianassoid amphipods were examined across six Pacific Rim hadal trenches—including the Mariana Trench, where synthetic fibres and microplastics were detected in every sampled specimen from Challenger Deep.',
      literatureSource: 'Context attributed to Jamieson et al. (2019), Royal Society Open Science',
    },
    3: {
      image: `${base}images/creature-3.jpg`,
      alt: 'Deep-water Norway lobster and blue-and-red shrimp on bathyal seafloor sediment',
      discoveryTitle: 'Microplastics in Deep-Water Crustaceans',
      citedDepthContext: 'Bathyal · Continental Slope (Cited study)',
      literatureContext:
        'In the cited study (Cau et al., 2019), stomach-content analysis of commercially important deep-water crustaceans (Nephrops norvegicus and Aristeus antennatus) sampled along deep Mediterranean continental slopes revealed pervasive microplastic ingestion.',
      literatureSource: 'Context attributed to Cau et al. (2019), Environmental Pollution',
    },
    4: {
      image: `${base}images/creature-4.jpg`,
      alt: 'Deep-sea benthic filter feeders and seafloor communities illuminated by ROV lights',
      discoveryTitle: 'Deep-Current Seafloor Hotspots',
      citedDepthContext: 'Bathyal / Abyssal Drift (Cited study)',
      literatureContext:
        'In the cited study (Kane et al., 2020), researchers showed that thermohaline bottom currents transport and focus microplastics alongside oxygen and nutrients into the same seafloor drift deposits inhabited by biodiverse benthic communities.',
      literatureSource: 'Context attributed to Kane et al. (2020), Science',
    },
  };

  return (
    map[findingId] || {
      image: `${base}images/ocean-surface.jpg`,
      alt: 'Deep marine research environment',
      discoveryTitle: 'Deep-Sea Biological Record',
      citedDepthContext: 'Deep Marine Habitat',
      literatureContext: null,
      literatureSource: null,
    }
  );
}

/**
 * Extracts a concise first-author search term from a full citation string
 * so the Research Library can link directly to matching Ocean Issues records.
 */
export function extractAuthorKeyword(citation = '') {
  const cleaned = String(citation).trim();
  const match = cleaned.match(/^([A-Za-zÀ-ÿ-]+(?:\s+[A-Za-zÀ-ÿ-]+)?)/);
  if (!match) return '';
  return match[1].replace(/\s+et$/, '').trim();
}

/**
 * Exports an array of records cleanly to a downloadable CSV file.
 */
export function exportRowsToCsv(filename, columns, rows) {
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = columns.map((c) => escapeCell(c.label)).join(',');
  const lines = rows.map((row) =>
    columns.map((c) => escapeCell(c.getValue ? c.getValue(row) : row[c.key])).join(',')
  );
  const csvContent = `\uFEFF${[header, ...lines].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Backward-compatible alias for preserved legacy components
export function getCreatureMedia(findingId) {
  const ctx = getCreatureEditorialContext(findingId);
  return {
    image: ctx.image,
    alt: ctx.alt,
    zone: ctx.literatureSource || '',
    taxon: ctx.discoveryTitle || '',
  };
}
