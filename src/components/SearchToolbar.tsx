import type { FilterTab } from '../types/exam';

interface SearchToolbarProps {
  query: string;
  activeTab: FilterTab;
  totalCount: number;
  pinnedCount: number;
  onQueryChange: (value: string) => void;
  onTabChange: (tab: FilterTab) => void;
  onExportImage: () => void;
}

/**
 * Primary search input and minimal view switcher between all exams and pinned personal exams.
 */
export function SearchToolbar({
  query,
  activeTab,
  totalCount,
  pinnedCount,
  onQueryChange,
  onTabChange,
  onExportImage,
}: SearchToolbarProps) {
  return (
    <section className="search-section" aria-label="Tìm kiếm và lọc lịch thi">
      <label htmlFor="exam-search-input" className="search-label">
        Tìm kiếm thông tin lịch thi
      </label>
      <div className="search-input-wrap">
        <input
          id="exam-search-input"
          type="search"
          className="search-input"
          value={query}
          placeholder="Nhập mã môn, tên môn, địa điểm, phòng thi hoặc khối thi..."
          onChange={(event) => onQueryChange(event.target.value)}
        />
        {query ? (
          <button
            type="button"
            className="search-clear-btn"
            aria-label="Xóa từ khóa tìm kiếm"
            onClick={() => onQueryChange('')}
          >
            ✕
          </button>
        ) : null}
      </div>

      <div className="toolbar-row">
        <div className="tab-group" role="tablist" aria-label="Chế độ hiển thị">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            className={`tab-btn ${activeTab === 'all' ? 'is-active' : ''}`}
            onClick={() => onTabChange('all')}
          >
            Tất cả môn ({totalCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pinned'}
            className={`tab-btn ${activeTab === 'pinned' ? 'is-active' : ''}`}
            onClick={() => onTabChange('pinned')}
          >
            Lịch thi của tôi ({pinnedCount})
          </button>
        </div>

        {activeTab === 'pinned' && pinnedCount > 0 ? (
          <button type="button" className="btn btn-secondary" onClick={onExportImage}>
            Xuất hình ảnh
          </button>
        ) : null}
      </div>
    </section>
  );
}
