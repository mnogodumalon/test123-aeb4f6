import { useEffect, useState } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { KursleiterVerwaltung, KursVerwaltung, TeilnehmerAnmeldung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  Calendar,
  UserPlus,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Euro,
  Clock,
  Award
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { format, parseISO, isFuture, isToday } from 'date-fns';
import { de } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

// Lookup-Daten aus app_metadata.json
const YOGA_STILE = {
  hatha: 'Hatha Yoga',
  vinyasa: 'Vinyasa Yoga',
  yin: 'Yin Yoga',
  ashtanga: 'Ashtanga Yoga',
  kundalini: 'Kundalini Yoga',
  restorative: 'Restorative Yoga',
  power: 'Power Yoga',
  prenatal: 'Prenatal Yoga',
};

const KURS_LEVEL = {
  anfaenger: 'Anfänger',
  mittelstufe: 'Mittelstufe',
  fortgeschritten: 'Fortgeschritten',
  alle_level: 'Alle Level',
};


// Chart Farben
const COLORS = ['#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#06b6d4', '#84cc16'];

export default function Dashboard() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Data States
  const [kursleiter, setKursleiter] = useState<KursleiterVerwaltung[]>([]);
  const [kurse, setKurse] = useState<KursVerwaltung[]>([]);
  const [anmeldungen, setAnmeldungen] = useState<TeilnehmerAnmeldung[]>([]);

  // Dialog State für neue Kursanmeldung
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    vorname: '',
    nachname: '',
    email: '',
    telefon: '',
    kurs: '',
    gesundheitshinweise: '',
  });

  // Daten laden
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [kursleiterData, kurseData, anmeldungenData] = await Promise.all([
        LivingAppsService.getKursleiterVerwaltung(),
        LivingAppsService.getKursVerwaltung(),
        LivingAppsService.getTeilnehmerAnmeldung(),
      ]);

      setKursleiter(kursleiterData);
      setKurse(kurseData);
      setAnmeldungen(anmeldungenData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Laden der Daten');
      toast({
        variant: "destructive",
        title: "Fehler",
        description: "Daten konnten nicht geladen werden. Bitte versuchen Sie es erneut.",
      });
    } finally {
      setLoading(false);
    }
  };

  // KPI Berechnungen
  const stats = {
    gesamtKursleiter: kursleiter.length,
    gesamtKurse: kurse.length,
    gesamtAnmeldungen: anmeldungen.length,
    bezahlteAnmeldungen: anmeldungen.filter(a => a.fields.zahlungsstatus === 'bezahlt').length,
    offeneZahlungen: anmeldungen.filter(a => a.fields.zahlungsstatus === 'offen').length,
    gesamtEinnahmen: anmeldungen
      .filter(a => a.fields.zahlungsstatus === 'bezahlt')
      .reduce((sum, a) => {
        const kursId = extractRecordId(a.fields.kurs);
        if (!kursId) return sum;
        const kurs = kurse.find(k => k.record_id === kursId);
        return sum + (kurs?.fields.preis || 0);
      }, 0),
    offeneEinnahmen: anmeldungen
      .filter(a => a.fields.zahlungsstatus === 'offen')
      .reduce((sum, a) => {
        const kursId = extractRecordId(a.fields.kurs);
        if (!kursId) return sum;
        const kurs = kurse.find(k => k.record_id === kursId);
        return sum + (kurs?.fields.preis || 0);
      }, 0),
  };

  // Kommende Kurse
  const kommendeKurse = kurse
    .filter(k => k.fields.datum_uhrzeit && isFuture(parseISO(k.fields.datum_uhrzeit)))
    .sort((a, b) => new Date(a.fields.datum_uhrzeit!).getTime() - new Date(b.fields.datum_uhrzeit!).getTime())
    .slice(0, 5);

  // Heutige Kurse
  const heutigeKurse = kurse.filter(k =>
    k.fields.datum_uhrzeit && isToday(parseISO(k.fields.datum_uhrzeit))
  );

  // Yoga-Stil Verteilung für PieChart
  const yogaStilData = Object.entries(
    kurse.reduce((acc, kurs) => {
      const stil = kurs.fields.yoga_stil || 'unbekannt';
      acc[stil] = (acc[stil] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({
    name: YOGA_STILE[name as keyof typeof YOGA_STILE] || name,
    value,
  }));

  // Kursauslastung für BarChart
  const kursAuslastungData = kurse
    .map(kurs => {
      const teilnehmerAnzahl = anmeldungen.filter(a => {
        const kursId = extractRecordId(a.fields.kurs);
        return kursId === kurs.record_id && a.fields.zahlungsstatus !== 'storniert';
      }).length;

      return {
        name: kurs.fields.kursname || 'Unbenannt',
        teilnehmer: teilnehmerAnzahl,
        maxTeilnehmer: kurs.fields.max_teilnehmer || 0,
        auslastung: kurs.fields.max_teilnehmer
          ? Math.round((teilnehmerAnzahl / kurs.fields.max_teilnehmer) * 100)
          : 0,
      };
    })
    .sort((a, b) => b.auslastung - a.auslastung)
    .slice(0, 8);

  // Form Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.kurs) {
      toast({
        variant: "destructive",
        title: "Fehler",
        description: "Bitte wählen Sie einen Kurs aus.",
      });
      return;
    }

    try {
      setSubmitting(true);

      // Erstelle vollständige applookup URL
      const kursUrl = createRecordUrl(APP_IDS.KURS_VERWALTUNG, formData.kurs);

      // Heutiges Datum für anmeldedatum (date/date Format)
      const heute = format(new Date(), 'yyyy-MM-dd');

      await LivingAppsService.createTeilnehmerAnmeldungEntry({
        vorname: formData.vorname,
        nachname: formData.nachname,
        email: formData.email,
        telefon: formData.telefon,
        kurs: kursUrl,
        gesundheitshinweise: formData.gesundheitshinweise || undefined,
        anmeldedatum: heute,
        zahlungsstatus: 'offen',
      });

      toast({
        title: "Erfolg!",
        description: "Teilnehmer wurde erfolgreich angemeldet.",
      });

      // Reset Form und Dialog schließen
      setFormData({
        vorname: '',
        nachname: '',
        email: '',
        telefon: '',
        kurs: '',
        gesundheitshinweise: '',
      });
      setDialogOpen(false);

      // Daten neu laden
      await loadData();
    } catch (err) {
      console.error('Fehler beim Erstellen der Anmeldung:', err);
      toast({
        variant: "destructive",
        title: "Fehler",
        description: "Anmeldung konnte nicht erstellt werden. Bitte versuchen Sie es erneut.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Lade Dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Card className="w-96">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Fehler
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4">{error}</p>
            <Button onClick={loadData} className="w-full">
              Erneut versuchen
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Yoga Kurs Management</h1>
            <p className="text-muted-foreground mt-2">
              Übersicht über Kurse, Kursleiter und Anmeldungen
            </p>
          </div>

          {/* Quick Action Button */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="gap-2">
                <UserPlus className="h-5 w-5" />
                Neue Anmeldung
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>Neue Kursanmeldung</DialogTitle>
                  <DialogDescription>
                    Melden Sie einen neuen Teilnehmer für einen Kurs an
                  </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="vorname">Vorname *</Label>
                      <Input
                        id="vorname"
                        value={formData.vorname}
                        onChange={(e) => setFormData({ ...formData, vorname: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="nachname">Nachname *</Label>
                      <Input
                        id="nachname"
                        value={formData.nachname}
                        onChange={(e) => setFormData({ ...formData, nachname: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">E-Mail *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="telefon">Telefon</Label>
                    <Input
                      id="telefon"
                      type="tel"
                      value={formData.telefon}
                      onChange={(e) => setFormData({ ...formData, telefon: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="kurs">Kurs *</Label>
                    <Select value={formData.kurs} onValueChange={(value) => setFormData({ ...formData, kurs: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Kurs auswählen" />
                      </SelectTrigger>
                      <SelectContent>
                        {kommendeKurse.map((kurs) => (
                          <SelectItem key={kurs.record_id} value={kurs.record_id}>
                            {kurs.fields.kursname} - {kurs.fields.datum_uhrzeit && format(parseISO(kurs.fields.datum_uhrzeit), 'dd.MM.yyyy HH:mm', { locale: de })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="gesundheitshinweise">Gesundheitshinweise</Label>
                    <Textarea
                      id="gesundheitshinweise"
                      value={formData.gesundheitshinweise}
                      onChange={(e) => setFormData({ ...formData, gesundheitshinweise: e.target.value })}
                      placeholder="Besondere Anforderungen oder gesundheitliche Hinweise..."
                      rows={3}
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Abbrechen
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Wird erstellt...' : 'Anmeldung erstellen'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Heutige Kurse Alert */}
        {heutigeKurse.length > 0 && (
          <Card className="border-primary bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Heute: {heutigeKurse.length} Kurs{heutigeKurse.length !== 1 ? 'e' : ''}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {heutigeKurse.map((kurs) => {
                  const kursleiterRecord = kursleiter.find(k => k.record_id === extractRecordId(kurs.fields.kursleiter));
                  return (
                    <div key={kurs.record_id} className="flex items-center justify-between p-3 bg-background rounded-lg">
                      <div>
                        <p className="font-semibold">{kurs.fields.kursname}</p>
                        <p className="text-sm text-muted-foreground">
                          {kurs.fields.datum_uhrzeit && format(parseISO(kurs.fields.datum_uhrzeit), 'HH:mm', { locale: de })} Uhr
                          {kursleiterRecord && ` • ${kursleiterRecord.fields.vorname} ${kursleiterRecord.fields.nachname}`}
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {kurs.fields.yoga_stil && YOGA_STILE[kurs.fields.yoga_stil]}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Gesamt Kurse
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.gesamtKurse}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {kommendeKurse.length} kommende Kurse
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Kursleiter
              </CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.gesamtKursleiter}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Zertifizierte Trainer
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Anmeldungen
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.gesamtAnmeldungen}</div>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-xs">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  {stats.bezahlteAnmeldungen} bezahlt
                </Badge>
                <Badge variant="outline" className="text-xs">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  {stats.offeneZahlungen} offen
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Einnahmen
              </CardTitle>
              <Euro className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {stats.gesamtEinnahmen.toLocaleString('de-DE')} €
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.offeneEinnahmen.toLocaleString('de-DE')} € ausstehend
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Kursauslastung Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Kursauslastung</CardTitle>
              <CardDescription>Aktuelle Teilnehmerzahlen pro Kurs</CardDescription>
            </CardHeader>
            <CardContent>
              {kursAuslastungData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={kursAuslastungData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={100}
                      fontSize={12}
                    />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="teilnehmer" fill="#8b5cf6" name="Teilnehmer" />
                    <Bar dataKey="maxTeilnehmer" fill="#e9d5ff" name="Max. Kapazität" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                  Keine Kursdaten verfügbar
                </div>
              )}
            </CardContent>
          </Card>

          {/* Yoga-Stil Verteilung Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Yoga-Stil Verteilung</CardTitle>
              <CardDescription>Anzahl der Kurse pro Yoga-Stil</CardDescription>
            </CardHeader>
            <CardContent>
              {yogaStilData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={yogaStilData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {yogaStilData.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                  Keine Yoga-Stil Daten verfügbar
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Kommende Kurse Liste */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Kommende Kurse
            </CardTitle>
            <CardDescription>Die nächsten {kommendeKurse.length} geplanten Yoga-Kurse</CardDescription>
          </CardHeader>
          <CardContent>
            {kommendeKurse.length > 0 ? (
              <div className="space-y-4">
                {kommendeKurse.map((kurs) => {
                  const kursleiterRecord = kursleiter.find(k => k.record_id === extractRecordId(kurs.fields.kursleiter));
                  const teilnehmerAnzahl = anmeldungen.filter(a => {
                    const kursId = extractRecordId(a.fields.kurs);
                    return kursId === kurs.record_id && a.fields.zahlungsstatus !== 'storniert';
                  }).length;

                  const auslastungProzent = kurs.fields.max_teilnehmer
                    ? Math.round((teilnehmerAnzahl / kurs.fields.max_teilnehmer) * 100)
                    : 0;

                  return (
                    <div
                      key={kurs.record_id}
                      className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-lg">{kurs.fields.kursname}</h3>
                          <Badge variant="outline">
                            {kurs.fields.yoga_stil && YOGA_STILE[kurs.fields.yoga_stil]}
                          </Badge>
                          <Badge variant="secondary">
                            {kurs.fields.kurslevel && KURS_LEVEL[kurs.fields.kurslevel]}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mt-2">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {kurs.fields.datum_uhrzeit && format(parseISO(kurs.fields.datum_uhrzeit), 'dd. MMM yyyy, HH:mm', { locale: de })} Uhr
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {kurs.fields.dauer} Min.
                          </span>
                          {kursleiterRecord && (
                            <span className="flex items-center gap-1">
                              <Award className="h-4 w-4" />
                              {kursleiterRecord.fields.vorname} {kursleiterRecord.fields.nachname}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {teilnehmerAnzahl} / {kurs.fields.max_teilnehmer} Teilnehmer ({auslastungProzent}%)
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 md:mt-0 md:ml-4 text-right">
                        <p className="text-2xl font-bold text-primary">
                          {kurs.fields.preis?.toLocaleString('de-DE')} €
                        </p>
                        <p className="text-xs text-muted-foreground">{kurs.fields.ort_raum}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Keine kommenden Kurse geplant</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Erstellen Sie neue Kurse in der Kurs-Verwaltung
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
