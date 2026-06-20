# Frontend pagination

Client-side **infinite scroll** over the backend's cursor-paginated list
endpoints. (The old `usePagination` prev/next library was removed; list pages
now append on scroll.)

## `useInfiniteList` (`use-infinite-list.ts`)

The first page is rendered server-side and handed in as `initial`; subsequent
cursor pages are fetched client-side and appended via an IntersectionObserver
sentinel. Accumulation restarts when the query (filters/sort) changes.

```tsx
const search = useSearchParams().toString();
const infinite = useInfiniteList<Finding>({
  initial: { data: items, meta }, // server-rendered first page
  resetKey: search, // restart when filters/sort change
  fetchMore: (cursor) =>
    fetchInfinitePage<Finding>('/api/v1/findings', search, cursor),
});
// render infinite.items, then <InfiniteFooter .../> (components/infinite-footer)
```

- `fetchInfinitePage(base, search, cursor)` fetches the next page from a
  `/api/v1/**` BFF route, carrying the current filters/sort plus the cursor.
- `recordToSearchParams` (`search-params.ts`) flattens Next's awaited
  `searchParams` so a server page and its BFF route can share one query parser.

See the list pages under `src/app/{findings,vulnerabilities,repositories}` and
`src/app/environments/page.tsx` for end-to-end usage.
