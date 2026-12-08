import React from 'react';
import { GitBranch, KeyRound, Layers, Link2, Table2 } from 'lucide-react';
import type { DbMigrationInfo, DbTableInfo } from '#storybook/overview/dbLineageTypes';
import { OverviewTable } from '#storybook/overview/overviewUi';

export interface TableSchemaInspectorProps {
  table: DbTableInfo | undefined;
  migrations: readonly DbMigrationInfo[];
  onSelectTable: (tableName: string) => void;
}

export const TableSchemaInspector: React.FC<TableSchemaInspectorProps> = ({ table, migrations, onSelectTable }) => {
  if (!table) {
    return undefined;
  }

  const actionSelectReferencedTable = (targetTable: string) => () => {
    onSelectTable(targetTable);
  };

  return (
    <section className="shrink-0 border-t border-zinc-800 bg-zinc-950/95 px-5 py-3">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Table2 className="h-4 w-4 text-zinc-300 shrink-0" />
          <h2 className="m-0 font-mono text-xs font-bold tracking-wide text-white">{table.name}</h2>
          <span className="font-mono text-[11px] text-zinc-500">
            {table.filePath}:{table.line}
          </span>
          <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
            {table.columns.length} columns
          </span>
          {table.compositePrimaryKey.length > 0 ? (
            <span className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200">
              <KeyRound className="h-2.5 w-2.5 text-zinc-400" />
              Composite PK ({table.compositePrimaryKey.join(', ')})
            </span>
          ) : undefined}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
            <GitBranch className="h-3 w-3 text-zinc-400" />
            Migrations:
          </span>
          {migrations.map((m) => (
            <span
              key={m.tag}
              className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300"
            >
              {m.tag}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="max-h-56 overflow-y-auto lg:col-span-9">
          <OverviewTable
            headerCellClassName="px-3 py-1.5"
            columns={[
              { key: 'column', label: 'Column' },
              { key: 'type', label: 'SQL Type' },
              { key: 'constraints', label: 'Constraints' },
              { key: 'fk', label: 'Foreign Key' },
            ]}
          >
            {table.columns.map((col) => (
              <tr key={col.name} className="hover:bg-zinc-900/60">
                <td className="px-3 py-1.5 font-mono text-xs text-zinc-100">
                  <span>{col.name}</span>
                  {col.tsProperty !== col.name ? (
                    <span className="ml-1.5 text-[10px] text-zinc-500">({col.tsProperty})</span>
                  ) : undefined}
                </td>
                <td className="px-3 py-1.5 font-mono text-[11px] text-zinc-300">{col.sqlType}</td>
                <td className="px-3 py-1.5">
                  <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                    {col.isPrimaryKey ? (
                      <span className="rounded border border-zinc-500 bg-zinc-800 px-1.5 py-0.5 font-semibold text-zinc-100">
                        PK
                      </span>
                    ) : undefined}
                    {col.isIdentity ? (
                      <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-300">
                        IDENTITY
                      </span>
                    ) : undefined}
                    {col.isUnique ? (
                      <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-300">
                        UNIQUE
                      </span>
                    ) : undefined}
                    {col.isNotNull ? (
                      <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-zinc-400">
                        NOT NULL
                      </span>
                    ) : (
                      <span className="text-zinc-500">nullable</span>
                    )}
                    {col.hasDefault && !col.isIdentity ? (
                      <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-zinc-500">
                        DEFAULT
                      </span>
                    ) : undefined}
                  </div>
                </td>
                <td className="px-3 py-1.5 font-mono text-[11px]">
                  {col.references ? (
                    <button
                      type="button"
                      onClick={actionSelectReferencedTable(col.references.targetTable)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-200 hover:border-zinc-500 hover:text-white"
                    >
                      <Link2 className="h-3 w-3 text-zinc-400" />
                      <span>
                        {col.references.targetTable}.{col.references.targetColumn}
                      </span>
                      {col.references.onDelete ? (
                        <span className="text-[10px] text-zinc-500">({col.references.onDelete})</span>
                      ) : undefined}
                    </button>
                  ) : (
                    <span className="text-zinc-600">—</span>
                  )}
                </td>
              </tr>
            ))}
          </OverviewTable>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-3 lg:col-span-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            <Layers className="h-3.5 w-3.5 text-zinc-400" />
            <span>Indexes ({table.indexes.length})</span>
          </div>
          {table.indexes.length > 0 ? (
            <ul className="space-y-1.5">
              {table.indexes.map((idx) => (
                <li
                  key={idx.name}
                  className="rounded border border-zinc-800/80 bg-zinc-950/70 px-2.5 py-1.5 font-mono text-[11px]"
                >
                  <div className="font-medium text-zinc-200">{idx.name}</div>
                  <div className="mt-0.5 text-[10px] text-zinc-400">({idx.columns.join(', ')})</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">Primary key index only.</p>
          )}
        </div>
      </div>
    </section>
  );
};
