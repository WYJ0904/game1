import { getRecordMedia } from '@/app/recordMedia';
import { versionKey, type EvidenceItemCategory, type EvidenceItemId } from '@/content';
import type { EvidencePackageId } from '@/content/schema';
import { useI18n } from '@/modules/i18n';
import type {
  PinnedEvidenceItem,
  VisibleEvidencePackageView,
  WorkbenchCategoryFilter,
} from '@/modules/workbench';
import { getCategoryLabel } from './labels';

interface ArchiveLibraryRailProps {
  readonly allVisiblePackages: readonly VisibleEvidencePackageView[];
  readonly filteredPackages: readonly VisibleEvidencePackageView[];
  readonly availableCategories: readonly EvidenceItemCategory[];
  readonly activePackageId: EvidencePackageId | 'all';
  readonly categoryFilter: WorkbenchCategoryFilter;
  readonly selectedItemId: EvidenceItemId | null;
  readonly readItemIds: readonly EvidenceItemId[];
  readonly readVersionKeys: readonly string[];
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly visibleVersionCounts: Readonly<Record<EvidenceItemId, number>>;
  readonly deferMedia?: boolean;
  readonly onSelectPackage: (packageId: EvidencePackageId | 'all') => void;
  readonly onSelectCategory: (category: WorkbenchCategoryFilter) => void;
  readonly onResetFilters: () => void;
  readonly onSelectItem: (itemId: EvidenceItemId) => void;
}

export function ArchiveLibraryRail({
  allVisiblePackages,
  filteredPackages,
  availableCategories,
  activePackageId,
  categoryFilter,
  selectedItemId,
  readItemIds,
  readVersionKeys,
  pinnedItems,
  visibleVersionCounts,
  deferMedia = false,
  onSelectPackage,
  onSelectCategory,
  onResetFilters,
  onSelectItem,
}: ArchiveLibraryRailProps) {
  const { messages, pick } = useI18n();

  return (
    <aside className="wb-zone wb-zone-records" aria-labelledby="records-heading">
      <h2 id="records-heading" className="zone-heading">
        {messages.recordListHeading}
      </h2>

      {allVisiblePackages.length > 1 ? (
        <div
          className="filter-group"
          role="group"
          aria-label={messages.filterPackageLabel}
        >
          <button
            type="button"
            className={`filter-link${activePackageId === 'all' ? ' active' : ''}`}
            aria-pressed={activePackageId === 'all'}
            onClick={() => onSelectPackage('all')}
          >
            {messages.filterAllLabel}
          </button>
          {allVisiblePackages.map(({ pkg }) => (
            <button
              key={pkg.id}
              type="button"
              className={`filter-link${activePackageId === pkg.id ? ' active' : ''}`}
              aria-pressed={activePackageId === pkg.id}
              onClick={() => onSelectPackage(pkg.id)}
            >
              {pkg.id}
            </button>
          ))}
        </div>
      ) : null}

      {availableCategories.length > 1 ? (
        <div
          className="filter-group is-secondary"
          role="group"
          aria-label={messages.filterCategoryLabel}
        >
          <button
            type="button"
            className={`filter-link${categoryFilter === 'all' ? ' active' : ''}`}
            aria-pressed={categoryFilter === 'all'}
            onClick={() => onSelectCategory('all')}
          >
            {messages.filterAllLabel}
          </button>
          {availableCategories.map((category) => (
            <button
              key={category}
              type="button"
              className={`filter-link${categoryFilter === category ? ' active' : ''}`}
              aria-pressed={categoryFilter === category}
              onClick={() => onSelectCategory(category)}
            >
              {getCategoryLabel(messages, category)}
            </button>
          ))}
        </div>
      ) : null}

      {filteredPackages.length === 0 ? (
        <div className="archive-empty-state" role="status">
          <p className="archive-empty-title">{messages.filterEmptyTitle}</p>
          <p className="archive-empty-body">{messages.filterEmptyBody}</p>
          <button type="button" className="btn-text" onClick={onResetFilters}>
            {messages.filterResetAction}
          </button>
        </div>
      ) : (
        <div className="package-groups">
          {filteredPackages.map(({ pkg, items }) => (
            <section key={pkg.id} className="package-group" aria-label={pick(pkg.title)}>
              <h3 className="package-heading">{pick(pkg.title)}</h3>
              <div className="filmstrip-list">
                {items.map((item) => {
                  const isSelected = item.id === selectedItemId;
                  const readVersionCount = item.versions.filter((v) =>
                    readVersionKeys.includes(versionKey(item.id, v.versionId)),
                  ).length;
                  const hasUnreadVersion = readVersionCount < item.versions.length;
                  const isRead = readVersionCount > 0 || readItemIds.includes(item.id);
                  const pinnedEntry = pinnedItems.find((p) => p.itemId === item.id);
                  const isPinned = pinnedEntry !== undefined;
                  const versionCount =
                    visibleVersionCounts[item.id] ?? item.versions.length;
                  const media = getRecordMedia(item.id);

                  const stateLabel = isPinned
                    ? `${messages.recordPinnedTag} · ${pinnedEntry.versionId}`
                    : isRead && hasUnreadVersion
                      ? `${messages.recordNewVersionUnreadTag} (${readVersionCount}/${versionCount})`
                      : isRead
                        ? messages.recordReadTag
                        : messages.recordUnreadTag;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`filmstrip-item${isSelected ? ' selected' : ''}${isPinned ? ' pinned' : ''}`}
                      onClick={() => onSelectItem(item.id)}
                      aria-pressed={isSelected}
                    >
                      <div className="filmstrip-thumb-wrap">
                        {deferMedia ? null : (
                          <img
                            src={media.src}
                            alt=""
                            className="filmstrip-thumb"
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                      </div>
                      <div className="filmstrip-meta">
                        <span className="filmstrip-code">{item.code}</span>
                        <span
                          className={`filmstrip-state${isPinned ? ' is-pinned' : isRead && hasUnreadVersion ? ' is-new-unread' : ''}`}
                        >
                          {stateLabel}
                        </span>
                      </div>
                      <span className="filmstrip-title">{pick(item.title)}</span>
                      <span className="filmstrip-submeta">
                        {getCategoryLabel(messages, item.category)}
                        {versionCount > 1
                          ? ` · ${versionCount} ${messages.recordVersionCountSuffix}`
                          : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="archive-footnote">{messages.lockedArchiveNotice}</p>
    </aside>
  );
}
