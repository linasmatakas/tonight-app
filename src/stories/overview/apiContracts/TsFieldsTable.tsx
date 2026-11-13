import React from 'react';
import {
  TypeModelKind,
  type ExpandedTypeModel,
  type TsPropertyField,
} from '#storybook/overview/apiContractsTypes';
import { getModelElementId } from './apiContractsUiUtils';

function TypeExpressionCell({
  tsType,
  knownModels,
  onJumpToModel,
}: {
  tsType: string;
  knownModels?: ReadonlyMap<string, TypeModelKind>;
  onJumpToModel?: (modelName: string) => void;
}): React.ReactElement {
  if (!knownModels || knownModels.size === 0 || !onJumpToModel) {
    return <span className="text-zinc-300">{tsType}</span>;
  }

  const parts = tsType.split(/([A-Za-z0-9_]+)/g);
  const actionJump = (targetModel: string) => () => {
    onJumpToModel(targetModel);
  };

  return (
    <span className="text-zinc-300">
      {parts.map((part, idx) => {
        const matchedKind = knownModels.get(part);
        if (!matchedKind) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        const isEnum = matchedKind === TypeModelKind.ENUM;
        return (
          <button
            key={idx}
            type="button"
            onClick={actionJump(part)}
            title={`Scroll to ${matchedKind} ${part}`}
            className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-xs font-semibold underline decoration-dotted underline-offset-2 transition-colors ${
              isEnum
                ? 'bg-amber-500/10 text-amber-300 decoration-amber-400/70 hover:bg-amber-500/20 hover:text-amber-200'
                : 'bg-violet-500/15 text-violet-200 decoration-violet-400/70 hover:bg-violet-500/25 hover:text-white'
            }`}
          >
            <span>{part}</span>
          </button>
        );
      })}
    </span>
  );
}

export function TsFieldsTable({
  fields,
  emptyLabel,
  showSourceColumn,
  isEnumModel,
  knownModels,
  onJumpToModel,
}: {
  fields: TsPropertyField[];
  emptyLabel: string;
  showSourceColumn?: boolean;
  isEnumModel?: boolean;
  knownModels?: ReadonlyMap<string, TypeModelKind>;
  onJumpToModel?: (modelName: string) => void;
}): React.ReactElement {
  if (fields.length === 0) {
    return (
      <div className="px-4 py-5 font-mono text-xs text-zinc-500">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left font-mono text-xs">
        <thead>
          <tr className="border-b border-zinc-800/80 font-sans text-[11px] text-zinc-400">
            <th className="px-4 py-2 font-medium">
              {isEnumModel ? 'Enum Member' : 'Field'}
            </th>
            <th className="px-4 py-2 font-medium">
              {isEnumModel ? 'Literal Value' : 'TypeScript Type'}
            </th>
            {showSourceColumn ? (
              <th className="px-4 py-2 font-medium">Source</th>
            ) : undefined}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/50">
          {fields.map((f) => (
            <tr
              key={`${f.source ?? 'res'}-${f.name}`}
              className="hover:bg-zinc-900/50"
            >
              <td className="whitespace-nowrap px-4 py-2 text-zinc-100">
                <span>{f.name}</span>
                {isEnumModel ? undefined : f.optional ? (
                  <span className="text-zinc-500">?</span>
                ) : (
                  <span className="ml-0.5 text-zinc-400">*</span>
                )}
              </td>
              <td className="px-4 py-2">
                {isEnumModel ? (
                  <span className="text-amber-300/90">{f.tsType}</span>
                ) : (
                  <TypeExpressionCell
                    tsType={f.tsType}
                    knownModels={knownModels}
                    onJumpToModel={onJumpToModel}
                  />
                )}
              </td>
              {showSourceColumn ? (
                <td className="whitespace-nowrap px-4 py-2 text-zinc-400">
                  {f.source ? `req.${f.source}` : '—'}
                </td>
              ) : undefined}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TypeModelCard({
  model,
  isHighlighted,
  knownModels,
  onJumpToModel,
}: {
  model: ExpandedTypeModel;
  isHighlighted: boolean;
  knownModels: ReadonlyMap<string, TypeModelKind>;
  onJumpToModel: (modelName: string) => void;
}): React.ReactElement {
  const isEnum = model.kind === TypeModelKind.ENUM;
  return (
    <div
      id={getModelElementId(model.name)}
      className={`overflow-hidden rounded-xl border bg-zinc-900/40 transition-all ${
        isHighlighted
          ? isEnum
            ? 'border-amber-400 ring-2 ring-amber-400/40'
            : 'border-violet-400 ring-2 ring-violet-400/40'
          : isEnum
            ? 'border-amber-500/25'
            : 'border-violet-500/25'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b px-4 py-2.5 ${
          isEnum
            ? 'border-amber-500/20 bg-amber-500/5'
            : 'border-violet-500/20 bg-violet-500/5'
        }`}
      >
        <span
          className={`font-mono text-xs font-semibold ${
            isEnum ? 'text-amber-300' : 'text-violet-300'
          }`}
        >
          {isEnum ? `enum ${model.name}` : `interface ${model.name}`}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-zinc-400">
          {model.fields.length} {isEnum ? 'members' : 'fields'}
        </span>
      </div>
      <TsFieldsTable
        fields={model.fields}
        emptyLabel="No fields."
        isEnumModel={isEnum}
        knownModels={knownModels}
        onJumpToModel={onJumpToModel}
      />
    </div>
  );
}
