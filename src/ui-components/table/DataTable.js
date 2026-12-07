"use client";

import { useMemo, useState } from "react";
import { Table } from "antd";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Button from "@/ui-components/buttons/Button";
import Skeleton from "@/ui-components/data-display/Skeleton";
import BulkActionBar from "./BulkActionBar";
import ColumnChooser from "./ColumnChooser";
import DensityToggle from "./DensityToggle";
import styles from "./table.module.css";

/**
 * Data table (Admin p.1 / p.4 / p.12): sortable headers, column chooser, sticky first column,
 * row selection + bulk-action bar, density (Comfortable 56 / Compact 40), pagination,
 * loading / empty / error states.
 *
 * @param {object[]} columns       antd columns; add `sorter`, `hideable: false` to lock a column
 * @param {object[]} data
 * @param {string}   rowKey
 * @param {{label, onClick, danger?}[]} bulkActions   enables row selection
 * @param {string}   title         card title ("All clinic patients")
 * @param {ReactNode} toolbar      filters on the right of the title
 * @param {object}   empty         { title, description, action }
 * @param {string}   error         message → error state with Retry
 * @param {Function} onRetry
 * @param {object|false} pagination  antd pagination props (default 10 per page)
 */
export default function DataTable({
  columns,
  data,
  rowKey = "id",
  bulkActions,
  title,
  toolbar,
  loading = false,
  error,
  onRetry,
  empty = { title: "Nothing here yet", description: "No records match these filters." },
  pagination = { pageSize: 10 },
  defaultDensity = "comfortable",
  showTools = true,
  className = "",
  ...tableProps
}) {
  const [density, setDensity] = useState(defaultDensity);
  const [hidden, setHidden] = useState([]);
  const [selected, setSelected] = useState([]);

  const visibleColumns = useMemo(
    () =>
      columns
        .filter((c) => !hidden.includes(c.key ?? c.dataIndex))
        .map((c, i) => (i === 0 ? { fixed: "left", ...c } : c)),
    [columns, hidden],
  );

  const loadingRows = useMemo(() => Array.from({ length: 4 }, (_, i) => ({ [rowKey]: `__loading-${i}` })), [rowKey]);
  const loadingColumns = visibleColumns.map((c) => ({ ...c, sorter: false, render: () => <Skeleton width="70%" /> }));

  if (error) {
    return (
      <section className={`${styles.card} ${className}`}>
        {title && <div className={styles.title}>{title}</div>}
        <ErrorState title={`Couldn’t load ${typeof title === "string" ? title.toLowerCase() : "this list"}`} description={error} onRetry={onRetry} />
      </section>
    );
  }

  return (
    <section className={`${styles.card} ${className}`}>
      {(title || toolbar || showTools) && (
        <header className={styles.head}>
          {title && (typeof title === "string" ? <h3 className={styles.title}>{title}</h3> : <div className={styles.title}>{title}</div>)}
          <div className={styles.headTools}>
            {toolbar}
            {showTools && <DensityToggle value={density} onChange={setDensity} />}
            {showTools && <ColumnChooser columns={columns} hidden={hidden} onChange={setHidden} />}
          </div>
        </header>
      )}

      {bulkActions && selected.length > 0 && (
        <BulkActionBar count={selected.length} actions={bulkActions} selectedKeys={selected} onClear={() => setSelected([])} />
      )}

      <Table
        className={`${styles.table} ${styles[density]}`}
        columns={loading ? loadingColumns : visibleColumns}
        dataSource={loading ? loadingRows : data}
        rowKey={rowKey}
        size={density === "compact" ? "small" : "middle"}
        scroll={{ x: "max-content" }}
        showSorterTooltip={false}
        rowSelection={
          bulkActions && !loading
            ? { selectedRowKeys: selected, onChange: setSelected, columnWidth: 48 }
            : undefined
        }
        pagination={loading || !data?.length ? false : pagination && { showSizeChanger: false, ...pagination }}
        locale={{
          emptyText: (
            <EmptyState
              icon={empty.icon ?? "search"}
              title={empty.title}
              description={empty.description}
              action={empty.action && <Button size="sm" variant="secondary" onClick={empty.action.onClick}>{empty.action.label}</Button>}
            />
          ),
        }}
        {...tableProps}
      />
    </section>
  );
}
