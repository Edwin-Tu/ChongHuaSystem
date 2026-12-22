import { useState } from 'react';
import useSmallScreen from '../../utils/useSmallScreen.js';

// Only changes local rendering; no Firestore reads are made on pagination.
export function useMobileListPage(rows, pageSize = 15) {
  const mobile = useSmallScreen();
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  return { mobile, rows: mobile ? rows.slice(current * pageSize, (current + 1) * pageSize) : rows, page: current, pageCount, setPage };
}

export default function MobileListPager({ mobile, page, pageCount, setPage }) {
  if (!mobile || pageCount < 2) return null;
  return <div className="mobile-list-pager" aria-label="目前清單分頁">
    <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>上一頁</button>
    <span aria-live="polite">{page + 1} / {pageCount} 頁</span>
    <button type="button" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)}>下一頁</button>
  </div>;
}
