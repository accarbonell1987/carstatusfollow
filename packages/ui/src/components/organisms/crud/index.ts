// CRUD organisms — ready-made controls for list/detail screens.
//
// These are presentational: they take data and callbacks through props and
// never touch a service. The data orchestration lives in `useCrudPage` from
// @core/core/react.
//
// `CrudPagination` is the prev/next pager. It is NOT the shadcn `Pagination`
// compound set (also exported from this package) — that one is the primitive
// toolkit, this one is the assembled control.

export * from './crud-page-layout';
export * from './crud-pagination';
export * from './data-table';
export * from './delete-confirmation-dialog';
export * from './search-input';
