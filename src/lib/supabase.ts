import { createClient } from '@supabase/supabase-js';
import { facultyList } from '@/data/facultyData';
import { buildings } from '@/data/buildings';
import { courses, resourcesByCourse } from '@/data/mockData';

// Obfuscation helpers maintained for compatibility
const obfuscate = (text: string): string => {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const binString = String.fromCodePoint(...data);
    return btoa(binString);
  } catch (e) {
    return text;
  }
};

const deobfuscate = (encoded: string): string => {
  try {
    const binString = atob(encoded);
    const data = Uint8Array.from(binString, (m) => m.codePointAt(0)!);
    return new TextDecoder().decode(data);
  } catch (e) {
    return "";
  }
};

const customStorage = {
  getItem: (key: string): string | null => {
    const value = localStorage.getItem(`_m_${key}`);
    if (!value) return null;
    return deobfuscate(value);
  },
  setItem: (key: string, value: string): void => {
    localStorage.setItem(`_m_${key}`, obfuscate(value));
  },
  removeItem: (key: string): void => {
    localStorage.removeItem(`_m_${key}`);
  },
};

// Mock Supabase Client for Presentation/Demo
// This removes all live connections and provides a safe "Experimental Mode"
const createMockSupabase = () => {
  const getMockData = (table: string) => {
    switch (table) {
      case 'faculty':
        return facultyList.map(f => ({
          ...f,
          name_ar: f.name,
          name_en: f.name,
          rank_ar: f.rank,
          rank_en: f.rank,
          office_hours: "9:00 - 11:00",
          office_location: f.buildingId ? `Building ${f.buildingId}` : "N/A",
          profile_url: f.profileUrl
        }));
      case 'buildings':
        return buildings;
      case 'courses':
        return courses;
      case 'course_resources':
        return Object.values(resourcesByCourse).flat();
      default:
        return [];
    }
  };

  const createChainable = (table: string, currentData: any[] = []) => {
    let data = currentData.length > 0 ? currentData : getMockData(table);

    const chainable: any = {
      select: (columns: string) => createChainable(table, data),
      insert: (payload: any) => {
        data = [...data, payload];
        return createChainable(table, data);
      },
      update: (payload: any) => {
        data = data.map(item => ({ ...item, ...payload }));
        return createChainable(table, data);
      },
      delete: () => {
        data = [];
        return createChainable(table, data);
      },
      eq: (column: string, value: any) => {
        data = data.filter(item => {
          const targetKey = (column === 'building_id' ? 'buildingId' : column);
          return item[column] === value || item[targetKey] === value;
        });
        return createChainable(table, data);
      },
      neq: (column: string, value: any) => {
        data = data.filter(item => item[column] !== value);
        return createChainable(table, data);
      },
      single: () => Promise.resolve({ data: data[0] || null, error: null }),
      maybeSingle: () => Promise.resolve({ data: data[0] || null, error: null }),
      order: () => createChainable(table, data),
      limit: (n: number) => createChainable(table, data.slice(0, n)),
      then: (resolve: any) => resolve({ data, error: null, count: data.length }),
    };

    // Add other filter methods as no-ops for stability
    ['gt', 'lt', 'gte', 'lte', 'like', 'ilike', 'is', 'in', 'contains', 'containedBy', 'rangeGt', 'rangeGte', 'rangeLt', 'rangeLte', 'rangeAdjacent', 'overlaps', 'textSearch', 'match', 'not', 'or', 'filter', 'range'].forEach(method => {
      chainable[method] = () => createChainable(table, data);
    });

    return chainable;
  };

  return {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
      getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      signInWithPassword: () => Promise.resolve({ data: { user: null, session: null }, error: null }),
      signOut: () => Promise.resolve({ error: null }),
      onAuthStateChange: (cb: any) => {
        setTimeout(() => cb('SIGNED_OUT', null), 0);
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
    from: (table: string) => createChainable(table),
    storage: {
      from: () => ({
        upload: () => Promise.resolve({ data: null, error: null }),
        download: () => Promise.resolve({ data: null, error: null }),
        getPublicUrl: () => ({ data: { publicUrl: "" } }),
      }),
    },
    rpc: () => Promise.resolve({ data: null, error: null }),
  } as any;
};

// Use real client if keys are provided and not placeholders, otherwise fall back to mock
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isConfigured = supabaseUrl && 
                    supabaseUrl !== 'your_supabase_url' && 
                    supabaseKey && 
                    supabaseKey !== 'your_supabase_key';

// This allows the project to remain independent and only use live data when configured
const useLiveSupabase = isConfigured;

export const supabase = useLiveSupabase 
  ? createClient(supabaseUrl, supabaseKey, { auth: { storage: customStorage } })
  : createMockSupabase();

console.log(`[System] Running in ${useLiveSupabase ? 'LIVE' : 'EXPERIMENTAL/MOCK'} mode.`);
