// R1: Content card types + loader with offline fallback

export interface ContentCardFact {
  id: string;
  claim: string;
  year?: number;
  order?: number;
  pairKey?: string;
  citation: string;
}

export interface ContentCard {
  id: string;
  title: string;
  topic: string;
  status?: string;
  source_text?: string;
  facts: ContentCardFact[];
}

// Normalize a raw remote/local card so missing ids/pairKeys are filled in
export function normalizeCard(raw: Partial<ContentCard>, index = 0): ContentCard {
  const facts: ContentCardFact[] = Array.isArray(raw.facts)
    ? raw.facts
        .filter((f) => f && typeof f.claim === 'string' && f.claim.trim().length > 0)
        .map((f, fi) => ({
          id: f.id || `${raw.id || 'card'}-f${fi + 1}`,
          claim: f.claim.trim(),
          year: typeof f.year === 'number' ? f.year : undefined,
          order: typeof f.order === 'number' ? f.order : undefined,
          pairKey: f.pairKey || f.id || `${raw.id || 'card'}-p${fi + 1}`,
          citation: typeof f.citation === 'string' && f.citation.trim() ? f.citation.trim() : raw.title || 'Source text',
        }))
    : [];
  return {
    id: raw.id || `card-${index + 1}`,
    title: raw.title || 'Untitled Card',
    topic: raw.topic || 'Heritage',
    status: raw.status,
    source_text: raw.source_text,
    facts,
  };
}

// Offline fallback cards — the demo never fails even with no network
export const fallbackCards: ContentCard[] = [
  normalizeCard({
    id: 'card-001',
    title: 'The River Valley Observatories of Kalinga',
    topic: 'Ancient Science',
    status: 'approved',
    source_text: 'In 1740, scholars along the eastern coast established a brass meridian dial to track monsoon winds. By 1785, sailors used its shadow tables to time coastal voyages. The dial was restored in 1820 by local artisans.',
    facts: [
      { id: 'f1', claim: 'Brass meridian dial established in 1740', year: 1740, citation: 'Kalinga coastal records, 1740' },
      { id: 'f2', claim: 'Shadow tables used for coastal voyages by 1785', year: 1785, citation: 'Mariner shadow tables, 1785' },
      { id: 'f3', claim: 'Restored by local artisans in 1820', year: 1820, citation: 'Restoration guild ledger, 1820' },
      { id: 'f4', claim: 'Dial tracked monsoon winds for navigation', year: 1740, citation: 'Monsoon observation notes' },
    ],
  }),
  normalizeCard({
    id: 'card-002',
    title: 'Temple Water Harvesting of the Deccan',
    topic: 'Architecture',
    status: 'approved',
    source_text: 'Temple tanks built in 1512 captured monsoon runoff for the whole town. Stepwells added in 1568 reached nine levels deep. By 1601, an aqueduct linked the tanks to paddy fields.',
    facts: [
      { id: 'f1', claim: 'Temple tanks captured monsoon runoff in 1512', year: 1512, citation: 'Deccan tank inscriptions, 1512' },
      { id: 'f2', claim: 'Nine-level stepwells completed in 1568', year: 1568, citation: 'Stepwell mason marks, 1568' },
      { id: 'f3', claim: 'Aqueduct linked tanks to paddy fields by 1601', year: 1601, citation: 'Irrigation survey, 1601' },
      { id: 'f4', claim: 'Tank system served the entire town year-round', year: 1512, citation: 'Town chronicle' },
    ],
  }),
  normalizeCard({
    id: 'card-003',
    title: 'The Silk Weavers of Srikalahasti',
    topic: 'Craft Traditions',
    status: 'approved',
    source_text: 'Weaver guilds formed in 1620 to standardize sacred thread patterns. In 1665, a new indigo dyeing method spread across the region. The guild charter was renewed in 1710.',
    facts: [
      { id: 'f1', claim: 'Weaver guilds formed to standardize patterns in 1620', year: 1620, citation: 'Guild charter, 1620' },
      { id: 'f2', claim: 'Indigo dyeing method spread in 1665', year: 1665, citation: 'Dye house records, 1665' },
      { id: 'f3', claim: 'Guild charter renewed in 1710', year: 1710, citation: 'Charter renewal deed, 1710' },
      { id: 'f4', claim: 'Sacred threads exported to neighboring kingdoms', year: 1665, citation: 'Trade manifest' },
    ],
  }),
];

// Try to load approved cards from the content_cards table; fall back offline.
// Never blocks first render — callers start with fallbackCards and merge.
export async function loadContentCards(): Promise<ContentCard[]> {
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data, error } = await supabase
      .from('content_cards')
      .select('*')
      .eq('status', 'approved')
      .limit(20);
    if (error || !data || data.length === 0) return fallbackCards;
    const remote = data
      .map((row: Record<string, unknown>, i: number) => normalizeCard(row as Partial<ContentCard>, i))
      .filter((c: ContentCard) => c.facts.length >= 3);
    return remote.length > 0 ? [...remote, ...fallbackCards] : fallbackCards;
  } catch {
    return fallbackCards;
  }
}
