// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS } from '@/types/app';
import type { KursleiterVerwaltung, KursVerwaltung, TeilnehmerAnmeldung } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://corsproxy.io/?url=https://my.living-apps.de/rest';
const API_KEY = '6915f82bvjhmjGdAXfmtRdIngjeJzOsrjomInMXbhmTSyNJASDLxVNRneftfuMgeYUuXSAbFSGMQrRnynpHVbJfOUfniYDFFGN'

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: string | null | undefined): string | null {
  if (!url) return null;
  const parts = url.split('/');
  return parts[parts.length - 1];
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'X-API-KEY': API_KEY, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

export class LivingAppsService {
  // --- KURSLEITER_VERWALTUNG ---
  static async getKursleiterVerwaltung(): Promise<KursleiterVerwaltung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURSLEITER_VERWALTUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getKursleiterVerwaltungEntry(id: string): Promise<KursleiterVerwaltung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURSLEITER_VERWALTUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createKursleiterVerwaltungEntry(fields: KursleiterVerwaltung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.KURSLEITER_VERWALTUNG}/records`, { fields });
  }
  static async updateKursleiterVerwaltungEntry(id: string, fields: Partial<KursleiterVerwaltung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.KURSLEITER_VERWALTUNG}/records/${id}`, { fields });
  }
  static async deleteKursleiterVerwaltungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.KURSLEITER_VERWALTUNG}/records/${id}`);
  }

  // --- KURS_VERWALTUNG ---
  static async getKursVerwaltung(): Promise<KursVerwaltung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURS_VERWALTUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getKursVerwaltungEntry(id: string): Promise<KursVerwaltung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURS_VERWALTUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createKursVerwaltungEntry(fields: KursVerwaltung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.KURS_VERWALTUNG}/records`, { fields });
  }
  static async updateKursVerwaltungEntry(id: string, fields: Partial<KursVerwaltung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.KURS_VERWALTUNG}/records/${id}`, { fields });
  }
  static async deleteKursVerwaltungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.KURS_VERWALTUNG}/records/${id}`);
  }

  // --- TEILNEHMER_ANMELDUNG ---
  static async getTeilnehmerAnmeldung(): Promise<TeilnehmerAnmeldung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.TEILNEHMER_ANMELDUNG}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getTeilnehmerAnmeldungEntry(id: string): Promise<TeilnehmerAnmeldung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.TEILNEHMER_ANMELDUNG}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createTeilnehmerAnmeldungEntry(fields: TeilnehmerAnmeldung['fields']) {
    return callApi('POST', `/apps/${APP_IDS.TEILNEHMER_ANMELDUNG}/records`, { fields });
  }
  static async updateTeilnehmerAnmeldungEntry(id: string, fields: Partial<TeilnehmerAnmeldung['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.TEILNEHMER_ANMELDUNG}/records/${id}`, { fields });
  }
  static async deleteTeilnehmerAnmeldungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.TEILNEHMER_ANMELDUNG}/records/${id}`);
  }

}