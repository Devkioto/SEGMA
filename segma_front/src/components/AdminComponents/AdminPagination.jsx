function AdminPagination({ page, lastPage, onPageChange, loading = false }) {
  return (
    <div className="flex items-center justify-between">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1 || loading}
        className="rounded border px-4 py-2 disabled:opacity-50"
      >
        Previous
      </button>
      <span className="text-sm text-gray-600">Page {page} of {lastPage}</span>
      <button
        type="button"
        onClick={() => onPageChange(Math.min(lastPage, page + 1))}
        disabled={page >= lastPage || loading}
        className="rounded border px-4 py-2 disabled:opacity-50"
      >
        Next
      </button>
    </div>
  );
}

export default AdminPagination;
