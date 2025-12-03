// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface KursleiterVerwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    zertifizierungen?: string;
    spezialisierungen?: string;
    biografie?: string;
  };
}

export interface KursVerwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kursname?: string;
    beschreibung?: string;
    yoga_stil?: 'hatha' | 'vinyasa' | 'yin' | 'ashtanga' | 'kundalini' | 'restorative' | 'power' | 'prenatal';
    kurslevel?: 'anfaenger' | 'mittelstufe' | 'fortgeschritten' | 'alle_level';
    datum_uhrzeit?: string; // Format: YYYY-MM-DD oder ISO String
    dauer?: number;
    ort_raum?: string;
    max_teilnehmer?: number;
    preis?: number;
    kursleiter?: string; // applookup -> URL zu 'KursleiterVerwaltung' Record
  };
}

export interface TeilnehmerAnmeldung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    kurs?: string; // applookup -> URL zu 'KursVerwaltung' Record
    gesundheitshinweise?: string;
    anmeldedatum?: string; // Format: YYYY-MM-DD oder ISO String
    zahlungsstatus?: 'offen' | 'bezahlt' | 'storniert';
  };
}

export const APP_IDS = {
  KURSLEITER_VERWALTUNG: '68ee3fe5cfa3be021a1a8865',
  KURS_VERWALTUNG: '68ee3feb24ffd4a95d548235',
  TEILNEHMER_ANMELDUNG: '68ee3fec8c8e87bbf2cad11c',
} as const;

// Helper Types for creating new records
export type CreateKursleiterVerwaltung = KursleiterVerwaltung['fields'];
export type CreateKursVerwaltung = KursVerwaltung['fields'];
export type CreateTeilnehmerAnmeldung = TeilnehmerAnmeldung['fields'];