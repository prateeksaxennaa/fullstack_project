import React from 'react';

const Pagination = React.memo(function Pagination({
  page,
  totalPages,
  total,
  itemLabel,
  extraInfo = '',
  onPageChange,
}) {
  return (
    <div className="pagination-bar">
      <div className="pagination-info">
        Page {page} of {totalPages} · {total} {itemLabel}
        {total === 1 ? '' : 's'}
        {extraInfo ? ` · ${extraInfo}` : ''}
      </div>
      <div className="table-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
});

export default Pagination;
