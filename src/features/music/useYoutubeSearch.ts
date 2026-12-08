import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeQuery, searchYoutube, SearchError, SEARCH_UNAVAILABLE } from './searchClient';
import type { SearchResult } from './types';

export type SearchState =
  | { status: 'idle' }
  | { status: 'loading'; query: string }
  | { status: 'success'; query: string; results: SearchResult[] }
  | { status: 'error'; query: string; message: string };

/** Enter-to-search; each new search aborts the previous request. */
export function useYoutubeSearch() {
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const search = useCallback((raw: string) => {
    const query = normalizeQuery(raw);
    controller.current?.abort();
    if (!query) {
      controller.current = null;
      setState({ status: 'idle' });
      return;
    }
    const ctrl = new AbortController();
    controller.current = ctrl;
    setState({ status: 'loading', query });
    searchYoutube(query, ctrl.signal).then(
      (results) => {
        if (!ctrl.signal.aborted) setState({ status: 'success', query, results });
      },
      (err: unknown) => {
        if (ctrl.signal.aborted) return;
        const message = err instanceof SearchError ? err.message : SEARCH_UNAVAILABLE;
        setState({ status: 'error', query, message });
      },
    );
  }, []);

  const reset = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setState({ status: 'idle' });
  }, []);

  return { state, search, reset };
}
